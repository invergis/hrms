import { Injectable, InternalServerErrorException, Logger } from "@nestjs/common";
import * as crypto from "crypto";

/**
 * AES-256-GCM field encryption for PII at rest (SSNs, passport numbers, visa
 * numbers).
 *
 * Format: v1:<iv-base64>:<authTag-base64>:<ciphertext-base64>
 * The version prefix lets us rotate algorithms later without guessing at what
 * an existing value was encrypted with.
 *
 * GCM is authenticated — tampering with stored ciphertext causes decryption to
 * throw rather than silently returning garbage.
 *
 * The key comes from ENCRYPTION_KEY (32 bytes, base64). Losing that key means
 * losing every encrypted value; there is no recovery path. Store it in your
 * secrets manager alongside the JWT secrets and back it up.
 */
@Injectable()
export class EncryptionService {
  private readonly logger = new Logger(EncryptionService.name);
  private readonly algorithm = "aes-256-gcm";
  private key: Buffer | null = null;

  constructor() {
    const raw = process.env.ENCRYPTION_KEY;
    if (!raw) {
      if (process.env.NODE_ENV === "production") {
        // Fatal in production: silently accepting SSNs/visa/passport numbers
        // as plaintext because someone forgot an env var is worse than a
        // container that refuses to start.
        throw new InternalServerErrorException(
          "ENCRYPTION_KEY is required in production — without it, SSNs, visa numbers, and " +
          "passport numbers would be stored in plaintext. Generate one with: openssl rand -base64 32",
        );
      }
      // Non-production: not fatal, so local/dev setups keep working on
      // plaintext until a key is configured. Encryption is opt-in there.
      this.logger.warn(
        "ENCRYPTION_KEY is not set — PII fields will be stored in plaintext. " +
        "Generate one with: openssl rand -base64 32",
      );
      return;
    }
    const buf = Buffer.from(raw, "base64");
    if (buf.length !== 32) {
      throw new InternalServerErrorException(
        `ENCRYPTION_KEY must decode to exactly 32 bytes (got ${buf.length}). Generate with: openssl rand -base64 32`,
      );
    }
    this.key = buf;
  }

  get isEnabled() {
    return this.key !== null;
  }

  /** Returns the value unchanged when encryption isn't configured. */
  encrypt(plain: string | null | undefined): string | null {
    if (plain === null || plain === undefined || plain === "") return null;
    if (!this.key) return plain;

    const iv = crypto.randomBytes(12); // 96-bit IV is the GCM standard
    const cipher = crypto.createCipheriv(this.algorithm, this.key, iv);
    const ciphertext = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return `v1:${iv.toString("base64")}:${authTag.toString("base64")}:${ciphertext.toString("base64")}`;
  }

  /** Decrypts a v1 value; passes through anything that isn't encrypted, so
   *  records written before encryption was enabled still read correctly. */
  decrypt(stored: string | null | undefined): string | null {
    if (stored === null || stored === undefined || stored === "") return null;
    if (!stored.startsWith("v1:")) return stored; // legacy plaintext

    if (!this.key) {
      this.logger.error("Encrypted value found but ENCRYPTION_KEY is not set.");
      return null;
    }

    try {
      const [, ivB64, tagB64, dataB64] = stored.split(":");
      const decipher = crypto.createDecipheriv(this.algorithm, this.key, Buffer.from(ivB64, "base64"));
      decipher.setAuthTag(Buffer.from(tagB64, "base64"));
      return Buffer.concat([decipher.update(Buffer.from(dataB64, "base64")), decipher.final()]).toString("utf8");
    } catch (err) {
      // Wrong key, or the ciphertext was altered.
      this.logger.error("Failed to decrypt a PII field — key mismatch or tampered data.");
      return null;
    }
  }

  /** Last-4 display form (e.g. "•••-••-6789") for UI where the full value
   *  isn't needed. Avoids sending complete SSNs to the browser at all. */
  mask(stored: string | null | undefined, visibleChars = 4): string | null {
    const plain = this.decrypt(stored);
    if (!plain) return null;
    const tail = plain.slice(-visibleChars);
    return `${"•".repeat(Math.max(0, plain.length - visibleChars))}${tail}`;
  }
}

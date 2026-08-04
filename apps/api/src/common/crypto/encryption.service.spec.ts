import { EncryptionService } from "./encryption.service";
import * as crypto from "crypto";

// PII encryption is security-critical: a silent failure here means SSNs sit in
// plaintext without anyone noticing. Each test targets one specific way that
// could happen.

describe("EncryptionService", () => {
  const key = crypto.randomBytes(32).toString("base64");
  let service: EncryptionService;

  beforeEach(() => {
    process.env.ENCRYPTION_KEY = key;
    service = new EncryptionService();
  });

  afterEach(() => {
    delete process.env.ENCRYPTION_KEY;
  });

  it("round-trips a value unchanged", () => {
    const ssn = "123-45-6789";
    const encrypted = service.encrypt(ssn);
    expect(service.decrypt(encrypted)).toBe(ssn);
  });

  it("does not store the plaintext anywhere in the ciphertext", () => {
    const encrypted = service.encrypt("123-45-6789")!;
    expect(encrypted).not.toContain("123-45-6789");
    expect(encrypted).not.toContain("6789");
  });

  it("produces different ciphertext each time (random IV)", () => {
    // Identical plaintext must not yield identical ciphertext, or an attacker
    // could tell which employees share a value.
    const a = service.encrypt("123-45-6789");
    const b = service.encrypt("123-45-6789");
    expect(a).not.toBe(b);
    expect(service.decrypt(a)).toBe(service.decrypt(b));
  });

  it("returns null rather than garbage when the ciphertext is tampered with", () => {
    const encrypted = service.encrypt("123-45-6789")!;
    const parts = encrypted.split(":");
    const tamperedData = Buffer.from(parts[3], "base64");
    tamperedData[0] ^= 0xff; // flip a bit
    const tampered = `${parts[0]}:${parts[1]}:${parts[2]}:${tamperedData.toString("base64")}`;

    expect(service.decrypt(tampered)).toBeNull();
  });

  it("returns null when decrypting with the wrong key", () => {
    const encrypted = service.encrypt("123-45-6789");
    process.env.ENCRYPTION_KEY = crypto.randomBytes(32).toString("base64");
    const otherService = new EncryptionService();
    expect(otherService.decrypt(encrypted)).toBeNull();
  });

  it("passes through legacy plaintext written before encryption was enabled", () => {
    // Existing rows must keep reading correctly after the key is introduced.
    expect(service.decrypt("XXX-XX-1234")).toBe("XXX-XX-1234");
  });

  it("handles null and empty values without throwing", () => {
    expect(service.encrypt(null)).toBeNull();
    expect(service.encrypt("")).toBeNull();
    expect(service.decrypt(null)).toBeNull();
    expect(service.decrypt("")).toBeNull();
  });

  it("masks to the last four characters", () => {
    const encrypted = service.encrypt("123-45-6789");
    expect(service.mask(encrypted)).toBe("•••••••6789");
  });

  it("stores plaintext and warns when no key is configured", () => {
    delete process.env.ENCRYPTION_KEY;
    const noKey = new EncryptionService();
    expect(noKey.isEnabled).toBe(false);
    // Must not silently drop the value — the app has to keep working.
    expect(noKey.encrypt("123-45-6789")).toBe("123-45-6789");
    expect(noKey.decrypt("123-45-6789")).toBe("123-45-6789");
  });

  it("rejects a key that isn't 32 bytes", () => {
    process.env.ENCRYPTION_KEY = Buffer.from("too-short").toString("base64");
    expect(() => new EncryptionService()).toThrow();
  });
});

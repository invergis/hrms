import { Injectable, Logger, BadRequestException, InternalServerErrorException } from "@nestjs/common";
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "crypto";

/**
 * Object storage using presigned URLs — the browser uploads directly to the
 * bucket and downloads directly from it, so file bytes never pass through this
 * API. That keeps large resumes and scans off the app server entirely.
 *
 * Supports Cloudflare R2 and AWS S3. R2 is S3-compatible, so the only
 * difference is the endpoint and region; if both are configured, R2 wins.
 *
 * Uploads are constrained by content type and size at presign time, so a
 * client can't use a URL to push arbitrary content.
 */

const ALLOWED_TYPES: Record<string, string[]> = {
  document: [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
  ],
  image: ["image/jpeg", "image/png", "image/webp", "image/gif"],
};

const MAX_BYTES = {
  document: 10 * 1024 * 1024, // 10 MB
  image: 5 * 1024 * 1024,     //  5 MB
};

export type UploadKind = "document" | "image";

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private client: S3Client | null = null;
  private bucket = "";
  private provider = "none";

  constructor() {
    if (!this.isConfigured) {
      this.logger.warn(
        "Object storage is not configured — file uploads will be rejected. " +
        "Set either the R2_* or AWS_* variables (see docs/DEPLOYMENT.md).",
      );
      return;
    }

    if (StorageService.usingR2()) {
      // R2 is S3-compatible; it only needs a custom endpoint and the literal
      // region "auto". Everything else — presigning, SSE, the SDK calls — is
      // identical to S3.
      this.provider = "Cloudflare R2";
      this.bucket = process.env.R2_BUCKET!;
      this.client = new S3Client({
        region: "auto",
        endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
        credentials: {
          accessKeyId: process.env.R2_ACCESS_KEY_ID!,
          secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
        },
      });
    } else {
      this.provider = "AWS S3";
      this.bucket = process.env.AWS_S3_BUCKET!;
      this.client = new S3Client({
        region: process.env.AWS_REGION ?? "us-east-1",
        credentials: {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
        },
      });
    }

    this.logger.log(`Object storage ready — ${this.provider}, bucket "${this.bucket}"`);
  }

  private static usingR2() {
    return !!(process.env.R2_ACCOUNT_ID && process.env.R2_ACCESS_KEY_ID
      && process.env.R2_SECRET_ACCESS_KEY && process.env.R2_BUCKET);
  }

  private static usingS3() {
    return !!(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY && process.env.AWS_S3_BUCKET);
  }

  /** R2 takes precedence when both are set, since it's the cheaper path. */
  get isConfigured() {
    return StorageService.usingR2() || StorageService.usingS3();
  }

  get providerName() {
    return this.provider;
  }

  /** Presigned PUT for a direct browser upload. */
  async presignUpload(args: {
    folder: string;       // e.g. "consultant-documents/<id>"
    fileName: string;
    contentType: string;
    sizeBytes: number;
    kind?: UploadKind;
  }) {
    this.assertConfigured();

    const kind = args.kind ?? "document";
    if (!ALLOWED_TYPES[kind].includes(args.contentType)) {
      throw new BadRequestException(
        `File type "${args.contentType}" is not allowed. Accepted: ${ALLOWED_TYPES[kind].join(", ")}`,
      );
    }
    if (args.sizeBytes > MAX_BYTES[kind]) {
      throw new BadRequestException(
        `File is too large (${(args.sizeBytes / 1024 / 1024).toFixed(1)} MB). Maximum is ${MAX_BYTES[kind] / 1024 / 1024} MB.`,
      );
    }

    // Strip anything path-like out of the supplied name; the UUID prevents
    // collisions and stops one upload overwriting another.
    const safeName = args.fileName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100);
    const key = `${args.folder}/${randomUUID()}-${safeName}`;

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: args.contentType,
      ContentLength: args.sizeBytes,
      // S3 needs to be told to encrypt at rest; R2 always does and rejects
      // the header outright, so only send it on S3.
      ...(this.provider === "AWS S3" ? { ServerSideEncryption: "AES256" as const } : {}),
    });

    const uploadUrl = await getSignedUrl(this.client!, command, { expiresIn: 300 });
    return { uploadUrl, key, expiresIn: 300 };
  }

  /** Short-lived presigned GET so files stay private in S3. */
  async presignDownload(key: string, downloadFileName?: string) {
    this.assertConfigured();
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ...(downloadFileName
        ? { ResponseContentDisposition: `attachment; filename="${downloadFileName.replace(/"/g, "")}"` }
        : {}),
    });
    const downloadUrl = await getSignedUrl(this.client!, command, { expiresIn: 300 });
    return { downloadUrl, expiresIn: 300 };
  }

  async deleteObject(key: string) {
    if (!this.isConfigured) return { deleted: false, reason: "S3 not configured" };
    try {
      await this.client!.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
      return { deleted: true };
    } catch (err: any) {
      // A missing object shouldn't block deleting the database row.
      this.logger.error(`Failed to delete ${key}: ${err?.message}`);
      return { deleted: false, reason: err?.message };
    }
  }

  private assertConfigured() {
    if (!this.isConfigured) {
      throw new InternalServerErrorException(
        "File storage isn't configured. Set the R2_* variables (recommended) or the AWS_* variables. See docs/DEPLOYMENT.md.",
      );
    }
  }
}

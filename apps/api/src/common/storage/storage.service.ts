import { Injectable, Logger, BadRequestException, InternalServerErrorException } from "@nestjs/common";
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "crypto";

/**
 * S3 file storage using presigned URLs — the browser uploads directly to S3
 * and downloads directly from it, so file bytes never pass through this API.
 * That keeps large resumes and scans off the app server entirely.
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
  private bucket = process.env.AWS_S3_BUCKET ?? "";

  constructor() {
    if (!this.isConfigured) {
      this.logger.warn(
        "AWS S3 is not configured — file uploads will be rejected. " +
        "Set AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY and AWS_S3_BUCKET.",
      );
      return;
    }
    this.client = new S3Client({
      region: process.env.AWS_REGION ?? "us-east-1",
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
      },
    });
  }

  get isConfigured() {
    return !!(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY && process.env.AWS_S3_BUCKET);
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
      ServerSideEncryption: "AES256", // encrypted at rest in S3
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
        "File storage isn't configured. Set AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY and AWS_S3_BUCKET in your environment.",
      );
    }
  }
}

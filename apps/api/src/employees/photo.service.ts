import { Injectable, InternalServerErrorException } from "@nestjs/common";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "crypto";

// Generates a short-lived presigned PUT URL so the browser can upload the
// employee photo directly to S3 — the file bytes never pass through this API.
@Injectable()
export class PhotoService {
  private client = new S3Client({ region: process.env.AWS_REGION ?? "us-east-1" });

  async presignUpload(employeeId: string, contentType: string) {
    const bucket = process.env.AWS_S3_BUCKET;
    if (!bucket || !process.env.AWS_ACCESS_KEY_ID) {
      throw new InternalServerErrorException(
        "Photo upload isn't configured yet — set AWS_S3_BUCKET, AWS_ACCESS_KEY_ID, and AWS_SECRET_ACCESS_KEY in .env.",
      );
    }
    const extension = contentType.split("/")[1] ?? "jpg";
    const key = `employee-photos/${employeeId}/${randomUUID()}.${extension}`;
    const command = new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: contentType });
    const uploadUrl = await getSignedUrl(this.client, command, { expiresIn: 300 });
    return { uploadUrl, key };
  }
}

import { Body, Controller, Get, Post, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { StorageService, type UploadKind } from "./storage.service";
import { CurrentUser } from "../../auth/decorators/current-user.decorator";

type AuthedUser = { id: string; companyId: string };

/** Shared upload/download endpoints. Every module (employee photos, consultant
 *  documents, expense receipts, submission attachments) presigns through here
 *  rather than each rolling its own. */
@ApiTags("files")
@Controller("files")
export class StorageController {
  constructor(private storage: StorageService) {}

  @Get("status")
  status() {
    return { configured: this.storage.isConfigured, provider: this.storage.providerName };
  }

  @Post("presign-upload")
  presignUpload(
    @CurrentUser() user: AuthedUser,
    @Body() body: { folder: string; fileName: string; contentType: string; sizeBytes: number; kind?: UploadKind },
  ) {
    // Namespace every key by company so one tenant's keys can never collide
    // with another's, even if the caller supplies an odd folder.
    return this.storage.presignUpload({
      ...body,
      folder: `${user.companyId}/${body.folder}`.replace(/\/+/g, "/"),
    });
  }

  @Get("presign-download")
  presignDownload(@Query("key") key: string, @Query("fileName") fileName?: string) {
    return this.storage.presignDownload(key, fileName);
  }
}

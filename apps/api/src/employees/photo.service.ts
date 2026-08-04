import { Injectable } from "@nestjs/common";
import { StorageService } from "../common/storage/storage.service";

/** Thin wrapper over the shared storage service, kept so the employees module
 *  has a single obvious place for photo-specific rules (image types, folder). */
@Injectable()
export class PhotoService {
  constructor(private storage: StorageService) {}

  presignUpload(employeeId: string, contentType: string, sizeBytes = 0, fileName = "photo") {
    return this.storage.presignUpload({
      folder: `employee-photos/${employeeId}`,
      fileName,
      contentType,
      sizeBytes,
      kind: "image",
    });
  }

  presignDownload(key: string) {
    return this.storage.presignDownload(key);
  }
}

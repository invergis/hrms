"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

export interface UploadResult {
  key: string;
  fileName: string;
  sizeBytes: number;
  contentType: string;
}

/** Whether S3 is configured server-side — lets the UI explain *why* upload is
 *  unavailable instead of failing on click. */
export function useStorageStatus() {
  return useQuery({
    queryKey: ["files", "status"],
    queryFn: () => apiFetchClient.get<{ configured: boolean }>("/api/files/status"),
    staleTime: 5 * 60_000,
  });
}

/**
 * Two-step direct-to-S3 upload: ask the API for a presigned URL, then PUT the
 * file straight to S3. File bytes never touch our server.
 */
export function useFileUpload(presignPath: string) {
  const [progress, setProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File): Promise<UploadResult | null> {
    setError(null);
    setIsUploading(true);
    setProgress(0);

    try {
      const { uploadUrl, key } = await apiFetchClient.post<{ uploadUrl: string; key: string }>(presignPath, {
        fileName: file.name,
        contentType: file.type || "application/octet-stream",
        sizeBytes: file.size,
      });

      // XHR rather than fetch, purely because it reports upload progress.
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("PUT", uploadUrl);
        xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100));
        };
        xhr.onload = () =>
          xhr.status >= 200 && xhr.status < 300
            ? resolve()
            : reject(new Error(`Upload failed with status ${xhr.status}`));
        xhr.onerror = () => reject(new Error("Upload failed — check your connection."));
        xhr.send(file);
      });

      setProgress(100);
      return { key, fileName: file.name, sizeBytes: file.size, contentType: file.type };
    } catch (e: any) {
      setError(e?.message ?? "Upload failed");
      return null;
    } finally {
      setIsUploading(false);
    }
  }

  return { upload, progress, isUploading, error };
}

/** Opens a private S3 object via a short-lived presigned URL. */
export async function downloadFile(downloadPath: string) {
  const { downloadUrl } = await apiFetchClient.get<{ downloadUrl: string }>(downloadPath);
  window.open(downloadUrl, "_blank");
}

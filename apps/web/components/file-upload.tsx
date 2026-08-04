"use client";

import { useRef } from "react";
import { useFileUpload, useStorageStatus, type UploadResult } from "@/hooks/use-file-upload";

interface Props {
  presignPath: string;
  onUploaded: (result: UploadResult) => void;
  accept?: string;
  label?: string;
  maxSizeMB?: number;
}

/** Drop-in upload button. Renders a clear explanation rather than a broken
 *  control when S3 isn't configured on the server. */
export function FileUpload({ presignPath, onUploaded, accept, label = "Choose file", maxSizeMB = 10 }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { data: status } = useStorageStatus();
  const { upload, progress, isUploading, error } = useFileUpload(presignPath);

  if (status && !status.configured) {
    return (
      <div className="rounded-lg bg-warn-bg px-3 py-2.5 text-[12px] font-semibold text-warn">
        File uploads aren't available — AWS S3 credentials aren't configured on the server.
      </div>
    );
  }

  async function handleFile(file: File) {
    if (file.size > maxSizeMB * 1024 * 1024) return; // server re-checks; this avoids a wasted round trip
    const result = await upload(file);
    if (result) onUploaded(result);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
      />
      <button
        onClick={() => inputRef.current?.click()}
        disabled={isUploading}
        className="btn-secondary disabled:opacity-60"
      >
        {isUploading ? `Uploading… ${progress}%` : `⇧ ${label}`}
      </button>

      {isUploading && (
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded bg-[#eef1f6]">
          <div className="h-full rounded bg-blue transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}
      {error && <p className="mt-2 text-[12px] font-semibold text-bad">{error}</p>}
      <p className="mt-1 text-[11px] text-muted">Max {maxSizeMB} MB.</p>
    </div>
  );
}

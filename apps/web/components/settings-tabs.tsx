"use client";

import { useEffect, useState } from "react";

export const inputClass = "mt-1 w-full rounded-[7px] border border-[#DCE5F0] bg-white px-[9px] py-2 text-[#263449]";
export const labelClass = "text-[12px] font-semibold text-[#526176]";

/** Small wrapper that keeps a local draft of a settings section and exposes
 *  save/dirty state — used by every simple config tab. */
export function useSettingsForm<T extends Record<string, any>>(loaded: T | undefined) {
  const [draft, setDraft] = useState<T | undefined>(loaded);
  useEffect(() => { if (loaded) setDraft(loaded); }, [loaded]);
  const set = (k: keyof T) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const target = e.target as HTMLInputElement;
    const v = target.type === "checkbox" ? target.checked : target.type === "number" ? Number(target.value) : target.value;
    setDraft((s) => ({ ...(s as T), [k]: v }));
  };
  return { draft, setDraft, set };
}

export function SaveBar({ onSave, isPending, saved }: { onSave: () => void; isPending?: boolean; saved?: boolean }) {
  return (
    <div className="mt-4 flex items-center justify-end gap-3">
      {saved && <span className="text-[12px] font-semibold text-good">✓ Saved</span>}
      <button onClick={onSave} disabled={isPending} className="btn-primary disabled:opacity-60">
        {isPending ? "Saving…" : "Save changes"}
      </button>
    </div>
  );
}

export function Panel({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="panel p-[21px]">
      <h3 className="m-0 mb-1 text-[16px] font-semibold">{title}</h3>
      {description && <p className="subtitle mb-4">{description}</p>}
      <div>{children}</div>
    </div>
  );
}

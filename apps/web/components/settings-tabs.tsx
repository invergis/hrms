"use client";

import { useEffect, useState } from "react";

export const inputClass = "mt-1 w-full rounded-md border border-border px-3 py-2 text-sm";
export const labelClass = "text-xs font-medium text-slate-500";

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
      {saved && <span className="text-xs text-green-600">Saved</span>}
      <button onClick={onSave} disabled={isPending} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60">
        {isPending ? "Saving…" : "Save changes"}
      </button>
    </div>
  );
}

export function Panel({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-white p-6">
      <h2 className="text-sm font-semibold">{title}</h2>
      {description && <p className="mt-1 text-xs text-slate-500">{description}</p>}
      <div className="mt-4">{children}</div>
    </div>
  );
}

"use client";

import { useRef, useState } from "react";
import { DialogShell, Field, formInput } from "@/components/ui";
import { useVendors } from "@/hooks/use-bench-partners";
import { useCurrentPeriod } from "@/hooks/use-timesheet-periods";
import { useImportTimesheets, type ImportResult } from "@/hooks/use-timesheets";

// ---------------------------------------------------------------- Log hours

export function LogHoursDialog({
  employeeName, onCancel, onSave, isPending, error,
}: {
  employeeName: string;
  onCancel: () => void;
  onSave: (v: { vendorId: string; workDate: string; hours: number; notes?: string }) => void;
  isPending?: boolean; error?: string;
}) {
  const { data: vendorsData } = useVendors({ pageSize: 100 });
  const vendors = vendorsData?.items ?? [];
  const { data: period } = useCurrentPeriod();
  const periodStart = period?.periodStart.slice(0, 10);
  const periodEnd = period?.periodEnd.slice(0, 10);
  const [vendorId, setVendorId] = useState("");
  const [workDate, setWorkDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [hours, setHours] = useState(8);
  const [notes, setNotes] = useState("");

  return (
    <DialogShell
      title={`Log hours — ${employeeName}${period ? ` · ${period.label}` : ""}`}
      onCancel={onCancel}
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button
            onClick={() => onSave({ vendorId, workDate, hours, notes: notes || undefined })}
            disabled={isPending || !vendorId || !workDate || hours <= 0}
            className="btn-primary disabled:opacity-60"
          >
            {isPending ? "Saving…" : "Log hours"}
          </button>
        </>
      }
    >
      {error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Vendor" required span={2}>
          <select className={formInput} value={vendorId} onChange={(e) => setVendorId(e.target.value)}>
            <option value="">Select…</option>
            {vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </Field>
        <Field label="Date" required>
          <input
            type="date" className={formInput} value={workDate}
            min={periodStart} max={periodEnd}
            onChange={(e) => setWorkDate(e.target.value)}
          />
        </Field>
        <Field label="Hours" required>
          <input type="number" step="0.25" min={0} className={formInput} value={hours} onChange={(e) => setHours(Number(e.target.value))} />
        </Field>
        <Field label="Notes" span={2}>
          <input className={formInput} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" />
        </Field>
      </div>
    </DialogShell>
  );
}

// ---------------------------------------------------------------- Import timesheet

/** A file-picker button, not a modal — matches the payroll import's
 *  drop-in-place button rather than opening a whole dialog for one action. */
export function ImportTimesheetButton({ onImported }: { onImported?: (result: ImportResult) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const importTimesheets = useImportTimesheets();
  const [message, setMessage] = useState<string | null>(null);

  function handleFile(file: File) {
    setMessage(null);
    importTimesheets.mutate(file, {
      onSuccess: (result) => {
        setMessage(
          result.errors.length === 0
            ? `Imported ${result.createdCount} entries.`
            : `Imported ${result.createdCount} entries — ${result.errors.length} row(s) skipped (${result.errors.slice(0, 3).map((e) => `row ${e.rowNumber}: ${e.message}`).join("; ")}${result.errors.length > 3 ? "…" : ""}).`,
        );
        onImported?.(result);
      },
      onError: (e: any) => setMessage(e.message ?? "The file could not be imported."),
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button onClick={() => inputRef.current?.click()} disabled={importTimesheets.isPending} className="btn-secondary disabled:opacity-60">
        {importTimesheets.isPending ? "Importing…" : "⇪ Import timesheet"}
      </button>
      <input
        ref={inputRef} type="file" accept=".csv,.xlsx,.xls" className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }}
      />
      {message && <span className="max-w-[260px] text-right text-[11px] text-muted">{message}</span>}
    </div>
  );
}

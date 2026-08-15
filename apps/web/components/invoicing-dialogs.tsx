"use client";

import { useRef, useState } from "react";
import { DialogShell, Field, formInput } from "@/components/ui";
import { useImportWorkHours, type ImportResult } from "@/hooks/use-invoicing";

interface EmployeeOption { id: string; name: string; }

// ---------------------------------------------------------------- Assign employee

export function AssignEmployeeDialog({
  vendorName, employees, onCancel, onSave, isPending, error,
}: {
  vendorName: string; employees: EmployeeOption[];
  onCancel: () => void; onSave: (v: { employeeId: string; startDate: string; notes?: string }) => void;
  isPending?: boolean; error?: string;
}) {
  const [employeeId, setEmployeeId] = useState("");
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState("");

  return (
    <DialogShell
      title={`Assign employee to ${vendorName}`}
      onCancel={onCancel}
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button
            onClick={() => onSave({ employeeId, startDate, notes: notes || undefined })}
            disabled={isPending || !employeeId || !startDate}
            className="btn-primary disabled:opacity-60"
          >
            {isPending ? "Saving…" : "Assign"}
          </button>
        </>
      }
    >
      {error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Employee" required>
          <select className={formInput} value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
            <option value="">Select…</option>
            {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </Field>
        <Field label="Start date" required>
          <input type="date" className={formInput} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </Field>
        <Field label="Notes" span={2}>
          <input className={formInput} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" />
        </Field>
      </div>
    </DialogShell>
  );
}

// ---------------------------------------------------------------- Log hours

export function LogHoursDialog({
  vendorName, employees, onCancel, onSave, isPending, error,
}: {
  vendorName: string; employees: EmployeeOption[];
  onCancel: () => void; onSave: (v: { employeeId: string; workDate: string; hours: number; notes?: string }) => void;
  isPending?: boolean; error?: string;
}) {
  const [employeeId, setEmployeeId] = useState("");
  const [workDate, setWorkDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [hours, setHours] = useState(8);
  const [notes, setNotes] = useState("");

  return (
    <DialogShell
      title={`Log hours — ${vendorName}`}
      onCancel={onCancel}
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button
            onClick={() => onSave({ employeeId, workDate, hours, notes: notes || undefined })}
            disabled={isPending || !employeeId || !workDate || hours <= 0}
            className="btn-primary disabled:opacity-60"
          >
            {isPending ? "Saving…" : "Log hours"}
          </button>
        </>
      }
    >
      {error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Employee" required span={2}>
          <select className={formInput} value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
            <option value="">Select…</option>
            {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </Field>
        <Field label="Date" required>
          <input type="date" className={formInput} value={workDate} onChange={(e) => setWorkDate(e.target.value)} />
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
  const importHours = useImportWorkHours();
  const [message, setMessage] = useState<string | null>(null);

  function handleFile(file: File) {
    setMessage(null);
    importHours.mutate(file, {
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
      <button onClick={() => inputRef.current?.click()} disabled={importHours.isPending} className="btn-secondary disabled:opacity-60">
        {importHours.isPending ? "Importing…" : "⇪ Import timesheet"}
      </button>
      <input
        ref={inputRef} type="file" accept=".csv,.xlsx,.xls" className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }}
      />
      {message && <span className="max-w-[260px] text-right text-[11px] text-muted">{message}</span>}
    </div>
  );
}

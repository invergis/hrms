"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { DialogShell, Field, formInput } from "@/components/ui";
import { useVendors } from "@/hooks/use-bench-partners";
import { useEmployees } from "@/hooks/use-employees";
import { useImportTimesheets, type ImportResult, type Timesheet } from "@/hooks/use-timesheets";

// ---------------------------------------------------------------- Timesheet

/** Creates or edits a monthly timesheet — Employee + Vendor + Billing Month
 *  are fixed once created (they're the identity of the record), so only
 *  Total Hours / Notes are editable on an existing one. */
export function TimesheetDialog({
  employeeId: fixedEmployeeId, employeeName, timesheet, onCancel, onSave, isPending, error,
}: {
  employeeId?: string;
  employeeName?: string;
  timesheet?: Timesheet;
  onCancel: () => void;
  onSave: (v: { employeeId: string; vendorId: string; periodStart: string; totalHours: number; notes?: string }) => void;
  isPending?: boolean;
  error?: (Error & { existingTimesheetId?: string }) | undefined;
}) {
  const isEdit = !!timesheet;
  const { data: vendorsData } = useVendors({ pageSize: 100 });
  const vendors = vendorsData?.items ?? [];
  const { data: employeesData } = useEmployees({ pageSize: 200 });
  const employees = employeesData?.items ?? [];

  const [employeeId, setEmployeeId] = useState(timesheet?.employeeId ?? fixedEmployeeId ?? "");
  const [vendorId, setVendorId] = useState(timesheet?.vendorId ?? "");
  const [month, setMonth] = useState(() => (timesheet ? timesheet.periodStart.slice(0, 7) : new Date().toISOString().slice(0, 7)));
  const hasEntries = (timesheet?.entries.length ?? 0) > 0;
  const [totalHours, setTotalHours] = useState(timesheet ? Number(timesheet.totalHours) : 8);
  const [notes, setNotes] = useState(timesheet?.notes ?? "");

  const canSave = employeeId && vendorId && month && totalHours >= 0;

  return (
    <DialogShell
      title={isEdit ? `Edit timesheet — ${timesheet!.label}` : "New timesheet"}
      onCancel={onCancel}
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button
            onClick={() => onSave({ employeeId, vendorId, periodStart: `${month}-01`, totalHours, notes: notes || undefined })}
            disabled={isPending || !canSave}
            className="btn-primary disabled:opacity-60"
          >
            {isPending ? "Saving…" : isEdit ? "Save changes" : "Create timesheet"}
          </button>
        </>
      }
    >
      {error && !error.existingTimesheetId && (
        <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error.message}</div>
      )}
      {error?.existingTimesheetId && (
        <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">
          {error.message}{" "}
          <Link href={`/employees/timesheets/${error.existingTimesheetId}`} className="underline">View existing timesheet</Link>
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {fixedEmployeeId ? (
          <Field label="Employee" span={2}>
            <input className={formInput} value={employeeName ?? ""} disabled />
          </Field>
        ) : (
          <Field label="Employee" required span={2}>
            <select className={formInput} value={employeeId} disabled={isEdit} onChange={(e) => setEmployeeId(e.target.value)}>
              <option value="">Select…</option>
              {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </Field>
        )}
        <Field label="Vendor" required>
          <select className={formInput} value={vendorId} disabled={isEdit} onChange={(e) => setVendorId(e.target.value)}>
            <option value="">Select…</option>
            {vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </Field>
        <Field label="Billing month" required>
          <input type="month" className={formInput} value={month} disabled={isEdit} onChange={(e) => setMonth(e.target.value)} />
        </Field>
        <Field
          label="Total hours"
          required
          hint={hasEntries ? "Auto-calculated from the daily breakdown" : undefined}
        >
          <input
            type="number" step="0.25" min={0} className={formInput} value={totalHours} disabled={hasEntries}
            onChange={(e) => setTotalHours(Number(e.target.value))}
          />
          {hasEntries && (
            <span className="mt-[3px] block text-[11px] text-muted">
              Auto-calculated from {timesheet!.entries.length} daily entr{timesheet!.entries.length === 1 ? "y" : "ies"}.
            </span>
          )}
        </Field>
        <Field label="Notes" span={2}>
          <input className={formInput} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" />
        </Field>
      </div>
    </DialogShell>
  );
}

// ---------------------------------------------------------- Daily breakdown

export function DailyEntryDialog({
  periodStart, periodEnd, initial, onCancel, onSave, isPending, error,
}: {
  periodStart: string;
  periodEnd: string;
  initial?: { workDate: string; hours: number | string; notes?: string | null };
  onCancel: () => void;
  onSave: (v: { workDate: string; hours: number; notes?: string }) => void;
  isPending?: boolean;
  error?: string;
}) {
  const [workDate, setWorkDate] = useState(initial?.workDate.slice(0, 10) ?? periodStart.slice(0, 10));
  const [hours, setHours] = useState(initial ? Number(initial.hours) : 8);
  const [notes, setNotes] = useState(initial?.notes ?? "");

  return (
    <DialogShell
      title={initial ? "Edit daily entry" : "Add daily entry"}
      onCancel={onCancel}
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button
            onClick={() => onSave({ workDate, hours, notes: notes || undefined })}
            disabled={isPending || !workDate || hours <= 0}
            className="btn-primary disabled:opacity-60"
          >
            {isPending ? "Saving…" : "Save"}
          </button>
        </>
      }
    >
      {error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Date" required>
          <input
            type="date" className={formInput} value={workDate}
            min={periodStart.slice(0, 10)} max={periodEnd.slice(0, 10)}
            onChange={(e) => setWorkDate(e.target.value)}
          />
        </Field>
        <Field label="Hours" required>
          <input type="number" step="0.25" min={0} max={24} className={formInput} value={hours} onChange={(e) => setHours(Number(e.target.value))} />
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
        const parts = [`${result.createdTimesheets} new, ${result.updatedTimesheets} updated timesheet(s)`];
        if (result.errors.length > 0) parts.push(`${result.errors.length} row(s) skipped (${result.errors.slice(0, 3).map((e) => `row ${e.rowNumber}: ${e.message}`).join("; ")}${result.errors.length > 3 ? "…" : ""})`);
        if (result.conflicts.length > 0) parts.push(`${result.conflicts.length} conflict(s)`);
        setMessage(parts.join(" — "));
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

"use client";

import { useState } from "react";
import Link from "next/link";
import { DialogShell, Field, formInput } from "@/components/ui";
import { useC2CVendors } from "@/hooks/use-c2c-vendors";
import { useC2CConsultants } from "@/hooks/use-c2c-consultants";
import type { C2CTimesheet } from "@/hooks/use-c2c-timesheets";

// ------------------------------------------------------------- C2C Timesheet

/** Creates or edits a monthly C2C timesheet — Consultant + Client + Billing
 *  Month are fixed once created (they're the identity of the record), so
 *  only Total Hours / Notes are editable on an existing one. */
export function C2CTimesheetDialog({
  consultantId: fixedConsultantId, consultantName, timesheet, onCancel, onSave, isPending, error,
}: {
  consultantId?: string;
  consultantName?: string;
  timesheet?: C2CTimesheet;
  onCancel: () => void;
  onSave: (v: { consultantId: string; clientId: string; periodStart: string; totalHours: number; notes?: string }) => void;
  isPending?: boolean;
  error?: (Error & { existingTimesheetId?: string }) | undefined;
}) {
  const isEdit = !!timesheet;
  const { data: clientsData } = useC2CVendors({ pageSize: 100 });
  const clients = clientsData?.items ?? [];
  const { data: consultantsData } = useC2CConsultants({ pageSize: 200 });
  const consultants = consultantsData?.items ?? [];

  const [consultantId, setConsultantId] = useState(timesheet?.consultantId ?? fixedConsultantId ?? "");
  const [clientId, setClientId] = useState(timesheet?.clientId ?? "");
  const [month, setMonth] = useState(() => (timesheet ? timesheet.periodStart.slice(0, 7) : new Date().toISOString().slice(0, 7)));
  const hasEntries = (timesheet?.entries.length ?? 0) > 0;
  const [totalHours, setTotalHours] = useState(timesheet ? Number(timesheet.totalHours) : 8);
  const [notes, setNotes] = useState(timesheet?.notes ?? "");

  const canSave = consultantId && clientId && month && totalHours >= 0;

  return (
    <DialogShell
      title={isEdit ? `Edit timesheet — ${timesheet!.label}` : "New C2C timesheet"}
      onCancel={onCancel}
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button
            onClick={() => onSave({ consultantId, clientId, periodStart: `${month}-01`, totalHours, notes: notes || undefined })}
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
          <Link href={`/employees/c2c/timesheets/${error.existingTimesheetId}`} className="underline">View existing timesheet</Link>
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {fixedConsultantId ? (
          <Field label="Consultant" span={2}>
            <input className={formInput} value={consultantName ?? ""} disabled />
          </Field>
        ) : (
          <Field label="Consultant" required span={2}>
            <select className={formInput} value={consultantId} disabled={isEdit} onChange={(e) => setConsultantId(e.target.value)}>
              <option value="">Select…</option>
              {consultants.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
        )}
        <Field label="Client" required>
          <select className={formInput} value={clientId} disabled={isEdit} onChange={(e) => setClientId(e.target.value)}>
            <option value="">Select…</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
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

export function C2CDailyEntryDialog({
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

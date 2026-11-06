"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DialogShell, Field, formInput } from "@/components/ui";
import { JoiningDateNotice, JoiningUnlock, MonthSelect } from "@/components/joining-override";
import {
  JOINING_DATE_MESSAGE, formatJoined, monthProblem, monthRule, NO_OVERRIDE, overrideReady, type JoiningOverrideValue,
} from "@/lib/joining-date";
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
  onSave: (v: { consultantId: string; clientId: string; periodStart: string; totalHours: number; notes?: string } & Partial<JoiningOverrideValue>) => void;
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

  const [override, setOverride] = useState(NO_OVERRIDE);
  const consultant = consultants.find((c) => c.id === consultantId);
  const joinDate = timesheet?.consultant.startDate ?? consultant?.startDate;
  // Land on the first month they can have, not one that's disabled for them.
  useEffect(() => {
    const first = joinDate?.slice(0, 7);
    if (!isEdit && first && month < first && !override.overrideJoiningDate) setMonth(first);
  }, [joinDate, month, isEdit, override.overrideJoiningDate]);
  const name = timesheet?.consultant.name ?? consultant?.name ?? consultantName ?? "This consultant";
  const rule = monthRule(joinDate, month);
  // A saved timesheet can be kept or reduced; only added hours are checked.
  const keepsHistory = isEdit && totalHours <= Number(timesheet!.totalHours);
  const problem = keepsHistory ? null : monthProblem(rule, totalHours, name);
  const overridden = !!problem && overrideReady(override);

  const canSave = consultantId && clientId && month && totalHours >= 0 && (!problem || overridden);

  return (
    <DialogShell
      title={isEdit ? `Edit timesheet — ${timesheet!.label}` : "New C2C timesheet"}
      onCancel={onCancel}
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button
            onClick={() => onSave({ consultantId, clientId, periodStart: `${month}-01`, totalHours, notes: notes || undefined, ...(overridden ? override : {}) })}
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
      {problem && <JoiningDateNotice problem={problem} value={override} onChange={setOverride} />}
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
          <MonthSelect
            label="Billing month" joinDate={joinDate} value={month} disabled={isEdit}
            unlocked={override.overrideJoiningDate} onChange={setMonth}
          />
          {!problem && !isEdit && joinDate && <JoiningUnlock value={override} onChange={setOverride} />}
          {rule.kind === "partial" && (
            <span className="mt-[3px] block text-[11px] text-muted">From {formatJoined(rule.joinDate)}: up to {rule.maxHours} hours</span>
          )}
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
  periodStart, periodEnd, joinDate, personName, initial, onCancel, onSave, isPending, error,
}: {
  periodStart: string;
  periodEnd: string;
  joinDate?: string | null;
  personName: string;
  initial?: { workDate: string; hours: number | string; notes?: string | null };
  onCancel: () => void;
  onSave: (v: { workDate: string; hours: number; notes?: string } & Partial<JoiningOverrideValue>) => void;
  isPending?: boolean;
  error?: string;
}) {
  // Days before joining are greyed out, and a new entry starts on the first allowed day.
  const joined = joinDate?.slice(0, 10);
  const firstDay = joined && joined > periodStart.slice(0, 10) ? joined : periodStart.slice(0, 10);
  const [workDate, setWorkDate] = useState(initial?.workDate.slice(0, 10) ?? firstDay);
  const [hours, setHours] = useState(initial ? Number(initial.hours) : 8);
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [override, setOverride] = useState(NO_OVERRIDE);

  const keepsHistory = !!initial && workDate === initial.workDate.slice(0, 10) && hours <= Number(initial.hours);
  const problem = joined && workDate && workDate < joined && !keepsHistory
    ? `${JOINING_DATE_MESSAGE} ${personName} joined on ${formatJoined(joined)}.`
    : null;
  const overridden = !!problem && overrideReady(override);

  return (
    <DialogShell
      title={initial ? "Edit daily entry" : "Add daily entry"}
      onCancel={onCancel}
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button
            onClick={() => onSave({ workDate, hours, notes: notes || undefined, ...(overridden ? override : {}) })}
            disabled={isPending || !workDate || hours <= 0 || (!!problem && !overridden)}
            className="btn-primary disabled:opacity-60"
          >
            {isPending ? "Saving…" : "Save"}
          </button>
        </>
      }
    >
      {error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}
      {problem && <JoiningDateNotice problem={problem} value={override} onChange={setOverride} />}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Date" required>
          <input
            type="date" className={formInput} value={workDate}
            min={override.overrideJoiningDate ? periodStart.slice(0, 10) : firstDay} max={periodEnd.slice(0, 10)}
            onChange={(e) => {
              // A typed date can get past the picker's limit, so snap it to the first allowed day.
              const v = e.target.value;
              setWorkDate(v && v < firstDay && !override.overrideJoiningDate ? firstDay : v);
            }}
          />
          {!problem && joined && joined > periodStart.slice(0, 10) && <JoiningUnlock value={override} onChange={setOverride} />}
          {joined && joined > periodStart.slice(0, 10) && (
            <span className="mt-[3px] block text-[11px] text-muted">Available from {formatJoined(joined)}</span>
          )}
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

"use client";

import { useMemo, useState } from "react";
import { FormDialog, FormSection, Field, formInput } from "@/components/ui";
import { JoiningDateNotice, JoiningUnlock, MonthSelect } from "@/components/joining-override";
import { formatJoined, monthProblem, monthRule, NO_OVERRIDE, overrideReady } from "@/lib/joining-date";
import {
  useTimesheetPeople, useTimesheetVendors, type PeriodTimesheet, type PersonType,
} from "@/hooks/use-period-timesheets";

export interface TimesheetFormValues {
  personKey: string; // "W2:<id>" or "C2C:<id>"
  month: string; // "2026-10"
  vendorName: string;
  regularHours: number | "";
  overtimeHours: number | "";
  ptoHours: number | "";
  holidayHours: number | "";
  billRate: number | "";
  payRate: number | "";
  notes: string;
  overrideJoiningDate?: boolean;
  overrideReason?: string;
}

const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n || 0);
const num = (v: number | "") => Number(v) || 0;

/** Seeds the form from an existing timesheet (edit) or from a grid cell (add). */
export function formFromTimesheet(t: PeriodTimesheet): TimesheetFormValues {
  return {
    personKey: `${t.person.type}:${t.person.id}`,
    month: t.periodStart.slice(0, 7),
    vendorName: t.vendorName,
    regularHours: t.regularHours, overtimeHours: t.overtimeHours,
    ptoHours: t.ptoHours, holidayHours: t.holidayHours,
    billRate: t.billRate, payRate: t.payRate,
    notes: t.notes ?? "",
  };
}

/** Turns form values into the API body (before buildPayload's allow-list). */
export function toRequest(v: TimesheetFormValues, submit: boolean) {
  const [personType, personId] = v.personKey.split(":") as [PersonType, string];
  return {
    personType, personId,
    periodDate: `${v.month}-01`,
    vendorName: v.vendorName,
    regularHours: v.regularHours, overtimeHours: v.overtimeHours,
    ptoHours: v.ptoHours, holidayHours: v.holidayHours,
    billRate: v.billRate, payRate: v.payRate,
    notes: v.notes, submit,
    ...(v.overrideJoiningDate ? { overrideJoiningDate: true, overrideReason: v.overrideReason } : {}),
  };
}

interface Props {
  title: string;
  initial: Partial<TimesheetFormValues>;
  /** Set when editing a rejected timesheet, so the reason stays in view. */
  rejectionReason?: string | null;
  /** Editing an approved timesheet: it stays approved and its draft invoice
   *  line is updated, so there's a single save button. */
  approved?: boolean;
  lockPerson?: boolean;
  /** Editing a saved timesheet: it can be kept as it is, whatever the rule says. */
  editing?: boolean;
  onCancel: () => void;
  onSave: (values: TimesheetFormValues, submit: boolean) => void;
  isPending?: boolean;
  error?: string;
}

export function PeriodTimesheetDialog({ title, initial, rejectionReason, approved, lockPerson, editing, onCancel, onSave, isPending, error }: Props) {
  const { data: people } = useTimesheetPeople();
  const { data: vendors } = useTimesheetVendors();
  const [values, setValues] = useState<TimesheetFormValues>({
    personKey: "", month: new Date().toISOString().slice(0, 7),
    vendorName: "", regularHours: "", overtimeHours: "", ptoHours: "", holidayHours: "",
    billRate: "", payRate: "", notes: "",
    ...initial,
  });

  const [override, setOverride] = useState(NO_OVERRIDE);

  const person = useMemo(
    () => people?.find((p) => `${p.type}:${p.id}` === values.personKey),
    [people, values.personKey],
  );
  const isC2C = values.personKey.startsWith("C2C:");

  const set = (k: keyof TimesheetFormValues) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const v = e.target.type === "number" ? (e.target.value === "" ? "" : Number(e.target.value)) : e.target.value;
      setValues((s) => ({ ...s, [k]: v }));
    };

  // Picking a person fills in their current rates and usual vendor. Rates are
  // then saved on the timesheet, so changing them later on the person's
  // record won't rewrite this period.
  const choosePerson = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const key = e.target.value;
    const p = people?.find((x) => `${x.type}:${x.id}` === key);
    setValues((s) => ({
      ...s,
      personKey: key,
      ...(p ? { billRate: p.defaultBillRate, payRate: p.defaultPayRate, vendorName: s.vendorName || p.defaultVendor } : {}),
      // Land on the first month they can have, not one that's disabled for them.
      month: p?.joinDate && s.month < p.joinDate.slice(0, 7) && !override.overrideJoiningDate ? p.joinDate.slice(0, 7) : s.month,
    }));
  };

  const billable = (num(values.regularHours) + num(values.overtimeHours)) * num(values.billRate);
  const passThrough = (num(values.regularHours) + num(values.overtimeHours)) * num(values.payRate);
  const anyHours = num(values.regularHours) + num(values.overtimeHours) + num(values.ptoHours) + num(values.holidayHours) > 0;

  // Timesheets start from the joining date. A month has one total, so the
  // joining month is limited by the hours the remaining weekdays can hold.
  const workdayHours = num(values.regularHours) + num(values.ptoHours) + num(values.holidayHours);
  const keepsHistory = !!editing && monthRule(person?.joinDate, values.month).kind !== "before"
    && values.personKey === initial.personKey && values.month === initial.month
    && workdayHours <= num(initial.regularHours ?? "") + num(initial.ptoHours ?? "") + num(initial.holidayHours ?? "");
  const rule = monthRule(person?.joinDate, values.month);
  const problem = person && !keepsHistory ? monthProblem(rule, workdayHours, person.name) : null;
  const overridden = !!problem && overrideReady(override);
  const save = (submit: boolean) => onSave({ ...values, ...(overridden ? override : NO_OVERRIDE) }, submit);

  const missing = [
    !values.personKey ? "person" : null,
    problem && !overridden ? "dates on or after joining" : null,
    !values.vendorName.trim() ? "vendor" : null,
    values.billRate === "" || values.payRate === "" ? "rates" : null,
  ].filter(Boolean);

  const w2 = people?.filter((p) => p.type === "W2") ?? [];
  const c2c = people?.filter((p) => p.type === "C2C") ?? [];

  return (
    <FormDialog
      title={title}
      subtitle="Hours for one month."
      onCancel={onCancel}
      footer={
        <>
          <div className="mr-auto flex flex-wrap items-center gap-5">
            <Figure label="Billable" value={money(billable)} strong />
            {isC2C && <Figure label="Paid to employer" value={money(passThrough)} />}
            {isC2C && <Figure label="Our margin" value={money(billable - passThrough)} />}
          </div>
          {missing.length > 0 && (
            <span className="self-center text-[12.5px] text-muted">Still needed: {missing.join(", ")}</span>
          )}
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          {approved ? (
            <button
              onClick={() => save(false)}
              disabled={isPending || missing.length > 0 || !anyHours}
              className="btn-primary"
            >
              {isPending ? "Saving…" : "Save changes"}
            </button>
          ) : (
            <>
              <button onClick={() => save(false)} disabled={isPending || missing.length > 0} className="btn-secondary">
                Save draft
              </button>
              <button
                onClick={() => save(true)}
                disabled={isPending || missing.length > 0 || !anyHours}
                className="btn-primary"
              >
                {isPending ? "Saving…" : "Save & submit"}
              </button>
            </>
          )}
        </>
      }
    >
      {error && <div className="mb-4 rounded-lg bg-bad-bg px-4 py-3 text-[13px] font-semibold text-bad">{error}</div>}
      {problem && <JoiningDateNotice problem={problem} value={override} onChange={setOverride} />}
      {approved && (
        <div className="mb-4 rounded-lg bg-warn-bg px-4 py-3 text-[13px] text-warn">
          This timesheet is approved. Saving keeps it approved and updates its line on the draft invoice.
        </div>
      )}
      {rejectionReason && (
        <div className="mb-4 rounded-lg bg-warn-bg px-4 py-3 text-[13px] text-warn">
          <span className="font-semibold">Rejected:</span> {rejectionReason}
        </div>
      )}

      <FormSection title="Who and when" columns={4}>
        <Field label="Person" required span={2}>
          <select className={formInput} value={values.personKey} onChange={choosePerson} disabled={lockPerson}>
            <option value="">Select…</option>
            {w2.length > 0 && (
              <optgroup label="W2 employees">
                {w2.map((p) => <option key={p.id} value={`W2:${p.id}`}>{p.name} · {p.code}</option>)}
              </optgroup>
            )}
            {c2c.length > 0 && (
              <optgroup label="C2C consultants">
                {c2c.map((p) => <option key={p.id} value={`C2C:${p.id}`}>{p.name} · {p.code}</option>)}
              </optgroup>
            )}
          </select>
        </Field>
        <Field label="Month" required span={2}>
          <MonthSelect
            label="Month" joinDate={person?.joinDate} value={values.month} unlocked={override.overrideJoiningDate}
            onChange={(month) => setValues((s) => ({ ...s, month }))}
          />
          {!problem && person?.joinDate && <JoiningUnlock value={override} onChange={setOverride} />}
          {rule.kind === "partial" && (
            <span className="mt-[3px] block text-[11px] text-muted">
              From {formatJoined(rule.joinDate)}: {rule.weekdays} working day{rule.weekdays === 1 ? "" : "s"}, up to {rule.maxHours} regular, PTO and holiday hours
            </span>
          )}
        </Field>
        <Field label="Vendor (billed to)" required span={2}>
          <input
            className={formInput} list="timesheet-vendors" value={values.vendorName} onChange={set("vendorName")}
            placeholder="Who this work is billed to"
          />
          <datalist id="timesheet-vendors">
            {vendors?.map((v) => <option key={v} value={v} />)}
          </datalist>
        </Field>
        {isC2C && person?.employerName && (
          <Field label="C2C employer (paid)" span={2}>
            <input className={`${formInput} bg-sidebar`} value={person.employerName} readOnly />
          </Field>
        )}
      </FormSection>

      <FormSection title="Hours" columns={4}>
        <Field label="Regular">
          <input type="number" step="0.25" min={0} className={formInput} value={values.regularHours} onChange={set("regularHours")} />
        </Field>
        <Field label="Overtime">
          <input type="number" step="0.25" min={0} className={formInput} value={values.overtimeHours} onChange={set("overtimeHours")} />
        </Field>
        <Field label="PTO" hint="Not billed">
          <input type="number" step="0.25" min={0} className={formInput} value={values.ptoHours} onChange={set("ptoHours")} placeholder="Not billed" />
        </Field>
        <Field label="Holiday" hint="Not billed">
          <input type="number" step="0.25" min={0} className={formInput} value={values.holidayHours} onChange={set("holidayHours")} placeholder="Not billed" />
        </Field>
      </FormSection>

      <FormSection title="Rates for this period" columns={4}>
        <Field label="Bill rate ($/hr)" required>
          <input type="number" step="0.01" min={0} className={formInput} value={values.billRate} onChange={set("billRate")} />
        </Field>
        <Field label={isC2C ? "Pay rate to employer ($/hr)" : "Pay rate ($/hr)"} required>
          <input type="number" step="0.01" min={0} className={formInput} value={values.payRate} onChange={set("payRate")} />
        </Field>
        <Field label="Notes" span={2}>
          <input className={formInput} value={values.notes} onChange={set("notes")} placeholder="Optional" />
        </Field>
      </FormSection>
    </FormDialog>
  );
}

function Figure({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <span className="text-[12px] text-muted">
      {label}{" "}
      <span className={`tabular-nums ${strong ? "text-[14px] font-bold text-ink" : "font-semibold text-ink"}`}>{value}</span>
    </span>
  );
}

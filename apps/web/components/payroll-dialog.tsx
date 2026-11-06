"use client";

import { useState } from "react";
import { FormDialog, FormSection, Field, formInput } from "@/components/ui";
import { useEmployees } from "@/hooks/use-employees";
import { calcPayroll } from "@/lib/payroll-calc";

const DEPARTMENTS = ["Engineering", "Operations", "Finance", "Sales"];
const METHODS = [
  { value: "CASH", label: "Cash" },
  { value: "CHECK", label: "Check" },
  { value: "BANK_TRANSFER", label: "Bank transfer" },
];
const STATUSES = ["DRAFT", "PENDING", "PAID", "CANCELLED"];

export interface PayrollFormValues {
  employeeId: string;
  payrollCode?: string;
  department: string;
  periodStart: string;
  periodEnd: string;
  payrollDate: string;
  hours: number;
  overtimeHours: number;
  rate: number;
  bonus: number;
  commission: number;
  allowance: number;
  tax: number;
  insurance: number;
  retirement: number;
  otherDeductions: number;
  employerLiability: number;
  otherEmployerCosts: number;
  method: string;
  status: string;
  checkNumber?: string;
  bankRef?: string;
  notes?: string;
}

const empty: PayrollFormValues = {
  employeeId: "", payrollCode: "", department: "", periodStart: "", periodEnd: "", payrollDate: "",
  hours: 0, overtimeHours: 0, rate: 0, bonus: 0, commission: 0, allowance: 0, tax: 0, insurance: 0,
  retirement: 0, otherDeductions: 0, employerLiability: 0, otherEmployerCosts: 0, method: "BANK_TRANSFER", status: "DRAFT",
  checkNumber: "", bankRef: "", notes: "",
};

const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n || 0);

const NUMERIC_FIELDS = [
  "hours", "overtimeHours", "rate", "bonus", "commission", "allowance",
  "tax", "insurance", "retirement", "otherDeductions", "employerLiability", "otherEmployerCosts",
] as const;

/**
 * Editing seeds `initial` from the API record, whose Decimal columns
 * (hours, rate, tax, ...) arrive as JSON strings, e.g. "40.00". calcPayroll's
 * `+` string-concatenates instead of adding once it hits one of those, so the
 * live Net/Expense preview came out garbled (or NaN) until every field had
 * been touched. Coerce them to numbers up front so the preview is correct
 * from the moment the dialog opens.
 */
function normalizeInitial(initial?: Partial<PayrollFormValues>): Partial<PayrollFormValues> {
  if (!initial) return {};
  const out: Partial<PayrollFormValues> = { ...initial };
  for (const key of NUMERIC_FIELDS) {
    if (key in out) out[key] = Number(out[key]) || 0;
  }
  return out;
}

interface Props {
  title: string;
  initial?: Partial<PayrollFormValues>;
  onCancel: () => void;
  onSave: (values: PayrollFormValues) => void;
  isPending?: boolean;
  error?: string;
}

export function PayrollDialog({ title, initial, onCancel, onSave, isPending, error }: Props) {
  const [values, setValues] = useState<PayrollFormValues>({ ...empty, ...normalizeInitial(initial) });
  const { data: employeesData } = useEmployees({ pageSize: 200 });

  const set = (k: keyof PayrollFormValues) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const v = e.target.type === "number" ? Number(e.target.value) : e.target.value;
      setValues((s) => ({ ...s, [k]: v }));
    };

  const { totalPay, net, expense } = calcPayroll(values);

  const missing = [
    !values.employeeId ? "employee" : null,
    !values.periodStart || !values.periodEnd ? "pay period" : null,
  ].filter(Boolean);

  return (
    <FormDialog
      title={title}
      subtitle="Totals are calculated as you type."
      onCancel={onCancel}
      footer={
        <>
          {/* The running totals sit with the Save button — the figures being
              committed should be visible at the moment of committing them. */}
          <div className="mr-auto flex flex-wrap items-center gap-5">
            <Total label="Total pay" value={money(totalPay)} />
            <Total label="Net pay" value={money(net)} strong />
            <Total label="Total expenses" value={money(expense)} />
          </div>
          {missing.length > 0 && (
            <span className="self-center text-[12.5px] text-muted">Still needed: {missing.join(" and ")}</span>
          )}
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button
            onClick={() => onSave(values)}
            disabled={isPending || missing.length > 0}
            className="btn-primary disabled:opacity-60"
          >
            {isPending ? "Saving…" : "Save payroll"}
          </button>
        </>
      }
    >
      {error && <div className="mb-4 rounded-lg bg-bad-bg px-4 py-3 text-[13px] font-semibold text-bad">{error}</div>}

      <FormSection title="Run details" columns={4}>
        <Field label="Employee" required>
          <select className={formInput} value={values.employeeId ?? ""} onChange={set("employeeId")}>
            <option value="">Select…</option>
            {employeesData?.items.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </Field>
        <Field label="Department">
          <select className={formInput} value={values.department ?? ""} onChange={set("department")}>
            <option value="">Select…</option>
            {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </Field>
        <Field label="Payroll ID" hint="Generated if left blank">
          <input className={formInput} value={values.payrollCode ?? ""} onChange={set("payrollCode")} />
        </Field>
        <Field label="Status">
          <select className={formInput} value={values.status ?? ""} onChange={set("status")}>
            {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
          </select>
        </Field>
      </FormSection>

      <FormSection title="Pay period" columns={4}>
        <Field label="Period start" required>
          <input type="date" className={formInput} value={values.periodStart ?? ""} onChange={set("periodStart")} />
        </Field>
        <Field label="Period end" required>
          <input type="date" className={formInput} value={values.periodEnd ?? ""} onChange={set("periodEnd")} />
        </Field>
        <Field label="Payroll date" hint="When it is paid">
          <input type="date" className={formInput} value={values.payrollDate ?? ""} onChange={set("payrollDate")} />
        </Field>
        <Field label="Payment method">
          <select className={formInput} value={values.method ?? ""} onChange={set("method")}>
            {METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
        </Field>
      </FormSection>

      <FormSection title="Earnings" columns={4}>
        <Field label="Hours worked">
          <input type="number" step="0.1" min={0} className={formInput} value={values.hours ?? ""} onChange={set("hours")} />
        </Field>
        <Field label="Overtime hours" hint="Paid at 1.5×">
          <input type="number" step="0.1" min={0} className={formInput} value={values.overtimeHours ?? ""} onChange={set("overtimeHours")} />
        </Field>
        <Field label="Hourly rate">
          <input type="number" step="0.01" min={0} className={formInput} value={values.rate ?? ""} onChange={set("rate")} />
        </Field>
        <Field label="Bonus">
          <input type="number" step="0.01" min={0} className={formInput} value={values.bonus ?? ""} onChange={set("bonus")} />
        </Field>
        <Field label="Commission">
          <input type="number" step="0.01" min={0} className={formInput} value={values.commission ?? ""} onChange={set("commission")} />
        </Field>
        <Field label="Allowance">
          <input type="number" step="0.01" min={0} className={formInput} value={values.allowance ?? ""} onChange={set("allowance")} />
        </Field>
        <Field label="Employer liability" hint="Employer cost, not deducted">
          <input type="number" step="0.01" min={0} className={formInput} value={values.employerLiability ?? ""} onChange={set("employerLiability")} />
        </Field>
        <Field label="Other employer costs" hint="Employer-paid, beyond liability">
          <input type="number" step="0.01" min={0} className={formInput} value={values.otherEmployerCosts ?? ""} onChange={set("otherEmployerCosts")} />
        </Field>
        {values.method === "CHECK" && (
          <Field label="Check number">
            <input className={formInput} placeholder="e.g. 10245" value={values.checkNumber ?? ""} onChange={set("checkNumber")} />
          </Field>
        )}
        {values.method === "BANK_TRANSFER" && (
          <Field label="Bank transfer ref.">
            <input className={formInput} placeholder="e.g. TRX-88213" value={values.bankRef ?? ""} onChange={set("bankRef")} />
          </Field>
        )}
      </FormSection>

      <FormSection title="Deductions" columns={4}>
        <Field label="Tax withheld">
          <input type="number" step="0.01" min={0} className={formInput} value={values.tax ?? ""} onChange={set("tax")} />
        </Field>
        <Field label="Insurance">
          <input type="number" step="0.01" min={0} className={formInput} value={values.insurance ?? ""} onChange={set("insurance")} />
        </Field>
        <Field label="Retirement">
          <input type="number" step="0.01" min={0} className={formInput} value={values.retirement ?? ""} onChange={set("retirement")} />
        </Field>
        <Field label="Other deductions">
          <input type="number" step="0.01" min={0} className={formInput} value={values.otherDeductions ?? ""} onChange={set("otherDeductions")} />
        </Field>
        <Field label="Notes" span={4}>
          <textarea rows={2} className={formInput} placeholder="Optional notes about this payroll run"
            value={values.notes ?? ""} onChange={set("notes")} />
        </Field>
      </FormSection>
    </FormDialog>
  );
}

/** Compact running total for the dialog footer. */
function Total({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <span className="flex flex-col leading-tight">
      <span className="text-[10.5px] font-bold uppercase tracking-[.3px] text-muted">{label}</span>
      <span className={`text-[15px] ${strong ? "font-bold text-ink" : "font-semibold text-[#334966]"}`}>{value}</span>
    </span>
  );
}

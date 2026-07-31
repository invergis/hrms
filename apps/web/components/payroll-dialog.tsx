"use client";

import { useEffect, useState } from "react";
import { useEmployees } from "@/hooks/use-employees";

const DEPARTMENTS = ["Engineering", "Operations", "Finance", "Sales"];
const METHODS = [
  { value: "CASH", label: "Cash" },
  { value: "CHECK", label: "Check" },
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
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
  method: string;
  status: string;
  checkNumber?: string;
  bankRef?: string;
  notes?: string;
}

const empty: PayrollFormValues = {
  employeeId: "", payrollCode: "", department: "", periodStart: "", periodEnd: "", payrollDate: "",
  hours: 0, overtimeHours: 0, rate: 0, bonus: 0, commission: 0, allowance: 0, tax: 0, insurance: 0,
  retirement: 0, otherDeductions: 0, employerLiability: 0, method: "BANK_TRANSFER", status: "DRAFT",
  checkNumber: "", bankRef: "", notes: "",
};

const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n || 0);

interface Props {
  title: string;
  initial?: Partial<PayrollFormValues>;
  onCancel: () => void;
  onSave: (values: PayrollFormValues) => void;
  isPending?: boolean;
  error?: string;
}

export function PayrollDialog({ title, initial, onCancel, onSave, isPending, error }: Props) {
  const [values, setValues] = useState<PayrollFormValues>({ ...empty, ...initial });
  const { data: employeesData } = useEmployees({ pageSize: 200 });

  const set = (k: keyof PayrollFormValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const v = e.target.type === "number" ? Number(e.target.value) : e.target.value;
    setValues((s) => ({ ...s, [k]: v }));
  };

  const gross = values.hours * values.rate + values.overtimeHours * values.rate * 1.5;
  const net = gross + values.bonus + values.commission + values.allowance - values.tax - values.insurance - values.retirement - values.otherDeductions;
  const expense = gross + values.employerLiability;

  const inputClass = "mt-1 w-full rounded-md border border-border px-3 py-2 text-sm";
  const labelClass = "text-xs font-medium text-slate-500";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-8 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-lg max-h-[90vh] overflow-y-auto">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold">{title}</h2>
          <button onClick={onCancel} className="text-slate-400 hover:text-slate-600">×</button>
        </div>

        {error && <div className="mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className={labelClass}>EMPLOYEE
            <select className={inputClass} value={values.employeeId} onChange={set("employeeId")}>
              <option value="">Select…</option>
              {employeesData?.items.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </label>
          <label className={labelClass}>PAYROLL ID
            <input className={inputClass} placeholder="Auto-generated if left blank" value={values.payrollCode} onChange={set("payrollCode")} />
          </label>
          <label className={labelClass}>PAY PERIOD START
            <input type="date" className={inputClass} value={values.periodStart} onChange={set("periodStart")} />
          </label>
          <label className={labelClass}>PAY PERIOD END
            <input type="date" className={inputClass} value={values.periodEnd} onChange={set("periodEnd")} />
          </label>
          <label className={labelClass}>PAYROLL DATE
            <input type="date" className={inputClass} value={values.payrollDate} onChange={set("payrollDate")} />
          </label>
          <label className={labelClass}>DEPARTMENT
            <select className={inputClass} value={values.department} onChange={set("department")}>
              <option value="">Select…</option>
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </label>
          <label className={labelClass}>HOURS WORKED
            <input type="number" step="0.1" min={0} className={inputClass} value={values.hours} onChange={set("hours")} />
          </label>
          <label className={labelClass}>OVERTIME HOURS
            <input type="number" step="0.1" min={0} className={inputClass} value={values.overtimeHours} onChange={set("overtimeHours")} />
          </label>
          <label className={labelClass}>HOURLY RATE
            <input type="number" step="0.01" min={0} className={inputClass} value={values.rate} onChange={set("rate")} />
          </label>
          <label className={labelClass}>BONUS
            <input type="number" step="0.01" min={0} className={inputClass} value={values.bonus} onChange={set("bonus")} />
          </label>
          <label className={labelClass}>COMMISSION
            <input type="number" step="0.01" min={0} className={inputClass} value={values.commission} onChange={set("commission")} />
          </label>
          <label className={labelClass}>ALLOWANCE
            <input type="number" step="0.01" min={0} className={inputClass} value={values.allowance} onChange={set("allowance")} />
          </label>
          <label className={labelClass}>TAX
            <input type="number" step="0.01" min={0} className={inputClass} value={values.tax} onChange={set("tax")} />
          </label>
          <label className={labelClass}>INSURANCE
            <input type="number" step="0.01" min={0} className={inputClass} value={values.insurance} onChange={set("insurance")} />
          </label>
          <label className={labelClass}>RETIREMENT
            <input type="number" step="0.01" min={0} className={inputClass} value={values.retirement} onChange={set("retirement")} />
          </label>
          <label className={labelClass}>OTHER DEDUCTIONS
            <input type="number" step="0.01" min={0} className={inputClass} value={values.otherDeductions} onChange={set("otherDeductions")} />
          </label>
          <label className={labelClass}>EMPLOYER LIABILITY
            <input type="number" step="0.01" min={0} className={inputClass} value={values.employerLiability} onChange={set("employerLiability")} />
          </label>
          <label className={labelClass}>PAYMENT METHOD
            <select className={inputClass} value={values.method} onChange={set("method")}>
              {METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </label>
          <label className={labelClass}>STATUS
            <select className={inputClass} value={values.status} onChange={set("status")}>
              {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
            </select>
          </label>
          {values.method === "CHECK" && (
            <label className={labelClass}>CHECK NUMBER
              <input className={inputClass} placeholder="e.g. 10245" value={values.checkNumber} onChange={set("checkNumber")} />
            </label>
          )}
          {values.method === "BANK_TRANSFER" && (
            <label className={labelClass}>BANK TRANSFER REF.
              <input className={inputClass} placeholder="e.g. TRX-88213" value={values.bankRef} onChange={set("bankRef")} />
            </label>
          )}
          <label className={`${labelClass} md:col-span-2`}>NOTES
            <textarea className={inputClass} placeholder="Optional notes about this payroll run" value={values.notes} onChange={set("notes")} />
          </label>

          <div className="md:col-span-2 grid grid-cols-3 gap-3 rounded-md bg-slate-50 p-3">
            <div><span className="text-xs text-slate-500">Gross pay</span><div className="font-semibold">{money(gross)}</div></div>
            <div><span className="text-xs text-slate-500">Net pay</span><div className="font-semibold">{money(net)}</div></div>
            <div><span className="text-xs text-slate-500">Payroll expense</span><div className="font-semibold">{money(expense)}</div></div>
          </div>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onCancel} className="rounded-md border border-border px-4 py-2 text-sm">Cancel</button>
          <button
            onClick={() => onSave(values)}
            disabled={isPending}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
          >
            {isPending ? "Saving…" : "Save payroll"}
          </button>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useEmployees } from "@/hooks/use-employees";
import { calcPayroll } from "@/lib/payroll-calc";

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

  const { gross, net, expense } = calcPayroll(values);

  const inputClass = "mt-1 w-full rounded-[7px] border border-[#d5dce6] bg-white px-[9px] py-2 text-[#263449]";
  const labelClass = "text-[12px] font-semibold text-[#526176]";

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#10243d88] px-4 py-8">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[13px] bg-white p-6 shadow-[0_24px_70px_#13243a55]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="m-0 text-[16px] font-semibold">{title}</h2>
          <button onClick={onCancel} className="cursor-pointer border-0 bg-transparent px-1 text-[21px] text-muted hover:text-ink">×</button>
        </div>

        {error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className={labelClass}>EMPLOYEE
            <select className={inputClass} value={values.employeeId ?? ""} onChange={set("employeeId")}>
              <option value="">Select…</option>
              {employeesData?.items.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </label>
          <label className={labelClass}>PAYROLL ID
            <input className={inputClass} placeholder="Auto-generated if left blank" value={values.payrollCode ?? ""} onChange={set("payrollCode")} />
          </label>
          <label className={labelClass}>PAY PERIOD START
            <input type="date" className={inputClass} value={values.periodStart ?? ""} onChange={set("periodStart")} />
          </label>
          <label className={labelClass}>PAY PERIOD END
            <input type="date" className={inputClass} value={values.periodEnd ?? ""} onChange={set("periodEnd")} />
          </label>
          <label className={labelClass}>PAYROLL DATE
            <input type="date" className={inputClass} value={values.payrollDate ?? ""} onChange={set("payrollDate")} />
          </label>
          <label className={labelClass}>DEPARTMENT
            <select className={inputClass} value={values.department ?? ""} onChange={set("department")}>
              <option value="">Select…</option>
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </label>
          <label className={labelClass}>HOURS WORKED
            <input type="number" step="0.1" min={0} className={inputClass} value={values.hours ?? ""} onChange={set("hours")} />
          </label>
          <label className={labelClass}>OVERTIME HOURS
            <input type="number" step="0.1" min={0} className={inputClass} value={values.overtimeHours ?? ""} onChange={set("overtimeHours")} />
          </label>
          <label className={labelClass}>HOURLY RATE
            <input type="number" step="0.01" min={0} className={inputClass} value={values.rate ?? ""} onChange={set("rate")} />
          </label>
          <label className={labelClass}>BONUS
            <input type="number" step="0.01" min={0} className={inputClass} value={values.bonus ?? ""} onChange={set("bonus")} />
          </label>
          <label className={labelClass}>COMMISSION
            <input type="number" step="0.01" min={0} className={inputClass} value={values.commission ?? ""} onChange={set("commission")} />
          </label>
          <label className={labelClass}>ALLOWANCE
            <input type="number" step="0.01" min={0} className={inputClass} value={values.allowance ?? ""} onChange={set("allowance")} />
          </label>
          <label className={labelClass}>TAX
            <input type="number" step="0.01" min={0} className={inputClass} value={values.tax ?? ""} onChange={set("tax")} />
          </label>
          <label className={labelClass}>INSURANCE
            <input type="number" step="0.01" min={0} className={inputClass} value={values.insurance ?? ""} onChange={set("insurance")} />
          </label>
          <label className={labelClass}>RETIREMENT
            <input type="number" step="0.01" min={0} className={inputClass} value={values.retirement ?? ""} onChange={set("retirement")} />
          </label>
          <label className={labelClass}>OTHER DEDUCTIONS
            <input type="number" step="0.01" min={0} className={inputClass} value={values.otherDeductions ?? ""} onChange={set("otherDeductions")} />
          </label>
          <label className={labelClass}>EMPLOYER LIABILITY
            <input type="number" step="0.01" min={0} className={inputClass} value={values.employerLiability ?? ""} onChange={set("employerLiability")} />
          </label>
          <label className={labelClass}>PAYMENT METHOD
            <select className={inputClass} value={values.method ?? ""} onChange={set("method")}>
              {METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </label>
          <label className={labelClass}>STATUS
            <select className={inputClass} value={values.status ?? ""} onChange={set("status")}>
              {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
            </select>
          </label>
          {values.method === "CHECK" && (
            <label className={labelClass}>CHECK NUMBER
              <input className={inputClass} placeholder="e.g. 10245" value={values.checkNumber ?? ""} onChange={set("checkNumber")} />
            </label>
          )}
          {values.method === "BANK_TRANSFER" && (
            <label className={labelClass}>BANK TRANSFER REF.
              <input className={inputClass} placeholder="e.g. TRX-88213" value={values.bankRef ?? ""} onChange={set("bankRef")} />
            </label>
          )}
          <label className={`${labelClass} md:col-span-2`}>NOTES
            <textarea className={inputClass} placeholder="Optional notes about this payroll run" value={values.notes ?? ""} onChange={set("notes")} />
          </label>

          <div className="md:col-span-2 grid grid-cols-3 gap-2.5 rounded-[9px] border border-dashed border-[#c9d5e6] bg-[#f6f8fc] px-3.5 py-3">
            <div><span className="block text-[11px] font-bold uppercase text-muted">Gross pay</span><div className="mt-1 block text-[16px] font-bold">{money(gross)}</div></div>
            <div><span className="block text-[11px] font-bold uppercase text-muted">Net pay</span><div className="mt-1 block text-[16px] font-bold">{money(net)}</div></div>
            <div><span className="block text-[11px] font-bold uppercase text-muted">Payroll expense</span><div className="mt-1 block text-[16px] font-bold">{money(expense)}</div></div>
          </div>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button
            onClick={() => onSave(values)}
            disabled={isPending}
            className="btn-primary disabled:opacity-60"
          >
            {isPending ? "Saving…" : "Save payroll"}
          </button>
        </div>
      </div>
    </div>
  );
}

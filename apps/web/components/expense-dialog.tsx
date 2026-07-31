"use client";

import { useState } from "react";
import { useEmployees } from "@/hooks/use-employees";
import { EXPENSE_CATEGORIES } from "@invergis/shared";

const DEPARTMENTS = ["Engineering", "Operations", "Finance", "Sales"];
const CURRENCIES = ["USD", "EUR", "GBP", "INR", "CAD", "AUD"];
const STATUSES = ["PENDING", "APPROVED", "REJECTED", "PAID"];
const METHODS = [
  { value: "CASH", label: "Cash" },
  { value: "COMPANY_CARD", label: "Company Card" },
  { value: "CREDIT_CARD", label: "Credit Card" },
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
  { value: "CHEQUE", label: "Cheque" },
];

export interface ExpenseFormValues {
  employeeId: string;
  expenseCode?: string;
  expenseDate: string;
  department: string;
  category: string;
  vendor: string;
  amount: number;
  currency: string;
  approvalStatus: string;
  paymentMethod: string;
  project?: string;
  client?: string;
  description?: string;
  notes?: string;
}

const empty: ExpenseFormValues = {
  employeeId: "", expenseCode: "", expenseDate: "", department: "", category: "", vendor: "",
  amount: 0, currency: "USD", approvalStatus: "PENDING", paymentMethod: "COMPANY_CARD",
  project: "", client: "", description: "", notes: "",
};

interface Props {
  title: string;
  initial?: Partial<ExpenseFormValues>;
  onCancel: () => void;
  onSave: (values: ExpenseFormValues) => void;
  isPending?: boolean;
  error?: string;
}

export function ExpenseDialog({ title, initial, onCancel, onSave, isPending, error }: Props) {
  const [values, setValues] = useState<ExpenseFormValues>({ ...empty, ...initial });
  const { data: employeesData } = useEmployees({ pageSize: 200 });

  const set = (k: keyof ExpenseFormValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const v = e.target.type === "number" ? Number(e.target.value) : e.target.value;
    setValues((s) => ({ ...s, [k]: v }));
  };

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
          <label className={labelClass}>EXPENSE ID
            <input className={inputClass} placeholder="Auto-generated if left blank" value={values.expenseCode} onChange={set("expenseCode")} />
          </label>
          <label className={labelClass}>EXPENSE DATE
            <input type="date" className={inputClass} value={values.expenseDate} onChange={set("expenseDate")} />
          </label>
          <label className={labelClass}>DEPARTMENT
            <select className={inputClass} value={values.department} onChange={set("department")}>
              <option value="">Select…</option>
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </label>
          <label className={labelClass}>CATEGORY
            <select className={inputClass} value={values.category} onChange={set("category")}>
              <option value="">Select…</option>
              {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className={labelClass}>VENDOR
            <input className={inputClass} placeholder="e.g. Delta Airlines" value={values.vendor} onChange={set("vendor")} />
          </label>
          <label className={labelClass}>AMOUNT
            <input type="number" step="0.01" min={0} className={inputClass} value={values.amount} onChange={set("amount")} />
          </label>
          <label className={labelClass}>CURRENCY
            <select className={inputClass} value={values.currency} onChange={set("currency")}>
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className={labelClass}>APPROVAL STATUS
            <select className={inputClass} value={values.approvalStatus} onChange={set("approvalStatus")}>
              {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
            </select>
          </label>
          <label className={labelClass}>PAYMENT METHOD
            <select className={inputClass} value={values.paymentMethod} onChange={set("paymentMethod")}>
              {METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </label>
          <label className={labelClass}>PROJECT
            <input className={inputClass} placeholder="e.g. Atlas Redesign" value={values.project} onChange={set("project")} />
          </label>
          <label className={labelClass}>CLIENT
            <input className={inputClass} placeholder="e.g. Northwind Retail" value={values.client} onChange={set("client")} />
          </label>
          <label className={`${labelClass} md:col-span-2`}>DESCRIPTION
            <textarea className={inputClass} placeholder="What was this expense for?" value={values.description} onChange={set("description")} />
          </label>
          <label className={`${labelClass} md:col-span-2`}>EXPENSE NOTES
            <textarea className={inputClass} placeholder="Optional internal notes" value={values.notes} onChange={set("notes")} />
          </label>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onCancel} className="rounded-md border border-border px-4 py-2 text-sm">Cancel</button>
          <button onClick={() => onSave(values)} disabled={isPending} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60">
            {isPending ? "Saving…" : "Save expense"}
          </button>
        </div>
      </div>
    </div>
  );
}

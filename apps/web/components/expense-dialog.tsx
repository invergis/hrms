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
  employeeId?: string | null;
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
  /** Which kind of expense this dialog opened as. Ignored once editing an
   *  existing record — that derives its kind from whether it has an
   *  employeeId already. */
  defaultCompanyExpense?: boolean;
  onCancel: () => void;
  onSave: (values: ExpenseFormValues) => void;
  isPending?: boolean;
  error?: string;
}

export function ExpenseDialog({ title, initial, defaultCompanyExpense, onCancel, onSave, isPending, error }: Props) {
  const [values, setValues] = useState<ExpenseFormValues>({ ...empty, ...initial });
  const [isCompanyExpense, setIsCompanyExpense] = useState(initial ? !initial.employeeId : !!defaultCompanyExpense);
  const { data: employeesData } = useEmployees({ pageSize: 200 });

  const set = (k: keyof ExpenseFormValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const v = e.target.type === "number" ? Number(e.target.value) : e.target.value;
    setValues((s) => ({ ...s, [k]: v }));
  };

  const inputClass = "mt-1 w-full rounded-[7px] border border-[#DCE5F0] bg-white px-[9px] py-2 text-[#263449]";
  const labelClass = "text-[12px] font-semibold text-[#526176]";

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#F8FAFD]/80 backdrop-blur-[2px] px-4 py-8">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[10px] bg-white p-6 border border-line shadow-[0_12px_40px_rgba(22,35,58,.10)]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="m-0 text-[16px] font-semibold">{title}</h2>
          <button onClick={onCancel} className="cursor-pointer border-0 bg-transparent px-1 text-[21px] text-muted hover:text-ink">×</button>
        </div>
        {error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}

        <label className="mb-4 flex items-center gap-2 text-[12.5px] font-semibold text-[#526176]">
          <input
            type="checkbox"
            checked={isCompanyExpense}
            onChange={(e) => {
              const checked = e.target.checked;
              setIsCompanyExpense(checked);
              if (checked) setValues((s) => ({ ...s, employeeId: "" }));
            }}
          />
          Company expense — not tied to an employee
        </label>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {!isCompanyExpense && (
            <label className={labelClass}>EMPLOYEE
              <select className={inputClass} value={values.employeeId ?? ""} onChange={set("employeeId")}>
                <option value="">Select…</option>
                {employeesData?.items.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </label>
          )}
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
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button onClick={() => onSave(values)} disabled={isPending} className="btn-primary disabled:opacity-60">
            {isPending ? "Saving…" : "Save expense"}
          </button>
        </div>
      </div>
    </div>
  );
}

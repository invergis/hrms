"use client";

import { useState } from "react";
import { useEmployees } from "@/hooks/use-employees";

const DEPARTMENTS = ["Engineering", "Operations", "Finance", "Sales"];
const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "INR"];
const STATUSES = ["PENDING", "PARTIALLY_PAID", "PAID", "OVERDUE", "CANCELLED"];
const METHODS = [
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
  { value: "CHEQUE", label: "Cheque" },
  { value: "CASH", label: "Cash" },
  { value: "CREDIT_CARD", label: "Credit Card" },
  { value: "ONLINE_PAYMENT", label: "Online Payment" },
];

export interface RevenueFormValues {
  employeeId: string;
  revenueCode?: string;
  department: string;
  client: string;
  project?: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate?: string;
  hoursWorked: number;
  billingRate: number;
  currency: string;
  paymentStatus: string;
  receivedDate?: string;
  amountReceived: number;
  paymentMethod: string;
  taxAmount: number;
  discount: number;
  description?: string;
  notes?: string;
}

const empty: RevenueFormValues = {
  employeeId: "", revenueCode: "", department: "", client: "", project: "", invoiceNumber: "",
  invoiceDate: "", dueDate: "", hoursWorked: 0, billingRate: 0, currency: "USD",
  paymentStatus: "PENDING", receivedDate: "", amountReceived: 0, paymentMethod: "BANK_TRANSFER",
  taxAmount: 0, discount: 0, description: "", notes: "",
};

const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n || 0);

interface Props {
  title: string;
  initial?: Partial<RevenueFormValues>;
  onCancel: () => void;
  onSave: (values: RevenueFormValues) => void;
  isPending?: boolean;
  error?: string;
}

export function RevenueDialog({ title, initial, onCancel, onSave, isPending, error }: Props) {
  const [values, setValues] = useState<RevenueFormValues>({ ...empty, ...initial });
  const { data: employeesData } = useEmployees({ pageSize: 200 });

  const set = (k: keyof RevenueFormValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const v = e.target.type === "number" ? Number(e.target.value) : e.target.value;
    setValues((s) => ({ ...s, [k]: v }));
  };

  const revenueAmount = values.hoursWorked * values.billingRate;
  const netRevenue = revenueAmount - values.discount - values.taxAmount;
  const outstanding = Math.max(0, revenueAmount - values.amountReceived);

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
          <label className={labelClass}>REVENUE ID
            <input className={inputClass} placeholder="Auto-generated if left blank" value={values.revenueCode} onChange={set("revenueCode")} />
          </label>
          <label className={labelClass}>DEPARTMENT
            <select className={inputClass} value={values.department} onChange={set("department")}>
              <option value="">Select…</option>
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </label>
          <label className={labelClass}>CLIENT
            <input className={inputClass} placeholder="e.g. Northwind Retail" value={values.client} onChange={set("client")} />
          </label>
          <label className={labelClass}>PROJECT
            <input className={inputClass} placeholder="e.g. Atlas Redesign" value={values.project} onChange={set("project")} />
          </label>
          <label className={labelClass}>INVOICE NUMBER
            <input className={inputClass} placeholder="e.g. INV-3001" value={values.invoiceNumber} onChange={set("invoiceNumber")} />
          </label>
          <label className={labelClass}>INVOICE DATE
            <input type="date" className={inputClass} value={values.invoiceDate} onChange={set("invoiceDate")} />
          </label>
          <label className={labelClass}>INVOICE DUE DATE
            <input type="date" className={inputClass} value={values.dueDate} onChange={set("dueDate")} />
          </label>
          <label className={labelClass}>HOURS WORKED
            <input type="number" step="0.1" min={0} className={inputClass} value={values.hoursWorked} onChange={set("hoursWorked")} />
          </label>
          <label className={labelClass}>BILLING RATE
            <input type="number" step="0.01" min={0} className={inputClass} value={values.billingRate} onChange={set("billingRate")} />
          </label>
          <label className={labelClass}>CURRENCY
            <select className={inputClass} value={values.currency} onChange={set("currency")}>
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className={labelClass}>PAYMENT STATUS
            <select className={inputClass} value={values.paymentStatus} onChange={set("paymentStatus")}>
              {STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ").charAt(0) + s.replace("_", " ").slice(1).toLowerCase()}</option>)}
            </select>
          </label>
          <label className={labelClass}>RECEIVED DATE
            <input type="date" className={inputClass} value={values.receivedDate} onChange={set("receivedDate")} />
          </label>
          <label className={labelClass}>AMOUNT RECEIVED
            <input type="number" step="0.01" min={0} className={inputClass} value={values.amountReceived} onChange={set("amountReceived")} />
          </label>
          <label className={labelClass}>PAYMENT METHOD
            <select className={inputClass} value={values.paymentMethod} onChange={set("paymentMethod")}>
              {METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </label>
          <label className={labelClass}>TAX AMOUNT
            <input type="number" step="0.01" min={0} className={inputClass} value={values.taxAmount} onChange={set("taxAmount")} />
          </label>
          <label className={labelClass}>DISCOUNT
            <input type="number" step="0.01" min={0} className={inputClass} value={values.discount} onChange={set("discount")} />
          </label>
          <label className={`${labelClass} md:col-span-2`}>DESCRIPTION
            <textarea className={inputClass} placeholder="What is this revenue for?" value={values.description} onChange={set("description")} />
          </label>
          <label className={`${labelClass} md:col-span-2`}>NOTES
            <textarea className={inputClass} placeholder="Optional internal notes" value={values.notes} onChange={set("notes")} />
          </label>

          <div className="md:col-span-2 grid grid-cols-3 gap-3 rounded-md bg-slate-50 p-3">
            <div><span className="text-xs text-slate-500">Revenue amount</span><div className="font-semibold">{money(revenueAmount)}</div></div>
            <div><span className="text-xs text-slate-500">Net revenue</span><div className="font-semibold">{money(netRevenue)}</div></div>
            <div><span className="text-xs text-slate-500">Outstanding</span><div className="font-semibold">{money(outstanding)}</div></div>
          </div>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onCancel} className="rounded-md border border-border px-4 py-2 text-sm">Cancel</button>
          <button onClick={() => onSave(values)} disabled={isPending} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60">
            {isPending ? "Saving…" : "Save revenue"}
          </button>
        </div>
      </div>
    </div>
  );
}

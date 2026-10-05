"use client";

import { useState } from "react";
import { useEmployees } from "@/hooks/use-employees";
import { computeRevenueTotals } from "@/lib/revenue-calc";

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

  const { revenueAmount, netRevenue, outstandingAmount: outstanding } = computeRevenueTotals(values);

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

          <div className="md:col-span-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3 rounded-[9px] border border-dashed border-[#c9d5e6] bg-[#f6f8fc] px-3.5 py-3">
            <div><span className="block text-[11px] font-bold uppercase text-muted">Revenue amount</span><div className="mt-1 block text-[16px] font-bold">{money(revenueAmount)}</div></div>
            <div><span className="block text-[11px] font-bold uppercase text-muted">Net revenue</span><div className="mt-1 block text-[16px] font-bold">{money(netRevenue)}</div></div>
            <div><span className="block text-[11px] font-bold uppercase text-muted">Outstanding</span><div className="mt-1 block text-[16px] font-bold">{money(outstanding)}</div></div>
          </div>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button onClick={() => onSave(values)} disabled={isPending} className="btn-primary disabled:opacity-60">
            {isPending ? "Saving…" : "Save revenue"}
          </button>
        </div>
      </div>
    </div>
  );
}

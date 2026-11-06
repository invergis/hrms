"use client";

import { useEffect, useState } from "react";
import { useEmployees } from "@/hooks/use-employees";
import { useRevenueClients } from "@/hooks/use-revenue";
import { useReportTypes, useReportPreview } from "@/hooks/use-reports";
import { EXPENSE_CATEGORIES } from "@invergis/shared";

const DEPARTMENTS = ["Engineering", "Operations", "Finance", "Sales"];
const REVENUE_STATUSES = ["PENDING", "PARTIALLY_PAID", "PAID", "OVERDUE", "CANCELLED"];
const C2C_PAYMENT_STATUSES = ["DRAFT", "SENT", "PAID"];
const GROUP_BY = ["None", "Department", "Employee", "Client", "Project", "Month"];
const SORT_BY = ["Newest", "Oldest", "Alphabetical"];
const STATUSES = ["GENERATED", "DRAFT", "SCHEDULED"];

export interface ReportFormValues {
  name?: string;
  type: string;
  status: string;
  dateFrom?: string;
  dateTo?: string;
  department?: string;
  employeeId?: string;
  client?: string;
  project?: string;
  expenseCategory?: string;
  revenueStatus?: string;
  c2cPaymentStatus?: string;
  groupBy: string;
  sortBy: string;
  includeCharts: boolean;
  includeSummary: boolean;
  includeDetailed: boolean;
}

const empty: ReportFormValues = {
  name: "", type: "", status: "GENERATED", dateFrom: "", dateTo: "", department: "", employeeId: "",
  client: "", project: "", expenseCategory: "", revenueStatus: "", c2cPaymentStatus: "", groupBy: "None", sortBy: "Newest",
  includeCharts: true, includeSummary: true, includeDetailed: true,
};

const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);

interface Props {
  onCancel: () => void;
  onSave: (values: ReportFormValues) => void;
  isPending?: boolean;
  error?: string;
}

export function ReportDialog({ onCancel, onSave, isPending, error }: Props) {
  const [values, setValues] = useState<ReportFormValues>(empty);
  const { data: types } = useReportTypes();
  const { data: employeesData } = useEmployees({ pageSize: 200 });
  const { data: clients } = useRevenueClients();
  const preview = useReportPreview();

  // Live totals preview — re-runs whenever a filter changes, mirroring the
  // original form's revenue/cost/profit calc note.
  useEffect(() => {
    if (!values.type) return;
    const t = setTimeout(() => preview.mutate(values as any), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values.type, values.dateFrom, values.dateTo, values.department, values.employeeId, values.client, values.project, values.expenseCategory, values.revenueStatus, values.c2cPaymentStatus, values.groupBy]);

  const set = (k: keyof ReportFormValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const v = e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value;
    setValues((s) => ({ ...s, [k]: v }));
  };

  const inputClass = "mt-1 w-full rounded-[7px] border border-[#DCE5F0] bg-white px-[9px] py-2 text-[#263449]";
  const labelClass = "text-[12px] font-semibold text-[#526176]";
  const totals = preview.data?.totals;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#F8FAFD]/80 backdrop-blur-[2px] px-4 py-8">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[10px] bg-white p-6 border border-line shadow-[0_12px_40px_rgba(22,35,58,.10)]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="m-0 text-[16px] font-semibold">Generate report</h2>
          <button onClick={onCancel} className="cursor-pointer border-0 bg-transparent px-1 text-[21px] text-muted hover:text-ink">×</button>
        </div>
        {error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className={`${labelClass} md:col-span-2`}>REPORT NAME
            <input className={inputClass} placeholder="Auto-generated if left blank" value={values.name} onChange={set("name")} />
          </label>
          <label className={labelClass}>REPORT TYPE
            <select className={inputClass} value={values.type} onChange={set("type")}>
              <option value="">Select…</option>
              {types?.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
          <label className={labelClass}>REPORT STATUS
            <select className={inputClass} value={values.status} onChange={set("status")}>
              {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
            </select>
          </label>
          <label className={labelClass}>DATE FROM
            <input type="date" className={inputClass} value={values.dateFrom} onChange={set("dateFrom")} />
          </label>
          <label className={labelClass}>DATE TO
            <input type="date" className={inputClass} value={values.dateTo} onChange={set("dateTo")} />
          </label>
          <label className={labelClass}>DEPARTMENT
            <select className={inputClass} value={values.department} onChange={set("department")}>
              <option value="">All departments</option>
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </label>
          <label className={labelClass}>EMPLOYEE
            <select className={inputClass} value={values.employeeId} onChange={set("employeeId")}>
              <option value="">All employees</option>
              {employeesData?.items.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </label>
          <label className={labelClass}>CLIENT
            <select className={inputClass} value={values.client} onChange={set("client")}>
              <option value="">All clients</option>
              {clients?.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className={labelClass}>PROJECT
            <input className={inputClass} placeholder="All projects" value={values.project} onChange={set("project")} />
          </label>
          <label className={labelClass}>EXPENSE CATEGORY
            <select className={inputClass} value={values.expenseCategory} onChange={set("expenseCategory")}>
              <option value="">All categories</option>
              {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className={labelClass}>REVENUE STATUS
            <select className={inputClass} value={values.revenueStatus} onChange={set("revenueStatus")}>
              <option value="">All statuses</option>
              {REVENUE_STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
            </select>
          </label>
          <label className={labelClass}>C2C PAYMENT STATUS
            <select className={inputClass} value={values.c2cPaymentStatus} onChange={set("c2cPaymentStatus")}>
              <option value="">All statuses</option>
              {C2C_PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
            </select>
          </label>
          <label className={labelClass}>GROUP BY
            <select className={inputClass} value={values.groupBy} onChange={set("groupBy")}>
              {GROUP_BY.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </label>
          <label className={labelClass}>SORT BY
            <select className={inputClass} value={values.sortBy} onChange={set("sortBy")}>
              {SORT_BY.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>

          <div className="md:col-span-2 flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={values.includeCharts} onChange={set("includeCharts")} /> Include charts
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={values.includeSummary} onChange={set("includeSummary")} /> Include summary
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={values.includeDetailed} onChange={set("includeDetailed")} /> Include detailed records
            </label>
          </div>

          <div className="md:col-span-2 rounded-[9px] border border-dashed border-[#c9d5e6] bg-[#f6f8fc] p-3.5">
            {preview.isPending ? (
              <div className="text-muted">Calculating…</div>
            ) : totals ? (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div><span className="block text-[11px] font-bold uppercase text-muted">Total revenue</span><div className="mt-1 block text-[16px] font-bold">{money(totals.totalRevenue)}</div></div>
                  <div><span className="block text-[11px] font-bold uppercase text-muted">Total cost</span><div className="mt-1 block text-[16px] font-bold">{money(totals.totalCost)}</div></div>
                  <div><span className="block text-[11px] font-bold uppercase text-muted">Total profit</span><div className={`mt-1 block text-[16px] font-bold ${totals.totalProfit < 0 ? "text-bad" : ""}`}>{money(totals.totalProfit)}</div></div>
                </div>
                <div className="mt-2 text-[12px] text-muted">
                  {totals.employeeCount} employees · {totals.payrollCount} payroll · {totals.expenseCount} expenses · {totals.revenueCount} invoices · {totals.margin.toFixed(1)}% margin
                </div>
                {totals.payrollCount > 0 && (
                  <div className="mt-1 text-[12px] text-muted">
                    Payroll {money(totals.payrollCost)}, incl. {money(totals.employerLiability)} employer liability ({money(totals.employerLiabilityUnpaid)} unpaid) · Other expenses {money(totals.expenseCost)}
                  </div>
                )}
                {totals.c2cPaymentCount > 0 && (
                  <div className="mt-1 text-[12px] text-muted">
                    {totals.c2cPaymentCount} C2C payment{totals.c2cPaymentCount === 1 ? "" : "s"} · {money(totals.c2cPaymentTotal)} total (separate from W2 cost above)
                  </div>
                )}
                {preview.data!.grouped.length > 0 && (
                  <div className="mt-3 border-t border-line pt-2">
                    <div className="mb-1 text-[11px] font-bold uppercase text-muted">Grouped by {values.groupBy}</div>
                    {preview.data!.grouped.slice(0, 6).map((g) => (
                      <div key={g.key} className="flex justify-between py-0.5 text-[12px]">
                        <span>{g.key}</span>
                        <span className={g.profit < 0 ? "text-bad" : "text-good"}>{money(g.profit)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="text-muted">Select a report type to see totals.</div>
            )}
          </div>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button
            onClick={() => onSave(values)}
            disabled={isPending || !values.type}
            className="btn-primary disabled:opacity-60"
          >
            {isPending ? "Generating…" : "Generate report"}
          </button>
        </div>
      </div>
    </div>
  );
}

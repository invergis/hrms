"use client";

import { useState } from "react";
import { useRevenueList, useRevenueSummary, useRevenueClients, useCreateRevenue, useUpdateRevenue, useDeleteRevenue, type RevenueListItem } from "@/hooks/use-revenue";
import { RevenueDialog, type RevenueFormValues } from "@/components/revenue-dialog";

const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
const DEPARTMENTS = ["Engineering", "Operations", "Finance", "Sales"];
const STATUSES = ["PENDING", "PARTIALLY_PAID", "PAID", "OVERDUE", "CANCELLED"];
const PAGE_SIZE = 10;

const statusStyle: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  PARTIALLY_PAID: "bg-blue-100 text-blue-700",
  PAID: "bg-green-100 text-green-700",
  OVERDUE: "bg-red-100 text-red-700",
  CANCELLED: "bg-slate-200 text-slate-600",
};

export default function RevenuePage() {
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [client, setClient] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [dialogMode, setDialogMode] = useState<"add" | "edit" | null>(null);
  const [active, setActive] = useState<RevenueListItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RevenueListItem | null>(null);

  const { data, isLoading } = useRevenueList({ search, department, client, paymentStatus, sort, page, pageSize: PAGE_SIZE });
  const { data: summary } = useRevenueSummary();
  const { data: clients } = useRevenueClients();
  const createRevenue = useCreateRevenue();
  const updateRevenue = useUpdateRevenue(active?.id ?? "");
  const deleteRevenue = useDeleteRevenue();

  const items = data?.items ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  function handleSave(values: RevenueFormValues) {
    if (dialogMode === "edit" && active) {
      updateRevenue.mutate(values, { onSuccess: () => { setDialogMode(null); setActive(null); } });
    } else {
      createRevenue.mutate(values, { onSuccess: () => setDialogMode(null) });
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Revenue</h1>
          <p className="text-sm text-slate-500">{data ? `${data.total} invoices` : "Loading…"}</p>
        </div>
        <button onClick={() => setDialogMode("add")} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">+ Add Revenue</button>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
        <Card label="Total revenue" value={summary ? money(summary.totalRevenue) : "…"} />
        <Card label="Net revenue" value={summary ? money(summary.netRevenue) : "…"} />
        <Card label="Received" value={summary ? money(summary.received) : "…"} />
        <Card label="Outstanding" value={summary ? money(summary.outstanding) : "…"} />
        <Card label="Invoices" value={summary ? String(summary.invoiceCount) : "…"} />
        <Card label="Overdue" value={summary ? money(summary.overdueAmount) : "…"} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search client, invoice, or employee" className="flex-1 min-w-[200px] rounded-md border border-border px-3 py-2 text-sm" />
        <select value={department} onChange={(e) => { setDepartment(e.target.value); setPage(1); }} className="rounded-md border border-border px-3 py-2 text-sm">
          <option value="">All departments</option>
          {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <select value={client} onChange={(e) => { setClient(e.target.value); setPage(1); }} className="rounded-md border border-border px-3 py-2 text-sm">
          <option value="">All clients</option>
          {clients?.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={paymentStatus} onChange={(e) => { setPaymentStatus(e.target.value); setPage(1); }} className="rounded-md border border-border px-3 py-2 text-sm">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-md border border-border px-3 py-2 text-sm">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="amountHigh">Highest amount</option>
          <option value="outstandingHigh">Most outstanding</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-slate-50">
            <tr>
              {["Invoice", "Client", "Employee", "Revenue", "Received", "Outstanding", "Status", "Date", "Actions"].map((h) => (
                <th key={h} className="px-3 py-2 text-left text-xs font-medium text-slate-500">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={9} className="px-3 py-8 text-center text-slate-400">Loading…</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={9} className="px-3 py-8 text-center text-slate-400">No revenue records match your filters.</td></tr>
            ) : (
              items.map((r) => (
                <tr key={r.id} className="border-b border-border last:border-0 hover:bg-slate-50">
                  <td className="px-3 py-2 font-mono text-xs">{r.invoiceNumber}</td>
                  <td className="px-3 py-2">{r.client}</td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-xs font-medium">{r.employee.initials}</span>
                      {r.employee.name}
                    </div>
                  </td>
                  <td className="px-3 py-2">{money(Number(r.revenueAmount))}</td>
                  <td className="px-3 py-2">{money(Number(r.amountReceived))}</td>
                  <td className={`px-3 py-2 ${Number(r.outstandingAmount) > 0 ? "text-amber-700 font-medium" : ""}`}>{money(Number(r.outstandingAmount))}</td>
                  <td className="px-3 py-2"><span className={`rounded-full px-2 py-0.5 text-xs ${statusStyle[r.paymentStatus]}`}>{r.paymentStatus.replace("_", " ")}</span></td>
                  <td className="px-3 py-2">{new Date(r.invoiceDate).toLocaleDateString()}</td>
                  <td className="px-3 py-2">
                    <div className="flex gap-2 text-xs">
                      <button onClick={() => { setActive(r); setDialogMode("edit"); }} className="text-primary hover:underline">Edit</button>
                      <button onClick={() => setDeleteTarget(r)} className="text-red-600 hover:underline">Delete</button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm text-slate-500">
        <span>Showing {items.length} of {data?.total ?? 0} records</span>
        <div className="flex items-center gap-2">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-md border border-border px-3 py-1 disabled:opacity-40">‹ Prev</button>
          <span>{page} / {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="rounded-md border border-border px-3 py-1 disabled:opacity-40">Next ›</button>
        </div>
      </div>

      {dialogMode && (
        <RevenueDialog
          title={dialogMode === "edit" ? "Edit revenue" : "Add revenue"}
          initial={dialogMode === "edit" && active ? {
            ...(active as any),
            hoursWorked: Number(active.hoursWorked),
            billingRate: Number(active.billingRate),
            amountReceived: Number(active.amountReceived),
            taxAmount: Number(active.taxAmount),
            discount: Number(active.discount),
            invoiceDate: active.invoiceDate.slice(0, 10),
            dueDate: active.dueDate ? active.dueDate.slice(0, 10) : "",
            receivedDate: active.receivedDate ? active.receivedDate.slice(0, 10) : "",
          } : undefined}
          onCancel={() => { setDialogMode(null); setActive(null); }}
          onSave={handleSave}
          isPending={createRevenue.isPending || updateRevenue.isPending}
          error={(createRevenue.error as Error)?.message || (updateRevenue.error as Error)?.message}
        />
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-lg">
            <h2 className="mb-2 text-base font-semibold">Delete revenue record</h2>
            <p className="text-sm text-slate-600">Are you sure you want to delete {deleteTarget.revenueCode}? This cannot be undone.</p>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setDeleteTarget(null)} className="rounded-md border border-border px-4 py-2 text-sm">Cancel</button>
              <button onClick={() => deleteRevenue.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) })} disabled={deleteRevenue.isPending} className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
                {deleteRevenue.isPending ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Card({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-white p-3">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-1 text-lg font-semibold">{value}</div>
    </div>
  );
}

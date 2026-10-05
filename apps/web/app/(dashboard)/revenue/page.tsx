"use client";

import { useState } from "react";
import Link from "next/link";
import {
  useRevenueList, useRevenueSummary, useRevenueClients, useCreateRevenue,
  useUpdateRevenue, useDeleteRevenue, type RevenueListItem,
} from "@/hooks/use-revenue";
import { RevenueDialog, type RevenueFormValues } from "@/components/revenue-dialog";
import { buildPayload, REVENUE_PAYLOAD } from "@/lib/build-payload";
import { PageHeader, Metric, Panel, TableFoot, Avatar, StatusPill, EmptyRow, ConfirmDialog, formatEnum } from "@/components/ui";
import { IconArrowLeft, IconDownload, IconPlus, IconSearch, IconRefresh, IconUsers, IconDollar, IconWallet, IconReceipt, IconTrendingUp, IconChart, IconCalendar, IconBriefcase, IconTarget, IconFileText, IconUser } from "@/components/icons";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);

const DEPARTMENTS = ["Engineering", "Operations", "Finance", "Sales"];
const STATUSES = ["PENDING", "PARTIALLY_PAID", "PAID", "OVERDUE", "CANCELLED"];
const PAGE_SIZE = 10;

/** A record belongs to a W2 employee or, when raised by a C2C invoice line, a consultant. */
const personOf = (r: RevenueListItem) =>
  r.consultant
    ? { ...r.consultant, type: "C2C" as const }
    : { ...(r.employee ?? { id: "", name: "—", initials: "?" }), type: "W2" as const };

export default function RevenuePage() {
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [client, setClient] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [personType, setPersonType] = useState<"" | "W2" | "C2C">("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [dialogMode, setDialogMode] = useState<"add" | "edit" | null>(null);
  const [active, setActive] = useState<RevenueListItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RevenueListItem | null>(null);

  const { data, isLoading } = useRevenueList({ search, department, client, paymentStatus, personType, sort, page, pageSize: PAGE_SIZE });
  const { data: summary } = useRevenueSummary();
  const { data: clients } = useRevenueClients();
  const createRevenue = useCreateRevenue();
  const updateRevenue = useUpdateRevenue(active?.id ?? "");
  const deleteRevenue = useDeleteRevenue();

  const items = data?.items ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  // Revenue by client, from the current page — mirrors the original's hbar panel.
  const byClient = Object.entries(
    items.reduce<Record<string, number>>((acc, r) => {
      acc[r.client] = (acc[r.client] ?? 0) + Number(r.revenueAmount);
      return acc;
    }, {}),
  ).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const clientMax = Math.max(...byClient.map(([, v]) => v), 1);
  const barColors = ["bg-blue-chart", "bg-good-chart", "bg-expense", "bg-[#a35fd0]", "bg-bad", "bg-[#26abc2]"];

  function exportCsv() {
    const header = ["Invoice", "Client", "Person", "Type", "Revenue", "Received", "Outstanding", "Status", "Date"];
    const lines = items.map((r) => [r.invoiceNumber, r.client, personOf(r).name, personOf(r).type, r.revenueAmount, r.amountReceived, r.outstandingAmount, r.paymentStatus, new Date(r.invoiceDate).toLocaleDateString()].join(","));
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "revenue.csv"; link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <PageHeader
        title="Revenue & invoicing"
        subtitle="Track client billing, payments, and outstanding balances."
        actions={
          <>
            <Link href="/dashboard" className="btn-secondary"><IconArrowLeft /> Dashboard</Link>
            <button onClick={exportCsv} className="btn-secondary"><IconDownload /> Export CSV</button>
            <button onClick={() => setDialogMode("add")} className="btn-primary"><IconPlus /> Add revenue</button>
          </>
        }
      />

      <section className="metric-row md:grid-cols-4">
        <Metric label="Total revenue" tone="blue" icon={<IconDollar size={20} />} value={summary ? money(summary.totalRevenue) : "…"} note="W2 + C2C, gross billed" />
        <Metric label="W2 revenue" tone="blue" icon={<IconUser size={20} />} value={summary ? money(summary.w2Revenue) : "…"} note={summary ? `${money(summary.w2Received)} received` : ""} />
        <Metric label="C2C revenue" tone="purple" icon={<IconUsers size={20} />} value={summary ? money(summary.c2cRevenue) : "…"} note={summary ? `${money(summary.c2cReceived)} received` : ""} />
        <Metric label="Net revenue" tone="blue" icon={<IconChart size={20} />} value={summary ? money(summary.netRevenue) : "…"} note="After tax & discounts" />
        <Metric label="Received" tone="green" icon={<IconTrendingUp size={20} />} value={summary ? money(summary.received) : "…"} note="Payments collected" good />
        <Metric label="Outstanding" tone="amber" icon={<IconCalendar size={20} />} value={summary ? money(summary.outstanding) : "…"} note="Awaiting payment" />
        <Metric label="Invoices" tone="slate" icon={<IconFileText size={20} />} value={summary ? String(summary.invoiceCount) : "…"} note="All time" />
        <Metric label="Overdue" tone="amber" icon={<IconCalendar size={20} />} value={summary ? money(summary.overdueAmount) : "…"} note={summary ? `${summary.overdueCount} past due` : ""} />
      </section>

      <section className="mb-[19px] grid gap-[18px] lg:grid-cols-2">
        <Panel title="Revenue by client" subtitle="Current page">
          <div className="grid gap-[11px] px-[18px] pb-[18px] pt-0.5">
            {byClient.length === 0 ? (
              <p className="py-4 text-muted">No revenue data yet.</p>
            ) : byClient.map(([name, val], i) => (
              <div key={name} className="grid grid-cols-[minmax(0,110px)_1fr_auto] items-center gap-2.5 text-[12px]">
                <span className="truncate font-semibold text-muted">{name}</span>
                <div className="h-2 overflow-hidden rounded-md bg-[#eef1f6]">
                  <div className={`h-full rounded-md ${barColors[i % barColors.length]}`} style={{ width: `${(val / clientMax) * 100}%` }} />
                </div>
                <b className="font-bold">{money(val)}</b>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Payment status" subtitle="Breakdown of current records">
          <div className="grid grid-cols-2 gap-3 px-[18px] pb-[18px]">
            {["PAID", "PENDING", "PARTIALLY_PAID", "OVERDUE"].map((s) => {
              const rows = items.filter((r) => r.paymentStatus === s);
              const total = rows.reduce((sum, r) => sum + Number(r.revenueAmount), 0);
              return (
                <div key={s} className="rounded-[10px] bg-[#f6f8fc] p-[15px]">
                  <span className="block text-[12px] font-bold uppercase text-muted">{formatEnum(s)}</span>
                  <strong className={`mt-2 block text-[24px] tracking-tight ${s === "OVERDUE" && rows.length ? "text-bad" : ""}`}>{rows.length}</strong>
                  <span className="text-[12px] text-muted">{money(total)}</span>
                </div>
              );
            })}
          </div>
        </Panel>
      </section>

      <section className="filters">
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search client, invoice, or employee" className="input min-w-[220px]" />
        <label className="filter-label">TYPE
          <select value={personType} onChange={(e) => { setPersonType(e.target.value as "" | "W2" | "C2C"); setPage(1); }} className="input ml-1.5 min-w-[120px]">
            <option value="">W2 and C2C</option>
            <option value="W2">W2 only</option>
            <option value="C2C">C2C only</option>
          </select>
        </label>
        <label className="filter-label">DEPARTMENT
          <select value={department} onChange={(e) => { setDepartment(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[135px]">
            <option value="">All departments</option>
            {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        <label className="filter-label">CLIENT
          <select value={client} onChange={(e) => { setClient(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[150px]">
            <option value="">All clients</option>
            {clients?.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="filter-label">STATUS
          <select value={paymentStatus} onChange={(e) => { setPaymentStatus(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[145px]">
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{formatEnum(s)}</option>)}
          </select>
        </label>
        <label className="filter-label">SORT
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="input ml-1.5 min-w-[160px]">
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="amountHigh">Highest amount</option>
            <option value="outstandingHigh">Most outstanding</option>
          </select>
        </label>
        <span className="flex-1" />
        <button onClick={() => { setSearch(""); setDepartment(""); setClient(""); setPaymentStatus(""); setPersonType(""); setSort("newest"); setPage(1); }} className="btn-secondary"><IconRefresh /> Reset filters</button>
      </section>

      <Panel title="Revenue records" subtitle="All client invoices">
        <div className="overflow-auto">
          <table className="data-table min-w-[1050px]">
            <thead>
              <tr>
                <th>Invoice</th><th>Client</th><th>Person</th><th>Project</th>
                <th>Revenue</th><th>Received</th><th>Outstanding</th><th>Status</th><th>Invoice date</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={10} message="Loading…" />
                : items.length === 0 ? <EmptyRow colSpan={10} message="No revenue records match your filters." />
                : items.map((r) => (
                  <tr key={r.id}>
                    <td className="font-mono text-[12px]">
                      {r.vendorInvoiceLine ? (
                        <Link href={`/vendor-invoices/${r.vendorInvoiceLine.invoice.id}`} className="text-link hover:underline">{r.invoiceNumber}</Link>
                      ) : r.invoiceNumber}
                    </td>
                    <td className="font-bold">{r.client}</td>
                    <td>
                      <div className="flex items-center gap-[9px]">
                        <Avatar initials={personOf(r).initials} />
                        <span>{personOf(r).name} <span className="text-[11px] text-muted">{personOf(r).type}</span></span>
                      </div>
                    </td>
                    <td className="text-[12px] text-muted">{r.project ?? "—"}</td>
                    <td className="font-bold">{money(Number(r.revenueAmount))}</td>
                    <td className="text-good">{money(Number(r.amountReceived))}</td>
                    <td className={Number(r.outstandingAmount) > 0 ? "font-bold text-warn" : "text-muted"}>{money(Number(r.outstandingAmount))}</td>
                    <td><StatusPill status={r.paymentStatus} /></td>
                    <td>{new Date(r.invoiceDate).toLocaleDateString()}</td>
                    <td>
                      {r.vendorInvoiceLine ? (
                        // Raised by a vendor invoice, which owns it: changes go through the invoice.
                        <Link href={`/vendor-invoices/${r.vendorInvoiceLine.invoice.id}`} className="icon-btn">View invoice</Link>
                      ) : (
                        <div className="flex gap-1.5">
                          <button onClick={() => { setActive(r); setDialogMode("edit"); }} className="icon-btn">Edit</button>
                          <button onClick={() => setDeleteTarget(r)} className="icon-btn-danger">Delete</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <TableFoot
          showing={items.length} total={data?.total ?? 0} page={page} totalPages={totalPages}
          onPrev={() => setPage((p) => p - 1)} onNext={() => setPage((p) => p + 1)}
        />
      </Panel>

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
          onSave={(v: RevenueFormValues) => {
            if (dialogMode === "edit" && active) updateRevenue.mutate(buildPayload(v, REVENUE_PAYLOAD), { onSuccess: () => { setDialogMode(null); setActive(null); } });
            else createRevenue.mutate(buildPayload(v, REVENUE_PAYLOAD), { onSuccess: () => setDialogMode(null) });
          }}
          isPending={createRevenue.isPending || updateRevenue.isPending}
          error={(createRevenue.error as Error)?.message || (updateRevenue.error as Error)?.message}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete revenue record"
          message={`Are you sure you want to delete ${deleteTarget.revenueCode}?`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => deleteRevenue.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) })}
          isPending={deleteRevenue.isPending}
        />
      )}
    </div>
  );
}

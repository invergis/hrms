"use client";

import { useState } from "react";
import Link from "next/link";
import { EmployeesTabs } from "@/components/employees-tabs";
import { useVendors, useClients } from "@/hooks/use-bench-partners";
import { useC2CConsultants, useDeleteC2CConsultant, useC2CConsultantFacets, type C2CConsultantListItem } from "@/hooks/use-c2c-consultants";
import { useC2CDashboard } from "@/hooks/use-c2c-analytics";
import { PageHeader, Metric, Panel, TableFoot, Avatar, EmptyRow, ConfirmDialog } from "@/components/ui";
import {
  IconUsers, IconUser, IconClipboard, IconChart, IconWallet, IconTrendingUp,
  IconDownload, IconUpload, IconArrowLeft, IconPlus,
} from "@/components/icons";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);

const STATUSES = ["ACTIVE", "INACTIVE", "COMPLETED"];
const PAGE_SIZE = 12;

export default function C2CEmployeesPage() {
  const [search, setSearch] = useState("");
  const [clientId, setClientId] = useState("");
  const [employerVendorId, setEmployerVendorId] = useState("");
  const [project, setProject] = useState("");
  const [status, setStatus] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "startDate" | "profit">("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<C2CConsultantListItem | null>(null);

  const { data: vendors } = useVendors({ pageSize: 200, status: "ACTIVE" });
  const { data: clients } = useClients({ pageSize: 200, status: "ACTIVE" });
  const { data: facets } = useC2CConsultantFacets();
  const { data, isLoading } = useC2CConsultants({
    search, clientId, employerVendorId, project, status, sortBy, sortDir, page, pageSize: PAGE_SIZE,
  });
  const { data: dashboard } = useC2CDashboard({ clientId, employerVendorId, project, status, dateFrom, dateTo });
  const deleteConsultant = useDeleteC2CConsultant();

  const items = data?.items ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  function toggleSort(col: typeof sortBy) {
    if (sortBy === col) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else { setSortBy(col); setSortDir("asc"); }
  }

  function resetFilters() {
    setSearch(""); setClientId(""); setEmployerVendorId(""); setProject(""); setStatus(""); setDateFrom(""); setDateTo(""); setPage(1);
  }

  return (
    <div>
      <EmployeesTabs />
      <PageHeader
        title="C2C Employees"
        subtitle="Consultants employed and paid by another company — we bill the client for their hours and pay their employer."
        extra={data ? <div className="subtitle mt-[3px] font-semibold">{data.total} consultants</div> : undefined}
        actions={
          <>
            <Link href="/dashboard" className="btn-secondary"><IconArrowLeft /> Dashboard</Link>
            <Link href="/employees/c2c/timesheets" className="btn-secondary">Timesheets</Link>
            <Link href="/employees/c2c/invoices" className="btn-secondary">Invoices</Link>
            <Link href="/employees/c2c/payments" className="btn-secondary">Payments</Link>
            <Link href="/employees/c2c/new" className="btn-primary"><IconPlus /> Add consultant</Link>
          </>
        }
      />

      <section className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Metric
          label="Total C2C consultants" tone="blue" icon={<IconUsers size={20} />}
          value={dashboard?.totalConsultants ?? "…"}
        />
        <Metric
          label="Active C2C" tone="green" icon={<IconUser size={20} />}
          value={dashboard?.activeConsultants ?? "…"} note="Currently engaged" good
        />
        <Metric
          label="Client revenue" tone="blue" icon={<IconChart size={20} />}
          value={dashboard ? money(dashboard.clientRevenue) : "…"}
        />
        <Metric
          label="Received payment" tone="green" icon={<IconDownload size={20} />}
          value={dashboard ? money(dashboard.receivedPayment) : "…"} note="Collected from clients" good
        />
        <Metric
          label="C2C cost" tone="amber" icon={<IconWallet size={20} />}
          value={dashboard ? money(dashboard.c2cCost) : "…"}
        />
        <Metric
          label="Sent payment" tone="blue" icon={<IconUpload size={20} />}
          value={dashboard ? money(dashboard.sentPayment) : "…"} note="Paid to employer vendors"
        />
        <Metric
          label="Pending payment" tone="red" icon={<IconClipboard size={20} />}
          value={dashboard ? money(dashboard.pendingPayment) : "…"} note="Owed to employer vendors, not yet paid"
        />
        <Metric
          label="Gross profit" tone="purple" icon={<IconTrendingUp size={20} />}
          value={dashboard ? money(dashboard.grossProfit) : "…"} good={dashboard ? dashboard.grossProfit >= 0 : undefined}
        />
      </section>

      <Panel
        title="C2C directory"
        subtitle={data ? `Showing ${items.length} of ${data.total}` : "Loading…"}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <select value={clientId} onChange={(e) => { setClientId(e.target.value); setPage(1); }} className="input min-w-[150px]">
              <option value="">All clients</option>
              {clients?.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={employerVendorId} onChange={(e) => { setEmployerVendorId(e.target.value); setPage(1); }} className="input min-w-[170px]">
              <option value="">All employers</option>
              {vendors?.items.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
            <select value={project} onChange={(e) => { setProject(e.target.value); setPage(1); }} className="input min-w-[140px]">
              <option value="">All projects</option>
              {facets?.projects.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input min-w-[130px]">
              <option value="">All statuses</option>
              {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
            </select>
            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="input" title="Timesheet period from" />
            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="input" title="Timesheet period to" />
            <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search consultants" className="input" />
            <button onClick={resetFilters} className="btn-secondary">Reset</button>
          </div>
        }
      >
        <div className="overflow-auto">
          <table className="data-table min-w-[1100px]">
            <thead>
              <tr>
                <th className="cursor-pointer" onClick={() => toggleSort("name")}>Consultant {sortBy === "name" ? (sortDir === "asc" ? "↑" : "↓") : ""}</th>
                <th>Employer / W2 company</th>
                <th>Client</th>
                <th>Project</th>
                <th>Billing rate</th>
                <th>Pay rate</th>
                <th>Revenue</th>
                <th>Cost</th>
                <th className="cursor-pointer" onClick={() => toggleSort("profit")}>Profit {sortBy === "profit" ? (sortDir === "asc" ? "↑" : "↓") : ""}</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={11} message="Loading…" />
                : items.length === 0 ? <EmptyRow colSpan={11} message="No C2C consultants match your filters." />
                : items.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/employees/c2c/${c.id}`} className="flex items-center gap-[9px] font-bold text-ink hover:text-blue">
                        <Avatar initials={c.initials} />{c.name}
                      </Link>
                    </td>
                    <td>{c.employerVendor.name}</td>
                    <td>{c.client.name}</td>
                    <td className="text-[12px] text-muted">{c.project || "—"}</td>
                    <td>{money(Number(c.billingRate))}/hr</td>
                    <td>{money(Number(c.payRate))}/hr</td>
                    <td>{money(c.revenue)}</td>
                    <td>{money(c.cost)}</td>
                    <td className={`font-bold ${c.profit < 0 ? "text-bad" : ""}`}>{money(c.profit)}</td>
                    <td>
                      <span className={c.status === "ACTIVE" ? "status-positive" : c.status === "COMPLETED" ? "status-neutral" : "status-pending"}>
                        {c.status.charAt(0) + c.status.slice(1).toLowerCase()}
                      </span>
                    </td>
                    <td>
                      <div className="flex gap-1.5">
                        <Link href={`/employees/c2c/${c.id}/edit`} className="icon-btn">Edit</Link>
                        <button onClick={() => setDeleteTarget(c)} className="icon-btn-danger">🗑 Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <TableFoot
          showing={items.length} total={data?.total ?? 0} page={page} totalPages={totalPages}
          label="consultants" onPrev={() => setPage((p) => p - 1)} onNext={() => setPage((p) => p + 1)}
        />
      </Panel>

      {deleteTarget && (
        <ConfirmDialog
          title="Delete C2C consultant"
          message={
            (deleteConsultant.error as any)?.message
              ?? `Delete ${deleteTarget.name}? This is only possible if they have no timesheet, invoice, or payment history.`
          }
          onCancel={() => { setDeleteTarget(null); deleteConsultant.reset(); }}
          onConfirm={() => deleteConsultant.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) })}
          isPending={deleteConsultant.isPending}
        />
      )}
    </div>
  );
}

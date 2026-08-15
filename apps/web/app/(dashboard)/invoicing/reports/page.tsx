"use client";

import { useState } from "react";
import { useEmployees } from "@/hooks/use-employees";
import { useVendors } from "@/hooks/use-bench-partners";
import { useWorkHourEntries } from "@/hooks/use-invoicing";
import { PageHeader, Panel, TableFoot, EmptyRow, formatEnum } from "@/components/ui";
import { InvoicingTabs } from "@/components/invoicing-tabs";
import { IconDownload, IconRefresh } from "@/components/icons";

const date = (v?: string | null) => (v ? new Date(v).toLocaleDateString() : "—");
const PAGE_SIZE = 25;

export default function InvoicingReportsPage() {
  const [employeeId, setEmployeeId] = useState("");
  const [vendorId, setVendorId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  const { data: employees } = useEmployees({ pageSize: 300 });
  const { data: vendors } = useVendors({ pageSize: 200 });
  const { data, isLoading } = useWorkHourEntries({ employeeId, vendorId, dateFrom, dateTo, page, pageSize: PAGE_SIZE });
  const items = data?.items ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  const totalHours = items.reduce((s, e) => s + Number(e.hours), 0);

  function resetFilters() {
    setEmployeeId(""); setVendorId(""); setDateFrom(""); setDateTo(""); setPage(1);
  }

  function exportCsv() {
    const header = ["Employee", "Vendor", "Date", "Hours", "Source", "Billed"];
    const lines = items.map((e) =>
      [e.employee.name, e.vendor.name, date(e.workDate), e.hours, formatEnum(e.source), e.invoiceLineItemId ? "Yes" : "No"].join(","));
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "work-hours-report.csv"; link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <PageHeader
        title="Reports"
        subtitle="Filter logged hours by employee, vendor, or date range."
        actions={<button onClick={exportCsv} className="btn-secondary"><IconDownload /> Export CSV</button>}
      />

      <InvoicingTabs />

      <section className="filters">
        <label className="filter-label">EMPLOYEE
          <select value={employeeId} onChange={(e) => { setEmployeeId(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[160px]">
            <option value="">All employees</option>
            {employees?.items.map((emp: any) => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
          </select>
        </label>
        <label className="filter-label">VENDOR
          <select value={vendorId} onChange={(e) => { setVendorId(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[150px]">
            <option value="">All vendors</option>
            {vendors?.items.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </label>
        <label className="filter-label">FROM
          <input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} className="input ml-1.5" />
        </label>
        <label className="filter-label">TO
          <input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} className="input ml-1.5" />
        </label>
        <span className="flex-1" />
        <button onClick={resetFilters} className="btn-secondary"><IconRefresh /> Reset filters</button>
      </section>

      <Panel title="Logged hours" subtitle={data ? `${data.total} total · ${totalHours.toFixed(1)} hours on this page` : "Loading…"}>
        <div className="overflow-auto">
          <table className="data-table min-w-[800px]">
            <thead>
              <tr><th>Employee</th><th>Vendor</th><th>Date</th><th>Hours</th><th>Source</th><th>Billed</th></tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={6} message="Loading…" />
                : items.length === 0 ? <EmptyRow colSpan={6} message="No entries match your filters." />
                : items.map((e) => (
                  <tr key={e.id}>
                    <td className="font-bold">{e.employee.name}</td>
                    <td className="text-[12px]">{e.vendor.name}</td>
                    <td className="text-[12px]">{date(e.workDate)}</td>
                    <td>{Number(e.hours).toFixed(1)}</td>
                    <td className="text-[12px]">{formatEnum(e.source)}</td>
                    <td>{e.invoiceLineItemId ? <span className="status-positive">Billed</span> : <span className="status-neutral">Unbilled</span>}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <TableFoot showing={items.length} total={data?.total ?? 0} page={page} totalPages={totalPages}
          label="entries" onPrev={() => setPage((p) => p - 1)} onNext={() => setPage((p) => p + 1)} />
      </Panel>
    </div>
  );
}

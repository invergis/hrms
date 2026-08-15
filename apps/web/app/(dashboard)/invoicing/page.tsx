"use client";

import Link from "next/link";
import { useEmployeesDashboard } from "@/hooks/use-invoicing";
import { PageHeader, Panel, Metric, StatusPill, Avatar, EmptyRow } from "@/components/ui";
import { InvoicingTabs } from "@/components/invoicing-tabs";
import { IconUsers, IconClipboard, IconTarget, IconFileText } from "@/components/icons";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);

export default function InvoicingEmployeesDashboard() {
  const { data, isLoading } = useEmployeesDashboard();
  const rows = data ?? [];

  const totalHoursThisMonth = rows.reduce((s, r) => s + r.hoursThisMonth, 0);
  const withoutRecentInvoice = rows.filter((r) => !r.lastInvoice || r.lastInvoice.status === "DRAFT").length;
  const activeAssignees = rows.filter((r) => r.currentVendors.length > 0).length;

  return (
    <div>
      <PageHeader
        title="Invoicing"
        subtitle="Who worked how many hours, for which vendor, and were they invoiced."
        actions={
          <>
            <Link href="/invoicing/vendors" className="btn-secondary">Vendors</Link>
            <Link href="/invoicing/invoices" className="btn-primary">Invoices →</Link>
          </>
        }
      />

      <InvoicingTabs />

      <section className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
        <Metric label="Employees tracked" tone="blue" icon={<IconUsers size={20} />} value={rows.length} note="With a vendor assignment" />
        <Metric label="Currently assigned" tone="blue" icon={<IconTarget size={20} />} value={activeAssignees} note="Active vendor placement" />
        <Metric label="Hours this month" tone="purple" icon={<IconClipboard size={20} />} value={totalHoursThisMonth.toFixed(1)} note="Across all employees" />
        <Metric label="Needs invoicing" tone="amber" icon={<IconFileText size={20} />} value={withoutRecentInvoice} note="No sent invoice yet" />
      </section>

      <Panel title="Employees" subtitle={data ? `${rows.length} total` : "Loading…"}>
        <div className="overflow-auto">
          <table className="data-table min-w-[900px]">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Current vendor(s)</th>
                <th>Hours this month</th>
                <th>Hourly rate</th>
                <th>Last invoice</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={6} message="Loading…" />
                : rows.length === 0 ? (
                  <EmptyRow colSpan={6} message="No employees have a vendor assignment yet. Add one from a Vendor's page." />
                ) : rows.map((r) => (
                  <tr key={r.employee.id}>
                    <td>
                      <Link href={`/invoicing/employees/${r.employee.id}`} className="flex items-center gap-[9px] font-bold text-ink hover:text-blue">
                        <Avatar initials={r.employee.initials} />
                        <span>
                          {r.employee.name}
                          <span className="block text-[11px] font-normal text-muted">{r.employee.employeeCode}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="text-[12px]">
                      {r.currentVendors.length === 0 ? "—" : r.currentVendors.map((v) => v.name).join(", ")}
                    </td>
                    <td className="font-bold">{r.hoursThisMonth.toFixed(1)}</td>
                    <td className="text-[12px]">{r.employee.hourlyRate ? `${money(Number(r.employee.hourlyRate))}/hr` : "—"}</td>
                    <td className="text-[12px]">
                      {r.lastInvoice ? (
                        <div>
                          <div>{r.lastInvoice.invoiceNumber} · {r.lastInvoice.billingPeriodLabel}</div>
                          <StatusPill status={r.lastInvoice.status} />
                        </div>
                      ) : "—"}
                    </td>
                    <td>
                      <Link href={`/invoicing/employees/${r.employee.id}`} className="icon-btn">View history</Link>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

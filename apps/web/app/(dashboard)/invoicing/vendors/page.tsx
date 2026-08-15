"use client";

import Link from "next/link";
import { useVendorsDashboard } from "@/hooks/use-invoicing";
import { PageHeader, Panel, StatusPill, EmptyRow } from "@/components/ui";
import { InvoicingTabs } from "@/components/invoicing-tabs";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);

export default function InvoicingVendorsPage() {
  const { data, isLoading } = useVendorsDashboard();
  const rows = data ?? [];

  return (
    <div>
      <PageHeader
        title="Vendors"
        subtitle="Monthly invoice status per vendor, at a glance."
        actions={<Link href="/invoicing/invoices" className="btn-primary">＋ Generate invoice</Link>}
      />

      <InvoicingTabs />

      <Panel title="Vendors" subtitle={data ? `${rows.length} total` : "Loading…"}>
        <div className="overflow-auto">
          <table className="data-table min-w-[820px]">
            <thead>
              <tr>
                <th>Vendor</th>
                <th>Billing cycle</th>
                <th>Active assignments</th>
                <th>Last invoice</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={6} message="Loading…" />
                : rows.length === 0 ? <EmptyRow colSpan={6} message="No vendors yet." />
                : rows.map((v) => (
                  <tr key={v.id}>
                    <td>
                      <Link href={`/invoicing/vendors/${v.id}`} className="font-bold text-ink hover:text-blue">{v.name}</Link>
                      <div className="text-[11px] text-muted">{v.vendorCode}</div>
                    </td>
                    <td className="text-[12px]">{v.billingCycle.charAt(0) + v.billingCycle.slice(1).toLowerCase()}</td>
                    <td>{v.activeAssignments}</td>
                    <td className="text-[12px]">
                      {v.lastInvoice ? `${v.lastInvoice.invoiceNumber} · ${v.lastInvoice.billingPeriodLabel}` : "—"}
                    </td>
                    <td>{v.lastInvoice ? <StatusPill status={v.lastInvoice.status} /> : <span className="status-neutral">No invoices</span>}</td>
                    <td>
                      <Link href={`/invoicing/vendors/${v.id}`} className="icon-btn">View</Link>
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

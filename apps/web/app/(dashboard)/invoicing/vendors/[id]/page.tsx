"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import {
  useVendorsDashboard, useInvoiceHistoryByVendor, useVendorAssignments,
  useCreateVendorAssignment, useCreateWorkHourEntry,
} from "@/hooks/use-invoicing";
import { useEmployees } from "@/hooks/use-employees";
import { PageHeader, Panel, StatusPill, Avatar } from "@/components/ui";
import { AssignEmployeeDialog, LogHoursDialog, ImportTimesheetButton } from "@/components/invoicing-dialogs";
import { IconArrowLeft, IconChevronDown } from "@/components/icons";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);
const date = (v?: string | null) => (v ? new Date(v).toLocaleDateString() : "—");

export default function VendorInvoicingDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: vendors } = useVendorsDashboard();
  const vendor = vendors?.find((v) => v.id === id);
  const { data: invoices, isLoading } = useInvoiceHistoryByVendor(id);
  const { data: activeStaff } = useVendorAssignments({ vendorId: id, activeOnly: true });
  const { data: allEmployees } = useEmployees({ pageSize: 300 });
  const [expanded, setExpanded] = useState<string | null>(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [logHoursOpen, setLogHoursOpen] = useState(false);

  const createAssignment = useCreateVendorAssignment();
  const createHours = useCreateWorkHourEntry();
  const employeeOptions = (allEmployees?.items ?? []).map((e: any) => ({ id: e.id, name: e.name }));

  return (
    <div>
      <PageHeader
        title={vendor ? vendor.name : "Vendor"}
        subtitle={vendor ? `${vendor.vendorCode} · Invoice history` : "Loading…"}
        actions={<Link href="/invoicing/vendors" className="btn-secondary"><IconArrowLeft /> Vendors</Link>}
      />

      <Panel
        title="Currently assigned"
        subtitle={activeStaff ? `${activeStaff.length} employee(s)` : "Loading…"}
        className="mb-5"
        action={
          <div className="flex items-center gap-2">
            <ImportTimesheetButton />
            <button onClick={() => setLogHoursOpen(true)} className="btn-secondary">＋ Log hours</button>
            <button onClick={() => setAssignOpen(true)} className="btn-primary">＋ Assign employee</button>
          </div>
        }
      >
        <div className="grid gap-2 px-[18px] pb-[18px] sm:grid-cols-2 lg:grid-cols-3">
          {!activeStaff || activeStaff.length === 0 ? (
            <p className="py-4 text-muted">No employees currently assigned to this vendor.</p>
          ) : activeStaff.map((a) => (
            <Link key={a.id} href={`/invoicing/employees/${a.employee.id}`} className="flex items-center gap-2.5 rounded-[10px] border border-line bg-[#f6f8fc] px-[13px] py-2.5 no-underline hover:border-blue-bright">
              <Avatar initials={a.employee.initials} />
              <div className="min-w-0">
                <div className="truncate font-bold text-ink">{a.employee.name}</div>
                <div className="text-[11px] text-muted">Since {date(a.startDate)}</div>
              </div>
            </Link>
          ))}
        </div>
      </Panel>

      <Panel title="Invoices" subtitle={invoices ? `${invoices.length} total` : "Loading…"}>
        <div className="grid gap-0 px-[18px] pb-[18px] pt-2">
          {isLoading ? (
            <p className="py-8 text-center text-muted">Loading…</p>
          ) : !invoices || invoices.length === 0 ? (
            <p className="py-8 text-center text-muted">No invoices sent to this vendor yet.</p>
          ) : invoices.map((inv) => (
            <div key={inv.id} className="border-b border-line last:border-0">
              <button
                onClick={() => setExpanded(expanded === inv.id ? null : inv.id)}
                className="flex w-full items-center gap-3 py-3 text-left"
              >
                <IconChevronDown size={15} className={`shrink-0 text-muted transition-transform ${expanded === inv.id ? "rotate-180" : ""}`} />
                <Link href={`/invoicing/invoices/${inv.id}`} onClick={(e) => e.stopPropagation()} className="font-mono text-[12px] font-bold text-blue hover:underline">
                  {inv.invoiceNumber}
                </Link>
                <span className="text-[12px] text-muted">{inv.billingPeriodLabel}</span>
                <span className="flex-1" />
                <span className="font-bold">{money(Number(inv.totalAmount))}</span>
                <StatusPill status={inv.status} />
              </button>
              {expanded === inv.id && (
                <div className="mb-3 overflow-auto rounded-[10px] border border-line">
                  <table className="data-table">
                    <thead><tr><th>Employee</th><th>Hours</th><th>Rate</th><th>Subtotal</th></tr></thead>
                    <tbody>
                      {inv.lineItems.map((li) => (
                        <tr key={li.id}>
                          <td className="font-semibold">{li.employee.name}</td>
                          <td>{Number(li.hoursWorked).toFixed(1)}</td>
                          <td className="text-[12px]">{money(Number(li.rate))}/hr</td>
                          <td className="font-bold">{money(Number(li.subtotal))}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      </Panel>

      {assignOpen && vendor && (
        <AssignEmployeeDialog
          vendorName={vendor.name}
          employees={employeeOptions}
          onCancel={() => setAssignOpen(false)}
          onSave={(v) => createAssignment.mutate({ ...v, vendorId: id }, { onSuccess: () => setAssignOpen(false) })}
          isPending={createAssignment.isPending}
          error={(createAssignment.error as Error)?.message}
        />
      )}

      {logHoursOpen && vendor && (
        <LogHoursDialog
          vendorName={vendor.name}
          employees={employeeOptions}
          onCancel={() => setLogHoursOpen(false)}
          onSave={(v) => createHours.mutate({ ...v, vendorId: id }, { onSuccess: () => setLogHoursOpen(false) })}
          isPending={createHours.isPending}
          error={(createHours.error as Error)?.message}
        />
      )}
    </div>
  );
}

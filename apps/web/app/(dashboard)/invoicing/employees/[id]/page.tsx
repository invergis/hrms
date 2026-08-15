"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { useEmployee } from "@/hooks/use-employees";
import { useVendorAssignments, useInvoiceHistoryByEmployee, useWorkHourEntries } from "@/hooks/use-invoicing";
import { PageHeader, Panel, Avatar, StatusPill, EmptyRow } from "@/components/ui";
import { IconArrowLeft } from "@/components/icons";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);
const date = (v?: string | null) => (v ? new Date(v).toLocaleDateString() : "—");

export default function EmployeeInvoicingHistory() {
  const { id } = useParams<{ id: string }>();
  const { data: employee } = useEmployee(id) as { data: { name: string; employeeCode: string; initials: string; hourlyRate?: number | string | null } | undefined };
  const { data: assignments } = useVendorAssignments({ employeeId: id });
  const { data: invoiceHistory } = useInvoiceHistoryByEmployee(id);
  const { data: hoursPage } = useWorkHourEntries({ employeeId: id, pageSize: 500 });

  // Bucket every logged hour entry by calendar month for the chart — a
  // simple client-side reduction rather than a dedicated aggregate endpoint.
  const monthly = new Map<string, number>();
  for (const e of hoursPage?.items ?? []) {
    const d = new Date(e.workDate);
    const key = d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
    monthly.set(key, (monthly.get(key) ?? 0) + Number(e.hours));
  }
  const chartData = [...monthly.entries()].map(([label, hours]) => ({ label, hours: Number(hours.toFixed(1)) }));

  const totalInvoiced = (invoiceHistory ?? []).reduce((s, r) => s + Number(r.subtotal), 0);

  return (
    <div>
      <PageHeader
        title={employee ? employee.name : "Employee"}
        subtitle={employee ? `${employee.employeeCode} · Vendor invoicing history` : "Loading…"}
        actions={<Link href="/invoicing" className="btn-secondary"><IconArrowLeft /> Employees</Link>}
      />

      {employee && (
        <section className="mb-5 flex items-center gap-3.5 rounded-[14px] border border-line bg-white p-[18px]">
          <Avatar initials={employee.initials} />
          <div className="min-w-0 flex-1">
            <div className="font-bold">{employee.name}</div>
            <div className="text-[12px] text-muted">{employee.employeeCode}</div>
          </div>
          <div className="text-right">
            <div className="text-[11px] font-bold uppercase text-muted">Hourly rate</div>
            <div className="text-[15px] font-bold">{employee.hourlyRate ? `${money(Number(employee.hourlyRate))}/hr` : "—"}</div>
          </div>
          <div className="text-right">
            <div className="text-[11px] font-bold uppercase text-muted">Total invoiced</div>
            <div className="text-[15px] font-bold">{money(totalInvoiced)}</div>
          </div>
        </section>
      )}

      <section className="mb-5 grid gap-[18px] lg:grid-cols-2">
        <Panel title="Hours per month">
          <div className="px-[18px] pb-[18px]">
            {chartData.length === 0 ? (
              <p className="py-12 text-center text-muted">No hours logged yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={chartData} margin={{ top: 10, left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef1f6" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} stroke="#687487" />
                  <YAxis tickLine={false} axisLine={false} fontSize={11} allowDecimals={false} stroke="#687487" />
                  <Tooltip cursor={{ fill: "#f5f7fb" }} contentStyle={{ borderRadius: 8, borderColor: "#e4e8ef", fontSize: 12.5 }} />
                  <Bar dataKey="hours" name="Hours" fill="#0E65A7" radius={[4, 4, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Panel>

        <Panel title="Vendor(s) over time" subtitle="Assignment history">
          <div className="grid gap-2.5 px-[18px] pb-[18px]">
            {!assignments || assignments.length === 0 ? (
              <p className="py-12 text-center text-muted">No vendor assignments yet.</p>
            ) : assignments.map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-[10px] border border-line bg-[#f6f8fc] px-[15px] py-2.5">
                <div>
                  <div className="font-bold">{a.vendor.name}</div>
                  <div className="text-[12px] text-muted">
                    {date(a.startDate)} – {a.endDate ? date(a.endDate) : "Present"}
                  </div>
                </div>
                {!a.endDate && <span className="status-positive">Active</span>}
              </div>
            ))}
          </div>
        </Panel>
      </section>

      <Panel title="Invoice history" subtitle={invoiceHistory ? `${invoiceHistory.length} invoice line item(s)` : "Loading…"}>
        <div className="overflow-auto">
          <table className="data-table min-w-[800px]">
            <thead>
              <tr>
                <th>Invoice</th><th>Vendor</th><th>Period</th><th>Hours</th><th>Rate</th><th>Subtotal</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              {!invoiceHistory ? <EmptyRow colSpan={7} message="Loading…" />
                : invoiceHistory.length === 0 ? <EmptyRow colSpan={7} message="No invoices yet." />
                : invoiceHistory.map((r) => (
                  <tr key={r.invoiceId}>
                    <td>
                      <Link href={`/invoicing/invoices/${r.invoiceId}`} className="font-mono text-[12px] font-bold text-blue hover:underline">
                        {r.invoiceNumber}
                      </Link>
                    </td>
                    <td className="text-[12px]">{r.vendor.name}</td>
                    <td className="text-[12px]">{r.billingPeriodLabel}</td>
                    <td>{Number(r.hoursWorked).toFixed(1)}</td>
                    <td className="text-[12px]">{money(Number(r.rate))}/hr</td>
                    <td className="font-bold">{money(Number(r.subtotal))}</td>
                    <td><StatusPill status={r.status} /></td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

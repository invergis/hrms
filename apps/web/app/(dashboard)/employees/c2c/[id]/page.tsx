"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useC2CConsultant, useDeleteC2CConsultant } from "@/hooks/use-c2c-consultants";
import { useC2CTimesheets, useCreateC2CTimesheet } from "@/hooks/use-c2c-timesheets";
import { useC2CInvoiceHistoryByConsultant, toPeriod as toInvoicePeriod } from "@/hooks/use-c2c-invoices";
import { useC2CPaymentHistoryByConsultant, toPeriod as toPaymentPeriod } from "@/hooks/use-c2c-payments";
import { C2CTimesheetDialog } from "@/components/c2c-timesheet-dialogs";
import { EmployeesTabs } from "@/components/employees-tabs";
import { Panel, EmptyRow, StatusPill, ConfirmDialog } from "@/components/ui";
import {
  IconArrowLeft, IconMore, IconPlus, IconUser, IconBriefcase, IconWallet, IconTrendingUp, IconChart, IconDollar, IconCalendar,
} from "@/components/icons";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);
const date = (v?: string | null) =>
  v ? new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";

const TABS = ["Overview", "Timesheets", "Invoices", "Payments"] as const;
type Tab = (typeof TABS)[number];

export default function C2CConsultantProfilePage() {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState<Tab>("Overview");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);

  const { data: c, isLoading } = useC2CConsultant(id);
  const deleteConsultant = useDeleteC2CConsultant();

  if (isLoading || !c) return <div className="py-12 text-center text-muted">Loading…</div>;

  return (
    <div>
      <EmployeesTabs />

      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-[14px]">
          <Link href="/employees/c2c" className="flex items-center gap-1.5 font-semibold text-ink no-underline hover:text-blue">
            <IconArrowLeft /> C2C Employees
          </Link>
          <span className="text-muted">/</span>
          <span className="text-muted">Consultant details</span>
        </div>

        <div className="relative flex flex-wrap gap-2.5">
          <button onClick={() => setActionsOpen((o) => !o)} className="btn-secondary">
            More actions <IconMore />
          </button>
          {actionsOpen && (
            <div className="absolute right-[150px] top-[46px] z-20 w-[190px] overflow-hidden rounded-[10px] border border-line bg-white py-1 shadow-[0_8px_28px_rgba(16,36,61,.14)]">
              <button
                onClick={() => { setActionsOpen(false); setDeleteOpen(true); }}
                className="block w-full cursor-pointer border-0 bg-transparent px-4 py-2.5 text-left text-[13px] text-bad hover:bg-bad-bg"
              >
                Delete consultant
              </button>
            </div>
          )}
          <Link href={`/employees/c2c/${id}/edit`} className="btn-primary">✎ Edit consultant</Link>
        </div>
      </header>

      <div className="panel mb-5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="flex items-center gap-5">
            <span className="grid h-[92px] w-[92px] shrink-0 place-items-center rounded-full bg-blue-soft text-[28px] font-bold text-blue">
              {c.initials}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="m-0 text-[26px] font-bold tracking-[-.7px]">{c.name}</h1>
                <span className={c.status === "ACTIVE" ? "status-positive" : c.status === "COMPLETED" ? "status-neutral" : "status-pending"}>
                  {c.status.charAt(0) + c.status.slice(1).toLowerCase()}
                </span>
                <span className="status-neutral">C2C</span>
              </div>
              <p className="mt-1 text-[14px] text-muted">
                {c.project || "—"} <span className="mx-1">•</span> {c.consultantCode}
              </p>
              <div className="mt-3 flex flex-wrap gap-4 text-[13px] text-muted">
                <span className="inline-flex items-center gap-1.5"><IconBriefcase size={15} /> {c.employerVendor.name}</span>
                <span className="inline-flex items-center gap-1.5"><IconUser size={15} /> {c.client.name}</span>
                <span className="inline-flex items-center gap-1.5"><IconCalendar size={15} /> Started {date(c.startDate)}</span>
              </div>
            </div>
          </div>

          <div className="grid gap-2.5 text-[13.5px]">
            {c.email && <span className="text-[#334966]">{c.email}</span>}
            {c.phone && <span className="text-[#334966]">{c.phone}</span>}
          </div>
        </div>
      </div>

      <section className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Revenue (client invoices)" value={money(c.revenue)} icon={<IconChart size={20} />} tone="green" />
        <StatCard label="Cost (vendor payments)" value={money(c.cost)} icon={<IconWallet size={20} />} tone="amber" />
        <StatCard label="Profit" value={money(c.profit)} icon={<IconTrendingUp size={20} />} tone="purple" />
        <StatCard label="Total billable hours" value={c.totalHours.toFixed(2)} icon={<IconDollar size={20} />} tone="blue" />
      </section>

      <div className="mb-5 flex flex-wrap gap-1 border-b border-line">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`cursor-pointer border-0 border-b-2 bg-transparent px-4 py-3 text-[14px] transition-colors ${
              tab === t ? "border-blue font-semibold text-blue" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "Overview" && <OverviewTab c={c} />}
      {tab === "Timesheets" && <TimesheetsTab consultantId={id} consultant={c} />}
      {tab === "Invoices" && <InvoicesTab consultantId={id} />}
      {tab === "Payments" && <PaymentsTab consultantId={id} />}

      {deleteOpen && (
        <ConfirmDialog
          title="Delete C2C consultant"
          message={
            (deleteConsultant.error as any)?.message
              ?? `Delete ${c.name}? This is only possible if they have no timesheet, invoice, or payment history.`
          }
          onCancel={() => { setDeleteOpen(false); deleteConsultant.reset(); }}
          onConfirm={() => deleteConsultant.mutate(id)}
          isPending={deleteConsultant.isPending}
        />
      )}
    </div>
  );
}

function StatCard({ label, value, icon, tone }: {
  label: string; value: string; icon: React.ReactNode; tone: "blue" | "green" | "purple" | "amber";
}) {
  const tones = {
    blue: "bg-blue-soft text-blue",
    green: "bg-good-bg text-good",
    purple: "bg-[#f3e8ff] text-[#7c3aed]",
    amber: "bg-warn-bg text-warn",
  };
  return (
    <div className="panel p-5">
      <div className="flex items-start gap-3.5">
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-[12px] ${tones[tone]}`}>{icon}</span>
        <div className="min-w-0">
          <div className="text-[13px] font-semibold text-muted">{label}</div>
          <div className="mt-1 text-[24px] font-bold leading-none tracking-[-.6px]">{value}</div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[170px_1fr] gap-3 py-[7px] text-[13.5px]">
      <span className="text-muted">{label}</span>
      <span className="font-medium text-ink">{value || "—"}</span>
    </div>
  );
}

function SectionTitle({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center gap-2.5">
      <span className="grid h-8 w-8 place-items-center rounded-[9px] bg-blue-soft text-blue">{icon}</span>
      <h2 className="m-0 text-[15px] font-semibold">{children}</h2>
    </div>
  );
}

function OverviewTab({ c }: { c: any }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="panel p-5">
        <SectionTitle icon={<IconUser size={17} />}>Contact information</SectionTitle>
        <Row label="Email" value={c.email} />
        <Row label="Phone" value={c.phone} />
        <Row label="Consultant ID" value={c.consultantCode} />
      </div>

      <div className="panel p-5">
        <SectionTitle icon={<IconBriefcase size={17} />}>Engagement</SectionTitle>
        <Row label="Employer / W2 company" value={c.employerVendor.name} />
        <Row label="Client" value={c.client.name} />
        <Row label="Project" value={c.project} />
        <Row label="Start date" value={date(c.startDate)} />
        <Row label="End date" value={date(c.endDate)} />
        <Row label="Payment terms" value={c.paymentTerms} />
      </div>

      <div className="panel p-5 lg:col-span-2">
        <SectionTitle icon={<IconDollar size={17} />}>Rates & financials</SectionTitle>
        <div className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
          <Row label="Billing rate (to client)" value={money(Number(c.billingRate)) + "/hr"} />
          <Row label="Pay rate (to employer)" value={money(Number(c.payRate)) + "/hr"} />
          <Row label="Revenue" value={money(c.revenue)} />
          <Row label="Cost" value={money(c.cost)} />
          <Row label="Profit" value={money(c.profit)} />
          <Row label="Margin" value={`${c.margin.toFixed(1)}%`} />
        </div>
        <p className="mt-2 text-[12px] text-muted">
          Revenue is what we've invoiced the client; cost is what we've paid the employer/W2 company. This consultant is
          not run through payroll.
        </p>
        {c.notes && <p className="mt-3 whitespace-pre-line text-[13px] text-muted">{c.notes}</p>}
      </div>
    </div>
  );
}

function TimesheetsTab({ consultantId, consultant }: { consultantId: string; consultant: any }) {
  const [createOpen, setCreateOpen] = useState(false);
  const { data, isLoading } = useC2CTimesheets({ consultantId, pageSize: 100 });
  const createTimesheet = useCreateC2CTimesheet();
  const items = data?.items ?? [];

  return (
    <div className="grid gap-4">
      <Panel
        title="Timesheets"
        subtitle={`${items.length} timesheet${items.length === 1 ? "" : "s"}`}
        action={<button onClick={() => setCreateOpen(true)} className="btn-secondary"><IconPlus /> Log hours</button>}
      >
        <div className="overflow-x-auto">
          <table className="data-table min-w-[640px]">
            <thead>
              <tr>{["Client", "Billing month", "Total hours", "Status", ""].map((h) => <th key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={5} message="Loading…" />
                : items.length === 0 ? <EmptyRow colSpan={5} message="No timesheets logged yet." />
                : items.map((t) => (
                  <tr key={t.id}>
                    <td>{t.client.name}</td>
                    <td className="text-[12px] text-muted">{t.label}</td>
                    <td className="font-semibold">{Number(t.totalHours).toFixed(2)}</td>
                    <td><StatusPill status={t.status} /></td>
                    <td className="text-right">
                      <Link href={`/employees/c2c/timesheets/${t.id}`} className="icon-btn">View</Link>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {createOpen && (
        <C2CTimesheetDialog
          consultantId={consultantId}
          consultantName={consultant.name}
          isPending={createTimesheet.isPending}
          error={createTimesheet.error as any}
          onCancel={() => setCreateOpen(false)}
          onSave={(v) => createTimesheet.mutate(v, { onSuccess: () => setCreateOpen(false) })}
        />
      )}
    </div>
  );
}

function InvoicesTab({ consultantId }: { consultantId: string }) {
  const { data: history } = useC2CInvoiceHistoryByConsultant(consultantId);
  const rows = history ?? [];
  return (
    <Panel title="Client invoices" subtitle={`${rows.length} invoice line(s)`}>
      <div className="overflow-x-auto">
        <table className="data-table min-w-[680px]">
          <thead>
            <tr>{["Invoice", "Client", "Period", "Hours", "Subtotal", "Status"].map((h) => <th key={h}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.length === 0
              ? <EmptyRow colSpan={6} message="No invoices include this consultant yet." />
              : rows.map((r) => (
                <tr key={r.invoiceId}>
                  <td>
                    <Link href={`/employees/c2c/invoices/${r.invoiceId}`} className="font-mono text-[12px] font-semibold text-blue hover:underline">
                      {r.invoiceNumber}
                    </Link>
                  </td>
                  <td>{r.client.name}</td>
                  <td className="text-[12px] text-muted">{toInvoicePeriod(r.periodStart, r.periodEnd).label}</td>
                  <td>{Number(r.hoursWorked).toFixed(2)}</td>
                  <td className="font-semibold">{money(Number(r.subtotal))}</td>
                  <td><StatusPill status={r.status} /></td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function PaymentsTab({ consultantId }: { consultantId: string }) {
  const { data: history } = useC2CPaymentHistoryByConsultant(consultantId);
  const rows = history ?? [];
  return (
    <Panel title="Vendor payments" subtitle={`${rows.length} payment line(s)`}>
      <div className="overflow-x-auto">
        <table className="data-table min-w-[680px]">
          <thead>
            <tr>{["Payment", "Employer / vendor", "Period", "Hours", "Subtotal", "Status"].map((h) => <th key={h}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.length === 0
              ? <EmptyRow colSpan={6} message="No payments include this consultant yet." />
              : rows.map((r) => (
                <tr key={r.paymentId}>
                  <td>
                    <Link href={`/employees/c2c/payments/${r.paymentId}`} className="font-mono text-[12px] font-semibold text-blue hover:underline">
                      {r.paymentNumber}
                    </Link>
                  </td>
                  <td>{r.vendor.name}</td>
                  <td className="text-[12px] text-muted">{toPaymentPeriod(r.periodStart, r.periodEnd).label}</td>
                  <td>{Number(r.hoursWorked).toFixed(2)}</td>
                  <td className="font-semibold">{money(Number(r.subtotal))}</td>
                  <td><StatusPill status={r.status} /></td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

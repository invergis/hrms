"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useC2CConsultantFacets } from "@/hooks/use-c2c-consultants";
import { useC2CPayments, useUpdateC2CPayment, useDeleteC2CPayment, useGenerateC2CPayment, toPeriod, type C2CPayment, type C2CPaymentStatus } from "@/hooks/use-c2c-payments";
import { EmployeesTabs } from "@/components/employees-tabs";
import { PageHeader, Panel, StatusPill, EmptyRow, ConfirmDialog } from "@/components/ui";
import { IconArrowLeft } from "@/components/icons";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);
const STATUSES: C2CPaymentStatus[] = ["DRAFT", "SENT", "PAID"];
const date = (v?: string | null) => (v ? new Date(v).toLocaleDateString() : "—");

export default function C2CPaymentsPage() {
  return (
    <Suspense fallback={null}>
      <C2CPaymentsView />
    </Suspense>
  );
}

function C2CPaymentsView() {
  const searchParams = useSearchParams();
  const [employerFilter, setEmployerFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [monthFilter, setMonthFilter] = useState(searchParams.get("month") ?? "");
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; paymentNumber: string } | null>(null);

  const { data: facets } = useC2CConsultantFacets();
  const { data, isLoading } = useC2CPayments({
    employerName: employerFilter, status: statusFilter,
    periodStart: monthFilter ? `${monthFilter}-01` : undefined,
    pageSize: 50,
  });
  const deletePayment = useDeleteC2CPayment();
  const items = data?.items ?? [];

  return (
    <div>
      <EmployeesTabs />
      <PageHeader
        title="C2C Vendor Payments"
        subtitle="Pay the employer / W2 company for hours already invoiced to the client."
        actions={
          <>
            <Link href="/employees/c2c" className="btn-secondary"><IconArrowLeft /> C2C Employees</Link>
            <Link href="/employees/c2c/timesheets" className="btn-secondary">Timesheets</Link>
            <Link href="/employees/c2c/invoices" className="btn-secondary">Invoices</Link>
          </>
        }
      />

      <GeneratePaymentPanel />

      <section className="filters mt-5">
        <label className="filter-label">EMPLOYER / W2 COMPANY
          <select value={employerFilter} onChange={(e) => setEmployerFilter(e.target.value)} className="input ml-1.5 min-w-[160px]">
            <option value="">All employers</option>
            {facets?.employerNames.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <label className="filter-label">MONTH
          <input type="month" value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} className="input ml-1.5" />
        </label>
        <label className="filter-label">STATUS
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input ml-1.5 min-w-[140px]">
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
          </select>
        </label>
      </section>

      <Panel title="Payment list" subtitle={data ? `${data.total} total` : "Loading…"}>
        <div className="overflow-x-auto">
          <table className="data-table min-w-[900px]">
            <thead>
              <tr>
                <th>Payment</th><th>Employer / W2 company</th><th>Period</th><th>Amount</th><th>Status</th><th>Sent</th><th>Paid</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={8} message="Loading…" />
                : items.length === 0 ? <EmptyRow colSpan={8} message="No payments match your filters." />
                : items.map((p) => (
                  <PaymentRow key={p.id} payment={p} onDelete={() => setDeleteTarget({ id: p.id, paymentNumber: p.paymentNumber })} />
                ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {deleteTarget && (
        <ConfirmDialog
          title="Delete draft payment"
          message={`Delete ${deleteTarget.paymentNumber}?`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => deletePayment.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) })}
          isPending={deletePayment.isPending}
        />
      )}
    </div>
  );
}

function GeneratePaymentPanel() {
  const { data: facets } = useC2CConsultantFacets();
  const [employerName, setEmployerName] = useState("");
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const generatePayment = useGenerateC2CPayment();

  return (
    <Panel title="Generate vendor payment" subtitle="Pulls every invoiced-but-unpaid timesheet for the employer and month into one draft payment">
      <div className="flex flex-wrap items-end gap-3 px-5 pb-5">
        <label className="filter-label">EMPLOYER / W2 COMPANY
          <select value={employerName} onChange={(e) => setEmployerName(e.target.value)} className="input ml-1.5 min-w-[180px]">
            <option value="">Select…</option>
            {facets?.employerNames.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <label className="filter-label">MONTH
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="input ml-1.5" />
        </label>
        <button
          disabled={!employerName || !month || generatePayment.isPending}
          onClick={() => generatePayment.mutate({ employerName, periodStart: `${month}-01` })}
          className="btn-primary disabled:opacity-60"
        >
          {generatePayment.isPending ? "Generating…" : "Generate payment"}
        </button>
        {generatePayment.isError && (
          <span className="text-[12px] font-semibold text-bad">{(generatePayment.error as any)?.message ?? "Could not generate the payment."}</span>
        )}
        {generatePayment.isSuccess && generatePayment.data && (
          <span className="text-[12px] font-semibold text-good">
            {generatePayment.data.paymentNumber} — {date(generatePayment.data.paymentDate)}.{" "}
            <Link href={`/employees/c2c/payments/${generatePayment.data.id}`} className="underline">View payment</Link>
          </span>
        )}
      </div>
    </Panel>
  );
}

function PaymentRow({ payment, onDelete }: { payment: C2CPayment; onDelete: () => void }) {
  const updatePayment = useUpdateC2CPayment(payment.id);
  const period = toPeriod(payment.periodStart, payment.periodEnd);

  return (
    <tr>
      <td>
        <Link href={`/employees/c2c/payments/${payment.id}`} className="font-mono text-[12px] font-bold text-blue hover:underline">
          {payment.paymentNumber}
        </Link>
      </td>
      <td className="text-[12px]">{payment.employerName}</td>
      <td className="text-[12px]">{period.label}</td>
      <td className="font-bold">{money(Number(payment.totalAmount))}</td>
      <td><StatusPill status={payment.status} /></td>
      <td className="text-[12px]">{date(payment.sentDate)}</td>
      <td className="text-[12px]">{date(payment.paidDate)}</td>
      <td>
        <div className="flex flex-wrap gap-1.5">
          <Link href={`/employees/c2c/payments/${payment.id}`} className="icon-btn">View</Link>
          {payment.status === "DRAFT" && (
            <button onClick={() => updatePayment.mutate({ status: "SENT" })} className="icon-btn text-good">Mark sent</button>
          )}
          {payment.status === "SENT" && (
            <button onClick={() => updatePayment.mutate({ status: "PAID" })} className="icon-btn text-good">Mark paid</button>
          )}
          {payment.status === "DRAFT" && (
            <button onClick={onDelete} className="icon-btn-danger">Delete</button>
          )}
        </div>
      </td>
    </tr>
  );
}

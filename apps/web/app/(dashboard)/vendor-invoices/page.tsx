"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader, Panel, EmptyRow, StatusPill } from "@/components/ui";
import { IconDownload, IconRefresh, IconSearch } from "@/components/icons";
import {
  useVendorInvoices, useVendorInvoicesMonthly, useVendorSummary, type InvoiceFilters, type VendorInvoiceRow, type VendorInvoiceStatus,
} from "@/hooks/use-vendor-invoices";
import { MonthlyTable, PeopleTable, monthLabel } from "@/components/vendor-invoices-monthly";
import { useCan } from "@/hooks/use-permissions";
import { Figure, PaymentDialog, date, money, money2, vendorHref } from "@/components/vendor-invoice-ui";

const STATUSES: { value: VendorInvoiceStatus; label: string }[] = [
  { value: "DRAFT", label: "Draft" },
  { value: "SENT", label: "Sent" },
  { value: "PARTIALLY_PAID", label: "Partially paid" },
  { value: "PAID", label: "Paid" },
  { value: "OVERDUE", label: "Overdue" },
];

const EMPTY: InvoiceFilters = { status: "", search: "", month: "" };

type View = "month" | "monthly" | "people" | "vendors" | "invoices";
const VIEWS: { value: View; label: string }[] = [
  { value: "month", label: "Month" },
  { value: "monthly", label: "Monthly" },
  { value: "people", label: "By person" },
  { value: "vendors", label: "By vendor" },
  { value: "invoices", label: "All invoices" },
];

const thisYear = new Date().getFullYear();
const currentMonth = () => new Date().toISOString().slice(0, 7);
/** "2026-10" moved by `delta` months. */
const shiftMonth = (month: string, delta: number) => {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + delta, 1)).toISOString().slice(0, 7);
};
const YEARS = [thisYear + 1, thisYear, thisYear - 1, thisYear - 2].map(String);

export default function VendorInvoicesPage() {
  const { can } = useCan();
  const canInvoice = can("INVOICES", "edit");
  // Opens on the current month; the other lists are a click away.
  const [view, setView] = useState<View>("month");
  const [month, setMonth] = useState(currentMonth);
  const [filters, setFilters] = useState<InvoiceFilters>(EMPTY);
  const [year, setYear] = useState(String(thisYear));
  const [personKey, setPersonKey] = useState(""); // "" = whole company
  const [peopleMonth, setPeopleMonth] = useState(""); // "" = whole year

  // The dashboard links here with ?status=OVERDUE. Read once on mount so the
  // page stays statically renderable.
  useEffect(() => {
    const status = new URLSearchParams(window.location.search).get("status");
    if (status && STATUSES.some((s) => s.value === status)) {
      setView("invoices");
      setFilters((f) => ({ ...f, status: status as VendorInvoiceStatus }));
    }
  }, []);

  const { data: summary, isLoading: summaryLoading } = useVendorSummary();
  const { data: invoices, isLoading: invoicesLoading } = useVendorInvoices(filters);
  const { data: monthly, isLoading: monthlyLoading } = useVendorInvoicesMonthly(view === "month" ? month.slice(0, 4) : year);
  const { data: monthInvoices, isLoading: monthInvoicesLoading } = useVendorInvoices({ period: month });
  const monthFigures = monthly?.months.find((m) => m.month === month);
  const pickPerson = (key: string) => { setPersonKey(key); setView("monthly"); };
  const t = summary?.totals;

  const setFilter = (k: keyof InvoiceFilters) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFilters((f) => ({ ...f, [k]: e.target.value }));

  function exportCsv() {
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const figureCols = ["Invoices raised", "Sent", "Paid", "Payments recorded", "Invoiced", "Received", "Outstanding"];
    const figureVals = (f: { raised: number; sent: number; paid: number; paymentsRecorded: number; invoiced: number; received: number; outstanding: number }) =>
      [f.raised, f.sent, f.paid, f.paymentsRecorded, f.invoiced, f.received, f.outstanding];
    const person = monthly?.people.find((p) => `${p.type}:${p.id}` === personKey);
    const invoiceRows = (list?: VendorInvoiceRow[]) => [
      ["Invoice", "Vendor", "Period", "Issued", "Due", "Total", "Received", "Outstanding", "Status"],
      ...(list ?? []).map((i) => [i.invoiceNumber, i.vendorName, i.periodLabel, i.issueDate, i.dueDate, i.totalAmount, i.amountReceived, i.outstandingAmount, i.status]),
    ];
    const rows = view === "month"
      ? invoiceRows(monthInvoices)
      : view === "monthly"
      ? [
          ["Month worked", ...figureCols],
          ...((person ?? monthly)?.months ?? []).map((m) => [monthLabel(m.month), ...figureVals(m)]),
        ]
      : view === "people"
      ? [
          ["Person", "Type", "Code", ...figureCols],
          ...(monthly?.people ?? []).map((p) => {
            const f = peopleMonth ? p.months.find((m) => m.month === peopleMonth)! : p.totals;
            return [p.name, p.type, p.code, ...figureVals(f)];
          }).filter((r) => Number(r[3]) > 0),
        ]
      : view === "vendors"
      ? [
          ["Vendor", "Invoices", "Sent", "Drafts", "Draft amount", "Billed", "Received", "Outstanding", "Overdue", "Last issued"],
          ...(summary?.vendors ?? []).map((v) => [v.vendorName, v.invoices, v.invoicesSent, v.drafts, v.draftAmount, v.billed, v.received, v.outstanding, v.overdueAmount, v.lastIssued]),
        ]
      : invoiceRows(invoices);
    const blob = new Blob([rows.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const suffix = view === "month" ? `-${month}` : view === "monthly" ? `-${year}${person ? `-${person.code || person.name}` : ""}`
      : view === "people" ? `-${peopleMonth || year}` : "";
    a.href = url; a.download = `vendor-invoices-${view}${suffix}.csv`; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <PageHeader
        title="Vendor invoices"
        subtitle="Invoices raised from approved timesheets, and who still owes us money."
        actions={
          <>
            <button onClick={exportCsv} className="btn-secondary"><IconDownload /> Export CSV</button>
            {canInvoice && (
              <Link href="/timesheets?view=list&status=APPROVED&billing=unbilled" className="btn-primary">
                Invoice approved timesheets
              </Link>
            )}
          </>
        }
      />

      {view === "month" ? (
        <section className="metric-row md:grid-cols-3 xl:grid-cols-5">
          <Figure
            label="Invoices raised" value={monthFigures ? String(monthFigures.raised) : "…"}
            note={monthFigures ? `${monthFigures.sent} sent · ${monthFigures.raised - monthFigures.sent} draft` : ""}
          />
          <Figure label="Invoiced" value={monthFigures ? money(monthFigures.invoiced) : "…"} note={`For work in ${monthLabel(month)}`} />
          <Figure
            label="Received" value={monthFigures ? money(monthFigures.received) : "…"}
            note={monthFigures ? `${monthFigures.paymentsRecorded} payment${monthFigures.paymentsRecorded === 1 ? "" : "s"} recorded` : ""}
          />
          <Figure
            label="Outstanding" value={monthFigures ? money(monthFigures.outstanding) : "…"}
            tone={monthFigures && monthFigures.outstanding > 0 ? "warn" : undefined} note="Sent, not yet paid"
          />
          <Figure
            label="Paid in full" value={monthFigures ? String(monthFigures.paid) : "…"}
            tone={monthFigures && monthFigures.overdue > 0 ? "bad" : undefined}
            note={monthFigures ? (monthFigures.overdue ? `${monthFigures.overdue} overdue` : "None overdue") : ""}
          />
        </section>
      ) : (
        <section className="metric-row md:grid-cols-3 xl:grid-cols-5">
          <Figure label="Billed" value={t ? money(t.billed) : "…"} note={t ? `${t.invoicesSent} invoice${t.invoicesSent === 1 ? "" : "s"} sent` : ""} />
          <Figure label="Received" value={t ? money(t.received) : "…"} note="Payments recorded" />
          <Figure label="Outstanding" value={t ? money(t.outstanding) : "…"} tone={t && t.outstanding > 0 ? "warn" : undefined} note="Sent, not yet paid" />
          <Figure
            label="Overdue" value={t ? money(t.overdueAmount) : "…"} tone={t && t.overdueCount > 0 ? "bad" : undefined}
            note={t ? `${t.overdueCount} invoice${t.overdueCount === 1 ? "" : "s"} past due` : ""}
          />
          <Figure label="Drafts" value={t ? money(t.draftAmount) : "…"} note={t ? `${t.drafts} not sent yet` : ""} />
        </section>
      )}

      <div className="mb-4 segmented">
        {VIEWS.map((v) => (
          <button key={v.value} onClick={() => setView(v.value)} className={`segment ${view === v.value ? "segment-active" : ""}`}>{v.label}</button>
        ))}
      </div>

      {(view === "monthly" || view === "people") && (
        <section className="filters">
          <select value={year} onChange={(e) => { setYear(e.target.value); setPeopleMonth(""); }} className="input min-w-[110px]" aria-label="Year">
            {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          {view === "monthly" ? (
            <select value={personKey} onChange={(e) => setPersonKey(e.target.value)} className="input min-w-[220px]" aria-label="Person">
              <option value="">Whole company</option>
              {(monthly?.people ?? []).map((p) => (
                <option key={`${p.type}:${p.id}`} value={`${p.type}:${p.id}`}>{p.name} · {p.type} · {p.code}</option>
              ))}
            </select>
          ) : (
            <select value={peopleMonth} onChange={(e) => setPeopleMonth(e.target.value)} className="input min-w-[170px]" aria-label="Month worked">
              <option value="">Whole year</option>
              {(monthly?.months ?? []).map((m) => <option key={m.month} value={m.month}>{monthLabel(m.month)}</option>)}
            </select>
          )}
        </section>
      )}

      {view === "month" && (
        <section className="filters">
          <button onClick={() => setMonth((m) => shiftMonth(m, -1))} className="btn-secondary" aria-label="Previous month">‹</button>
          <input
            type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)}
            className="input min-w-[160px]" aria-label="Month worked"
          />
          <button onClick={() => setMonth((m) => shiftMonth(m, 1))} className="btn-secondary" aria-label="Next month">›</button>
          {month !== currentMonth() && (
            <button onClick={() => setMonth(currentMonth())} className="btn-link px-1 text-[12.5px]">Back to this month</button>
          )}
          <span className="text-[12px] text-muted">Invoices for work done in {monthLabel(month)}.</span>
        </section>
      )}

      {view === "month" ? (
        <div className="grid gap-4">
          <InvoiceTable
            title={`Invoices · ${monthLabel(month)}`} invoices={monthInvoices} isLoading={monthInvoicesLoading}
            empty={`No invoices for work in ${monthLabel(month)} yet.`}
          />
          <PeopleTable report={monthly} month={month} isLoading={monthlyLoading} onPick={pickPerson} />
        </div>
      ) : view === "monthly" ? (
        <MonthlyTable report={monthly} personKey={personKey} isLoading={monthlyLoading} />
      ) : view === "people" ? (
        <PeopleTable report={monthly} month={peopleMonth} isLoading={monthlyLoading} onPick={pickPerson} />
      ) : view === "vendors" ? (
        <Panel
          title="Vendors"
          subtitle={`Every invoice, drafts included${t ? ` · ${t.invoices} invoice${t.invoices === 1 ? "" : "s"}` : ""}. Billed, received and outstanding count sent invoices only.`}
        >
          <div className="overflow-x-auto">
            <table className="data-table min-w-[920px]">
              <thead>
                <tr>
                  <th>Vendor</th>
                  <th className="text-right">Invoices</th>
                  <th className="text-right">Drafts</th>
                  <th className="text-right">Billed</th>
                  <th className="text-right">Received</th>
                  <th className="text-right">Outstanding</th>
                  <th className="text-right">Overdue</th>
                  <th>Last issued</th>
                </tr>
              </thead>
              <tbody>
                {summaryLoading ? <EmptyRow colSpan={8} message="Loading…" />
                  : !summary?.vendors.length ? <EmptyRow colSpan={8} message="No invoices yet. Approve timesheets, then invoice them from the Timesheets list." />
                  : summary.vendors.map((v) => (
                    <tr key={v.vendorName}>
                      <td>
                        <Link href={vendorHref(v.vendorName)} className="font-semibold text-ink hover:text-blue">{v.vendorName}</Link>
                      </td>
                      <td className="text-right tabular-nums">
                        {v.invoices}
                        <span className="ml-1 text-[11.5px] text-muted">({v.invoicesSent} sent{v.drafts ? ` · ${v.drafts} draft` : ""})</span>
                      </td>
                      <td className={`text-right tabular-nums ${v.drafts ? "text-warn" : "text-muted"}`}>{v.drafts ? money(v.draftAmount) : "—"}</td>
                      <td className="text-right tabular-nums">{money(v.billed)}</td>
                      <td className="text-right tabular-nums text-good">{money(v.received)}</td>
                      <td className={`text-right font-semibold tabular-nums ${v.outstanding > 0 ? "text-warn" : "text-muted"}`}>{money(v.outstanding)}</td>
                      <td className={`text-right tabular-nums ${v.overdue > 0 ? "font-semibold text-bad" : "text-muted"}`}>
                        {v.overdue > 0 ? `${money(v.overdueAmount)} · ${v.overdue}` : "—"}
                      </td>
                      <td className="whitespace-nowrap">{date(v.lastIssued)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : (
        <>
          <section className="filters">
            <span className="relative flex min-w-[200px] flex-1 items-center sm:max-w-[260px]">
              <IconSearch className="pointer-events-none absolute left-3 text-muted" />
              <input value={filters.search} onChange={setFilter("search")} placeholder="Invoice number or vendor" className="input w-full pl-9" />
            </span>
            <select value={filters.status} onChange={setFilter("status")} className="input min-w-[140px]" aria-label="Status">
              <option value="">All statuses</option>
              {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <input type="month" value={filters.month} onChange={setFilter("month")} className="input min-w-[150px]" aria-label="Issue month" />
            <button onClick={() => setFilters(EMPTY)} className="btn-link inline-flex items-center gap-1 px-1 text-[12.5px]">
              <IconRefresh size={14} /> Reset
            </button>
          </section>

          <InvoiceTable title="Invoices" invoices={invoices} isLoading={invoicesLoading} empty="No invoices match your filters." />
        </>
      )}
    </div>
  );
}

/** Invoice list. Sent invoices with money owing can take a payment right
 *  from the row, so older months can be settled without opening each one. */
function InvoiceTable({ title, invoices, isLoading, empty }: {
  title: string; invoices?: VendorInvoiceRow[]; isLoading: boolean; empty: string;
}) {
  const { can } = useCan();
  const canPay = can("INVOICES", "edit");
  const [paying, setPaying] = useState<VendorInvoiceRow | null>(null);
  const payable = (i: VendorInvoiceRow) => i.status !== "DRAFT" && i.outstandingAmount > 0;
  return (
    <>
      <Panel title={title} subtitle={invoices ? `${invoices.length} invoice${invoices.length === 1 ? "" : "s"}` : "Loading…"}>
        <div className="overflow-x-auto">
          <table className="data-table min-w-[980px]">
            <thead>
              <tr>
                <th>Invoice</th><th>Vendor</th><th>Period</th><th>Issued</th><th>Due</th>
                <th className="text-right">Total</th><th className="text-right">Received</th><th className="text-right">Outstanding</th>
                <th>Status</th>
                {canPay && <th />}
              </tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={canPay ? 10 : 9} message="Loading…" />
                : !invoices?.length ? <EmptyRow colSpan={canPay ? 10 : 9} message={empty} />
                : invoices.map((i) => (
                  <tr key={i.id}>
                    <td><Link href={`/vendor-invoices/${i.id}`} className="font-mono text-[12.5px] font-semibold text-link hover:underline">{i.invoiceNumber}</Link></td>
                    <td><Link href={vendorHref(i.vendorName)} className="text-ink hover:text-blue">{i.vendorName}</Link></td>
                    <td className="whitespace-nowrap">{i.periodLabel}</td>
                    <td className="whitespace-nowrap">{date(i.issueDate)}</td>
                    <td className="whitespace-nowrap">{date(i.dueDate)}</td>
                    <td className="text-right font-semibold tabular-nums">{money2(i.totalAmount)}</td>
                    <td className="text-right tabular-nums text-good">{money2(i.amountReceived)}</td>
                    <td className={`text-right tabular-nums ${i.outstandingAmount > 0 && i.status !== "DRAFT" ? "font-semibold text-warn" : "text-muted"}`}>
                      {money2(i.outstandingAmount)}
                    </td>
                    <td><StatusPill status={i.status} /></td>
                    {canPay && (
                      <td className="text-right">
                        {payable(i) && (
                          <button onClick={() => setPaying(i)} className="icon-btn-success whitespace-nowrap">Record payment</button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Panel>
      {paying && <PaymentDialog inv={paying} onClose={() => setPaying(null)} />}
    </>
  );
}

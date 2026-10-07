"use client";

import Link from "next/link";
import { Panel, EmptyRow } from "@/components/ui";
import { money } from "@/components/vendor-invoice-ui";
import type { MonthFigures, MonthlyPerson, MonthlyReport } from "@/hooks/use-vendor-invoices";

// Month-by-month invoicing, for the whole company or one person, and a
// per-person comparison for a month or the year. Each invoice counts in the
// month its work was done; a person's amounts are their share of each invoice.

type Figures = Omit<MonthFigures, "month">;

export const monthLabel = (month: string) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

const personHref = (p: Pick<MonthlyPerson, "type" | "id">) => (p.type === "W2" ? `/employees/${p.id}` : `/employees/c2c/${p.id}`);

const HEADERS = ["Invoices raised", "Sent", "Paid", "Payments recorded", "Invoiced", "Received", "Outstanding"];

/** The seven figure cells shared by both tables. */
function FigureCells({ f, bold }: { f: Figures; bold?: boolean }) {
  const n = (v: number) => (v ? v : <span className="text-muted">—</span>);
  const weight = bold ? "font-bold" : "";
  return (
    <>
      <td className={`text-right tabular-nums ${weight}`}>{n(f.raised)}</td>
      <td className={`text-right tabular-nums ${weight}`}>
        {n(f.sent)}
        {f.raised > f.sent && <span className="ml-1 text-[11px] font-medium text-muted">({f.raised - f.sent} draft)</span>}
      </td>
      <td className={`text-right tabular-nums ${weight}`}>{n(f.paid)}</td>
      <td className={`text-right tabular-nums ${weight}`}>{n(f.paymentsRecorded)}</td>
      <td className={`text-right tabular-nums ${weight}`}>{f.invoiced ? money(f.invoiced) : <span className="text-muted">—</span>}</td>
      <td className={`text-right tabular-nums text-good ${weight}`}>{f.received ? money(f.received) : <span className="text-muted">—</span>}</td>
      <td className={`text-right tabular-nums ${f.outstanding > 0 ? "font-semibold text-warn" : "text-muted"} ${weight}`}>
        {f.outstanding ? money(f.outstanding) : "—"}
        {f.overdue > 0 && <span className="ml-1 text-[11px] font-semibold text-bad">{f.overdue} overdue</span>}
      </td>
    </>
  );
}

const hasActivity = (f: Figures) => f.raised > 0;

/** One row per month of the year, for the company or one person. */
export function MonthlyTable({ report, personKey, isLoading }: {
  report?: MonthlyReport; personKey: string; isLoading: boolean;
}) {
  const person = personKey ? report?.people.find((p) => `${p.type}:${p.id}` === personKey) : undefined;
  const source = person ?? report;
  // Hide months still to come unless something is already invoiced for them.
  const thisMonth = new Date().toISOString().slice(0, 7);
  const months = (source?.months ?? []).filter((m) => m.month <= thisMonth || hasActivity(m));

  return (
    <Panel
      title={person ? `${person.name} · ${report?.year}` : `Whole company · ${report?.year ?? ""}`}
      subtitle={person
        ? `${person.type} · ${person.code}. Their share of each invoice, by the month worked.`
        : "Every invoice, by the month the work was done."}
    >
      <div className="overflow-x-auto">
        <table className="data-table min-w-[900px]">
          <thead>
            <tr>
              <th>Month worked</th>
              {HEADERS.map((h) => <th key={h} className="text-right">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {isLoading || !source ? <EmptyRow colSpan={8} message="Loading…" />
              : months.length === 0 ? <EmptyRow colSpan={8} message="Nothing invoiced this year yet." />
              : months.map((m) => (
                <tr key={m.month} className={hasActivity(m) ? "" : "text-muted"}>
                  <td className="whitespace-nowrap font-semibold">{monthLabel(m.month)}</td>
                  <FigureCells f={m} />
                </tr>
              ))}
          </tbody>
          {source && months.length > 0 && (
            <tfoot>
              <tr>
                <td className="font-bold">Year total</td>
                <FigureCells f={source.totals} bold />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </Panel>
  );
}

/** One row per person, for one month or the whole year. */
export function PeopleTable({ report, month, isLoading, onPick }: {
  report?: MonthlyReport; month: string; isLoading: boolean; onPick: (personKey: string) => void;
}) {
  const figuresFor = (p: MonthlyPerson): Figures => (month ? p.months.find((m) => m.month === month)! : p.totals);
  const rows = (report?.people ?? [])
    .map((p) => ({ person: p, f: figuresFor(p) }))
    .filter((r) => hasActivity(r.f));
  const total: Figures | undefined = report && (month ? report.months.find((m) => m.month === month) : report.totals);

  return (
    <Panel
      title={month ? `By person · ${monthLabel(month)}` : `By person · ${report?.year ?? ""}`}
      subtitle="Each person's share of the invoices for their work. Pick a person to see their months."
    >
      <div className="overflow-x-auto">
        <table className="data-table min-w-[960px]">
          <thead>
            <tr>
              <th>Person</th>
              {HEADERS.map((h) => <th key={h} className="text-right">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {isLoading || !report ? <EmptyRow colSpan={8} message="Loading…" />
              : rows.length === 0 ? <EmptyRow colSpan={8} message={month ? "No invoices for work in this month." : "Nothing invoiced this year yet."} />
              : rows.map(({ person: p, f }) => (
                <tr key={`${p.type}:${p.id}`}>
                  <td>
                    <button
                      onClick={() => onPick(`${p.type}:${p.id}`)}
                      className="block border-0 bg-transparent p-0 text-left font-semibold text-ink hover:text-blue"
                      title="See this person month by month"
                    >
                      {p.name}
                    </button>
                    <Link href={personHref(p)} className="text-[11px] font-medium text-muted hover:text-blue">{p.type} · {p.code}</Link>
                  </td>
                  <FigureCells f={f} />
                </tr>
              ))}
          </tbody>
          {total && rows.length > 0 && (
            <tfoot>
              <tr>
                <td className="font-bold">Whole company</td>
                <FigureCells f={total} bold />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </Panel>
  );
}

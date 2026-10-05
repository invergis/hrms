"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { PageHeader, Panel, EmptyRow, StatusPill } from "@/components/ui";
import { IconArrowLeft } from "@/components/icons";
import { useVendorDetail } from "@/hooks/use-vendor-invoices";
import { Figure, date, hrs, money, money2 } from "@/components/vendor-invoice-ui";

const decode = (s: string) => {
  try { return decodeURIComponent(s); } catch { return s; }
};

export default function VendorDetailPage() {
  const params = useParams<{ name: string }>();
  const name = decode(params.name ?? "");
  const { data, isLoading, error } = useVendorDetail(name);
  const t = data?.totals;

  return (
    <div>
      <PageHeader
        title={data?.vendorName ?? name}
        subtitle="Invoice history and what each person has billed to this vendor."
        actions={<Link href="/vendor-invoices" className="btn-secondary"><IconArrowLeft /> Vendor invoices</Link>}
      />

      {error ? (
        <p className="py-12 text-center text-muted">{(error as Error).message}</p>
      ) : (
        <>
          <section className="metric-row md:grid-cols-4">
            <Figure label="Billed" value={t ? money(t.billed) : "…"} note={t ? `${t.invoicesSent} sent${t.drafts ? ` · ${t.drafts} draft` : ""}` : ""} />
            <Figure label="Received" value={t ? money(t.received) : "…"} />
            <Figure label="Outstanding" value={t ? money(t.outstanding) : "…"} tone={t && t.outstanding > 0 ? "warn" : undefined} />
            <Figure label="Overdue" value={t ? money(t.overdueAmount) : "…"} tone={t && t.overdueAmount > 0 ? "bad" : undefined} />
          </section>

          <Panel title="By person" subtitle="Sent invoices only" className="mb-5">
            <div className="overflow-x-auto">
              <table className="data-table min-w-[720px]">
                <thead>
                  <tr>
                    <th>Person</th><th className="text-right">Invoices</th><th className="text-right">Hours billed</th>
                    <th className="text-right">Billed</th><th className="text-right">Received</th><th className="text-right">Outstanding</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? <EmptyRow colSpan={6} message="Loading…" />
                    : !data?.people.length ? <EmptyRow colSpan={6} message="Nothing sent to this vendor yet." />
                    : data.people.map((p) => (
                      <tr key={`${p.type}:${p.id}`}>
                        <td>
                          <Link href={p.type === "W2" ? `/employees/${p.id}` : `/employees/c2c/${p.id}`} className="font-semibold text-ink hover:text-blue">
                            {p.name}
                          </Link>
                          <span className="ml-2 text-[11.5px] text-muted">{p.type}</span>
                        </td>
                        <td className="text-right tabular-nums">{p.invoices}</td>
                        <td className="text-right tabular-nums">{hrs(p.hours)}</td>
                        <td className="text-right tabular-nums">{money2(p.billed)}</td>
                        <td className="text-right tabular-nums text-good">{money2(p.received)}</td>
                        <td className="text-right font-semibold tabular-nums">{money2(Math.max(0, p.billed - p.received))}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="Invoice history">
            <div className="overflow-x-auto">
              <table className="data-table min-w-[900px]">
                <thead>
                  <tr>
                    <th>Invoice</th><th>Period</th><th>Issued</th><th>Due</th><th>Paid</th>
                    <th className="text-right">Total</th><th className="text-right">Received</th><th className="text-right">Outstanding</th><th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? <EmptyRow colSpan={9} message="Loading…" />
                    : data?.invoices.map((i) => (
                      <tr key={i.id}>
                        <td><Link href={`/vendor-invoices/${i.id}`} className="font-mono text-[12.5px] font-semibold text-link hover:underline">{i.invoiceNumber}</Link></td>
                        <td className="whitespace-nowrap">{i.periodLabel}</td>
                        <td className="whitespace-nowrap">{date(i.issueDate)}</td>
                        <td className="whitespace-nowrap">{date(i.dueDate)}</td>
                        <td className="whitespace-nowrap">{date(i.paidAt)}</td>
                        <td className="text-right font-semibold tabular-nums">{money2(i.totalAmount)}</td>
                        <td className="text-right tabular-nums text-good">{money2(i.amountReceived)}</td>
                        <td className="text-right tabular-nums">{money2(i.outstandingAmount)}</td>
                        <td><StatusPill status={i.status} /></td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}

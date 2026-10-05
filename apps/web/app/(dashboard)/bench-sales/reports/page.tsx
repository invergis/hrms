"use client";

import { Suspense, useState, useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useReportCatalog, useRunReport } from "@/hooks/use-bench-analytics";
import { PageHeader, Panel, EmptyRow } from "@/components/ui";
import { IconArrowLeft, IconDownload, IconPlus, IconSearch, IconRefresh, IconUsers, IconDollar, IconWallet, IconReceipt, IconTrendingUp, IconChart, IconCalendar, IconBriefcase, IconTarget, IconFileText, IconUser } from "@/components/icons";

export default function BenchReportsPage() {
  return (
    <Suspense fallback={null}>
      <BenchReportsView />
    </Suspense>
  );
}

function BenchReportsView() {
  const searchParams = useSearchParams();
  const initialType = searchParams.get("type") ?? "bench-aging";

  const [type, setType] = useState(initialType);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [search, setSearch] = useState("");

  const { data: catalog } = useReportCatalog();
  const { data: report, isLoading } = useRunReport(type, dateFrom || undefined, dateTo || undefined);

  const reportName = useMemo(() => {
    for (const g of catalog ?? []) {
      const found = g.items.find((i) => i.id === type);
      if (found) return found.name;
    }
    return type;
  }, [catalog, type]);

  // Client-side text filter across all columns — avoids a round trip for what
  // is usually a small result set.
  const rows = useMemo(() => {
    if (!report) return [];
    if (!search.trim()) return report.rows;
    const needle = search.toLowerCase();
    return report.rows.filter((r) => r.some((cell) => String(cell).toLowerCase().includes(needle)));
  }, [report, search]);

  const colSpan = report?.columns.length ?? 1;

  function exportCsv() {
    if (!report) return;
    const esc = (v: unknown) => {
      const s = String(v ?? "");
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csv = [report.columns.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${type}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <PageHeader
        title="Bench Sales reports"
        subtitle="Consultant, marketing, interview, financial, and performance reporting."
        actions={
          <>
            <Link href="/bench-sales" className="btn-secondary"><IconArrowLeft /> Bench Sales</Link>
            <button onClick={() => window.print()} className="btn-secondary">⎙ Print</button>
            <button onClick={exportCsv} disabled={!report} className="btn-primary disabled:opacity-60">⇩ Export CSV</button>
          </>
        }
      />

      <div className="grid gap-[18px] lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="print:hidden">
          <Panel title="Report catalog">
            <div className="px-[18px] pb-[18px]">
              {(catalog ?? []).map((g) => (
                <div key={g.group} className="mb-3 last:mb-0">
                  <div className="mb-1 text-[11px] font-bold uppercase text-muted">{g.group}</div>
                  <div className="grid gap-0.5">
                    {g.items.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => setType(item.id)}
                        className={`rounded-md px-2.5 py-1.5 text-left text-[13px] transition-colors ${
                          type === item.id ? "bg-blue-soft font-semibold text-[#125B92]" : "text-[#526176] hover:bg-[#f3f6fb]"
                        }`}
                      >
                        {item.name}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </aside>

        <div className="min-w-0">
          <section className="filters print:hidden">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search within results"
              className="input min-w-[200px] flex-1"
            />
            <label className="filter-label">FROM
              <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="input ml-1.5" />
            </label>
            <label className="filter-label">TO
              <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="input ml-1.5" />
            </label>
            <span className="flex-1" />
            <button onClick={() => { setDateFrom(""); setDateTo(""); setSearch(""); }} className="btn-secondary">Reset</button>
          </section>

          <Panel
            title={reportName}
            subtitle={
              report
                ? `${rows.length} row(s)${search ? ` of ${report.rows.length}` : ""} · generated ${new Date(report.generatedAt).toLocaleString()}`
                : "Loading…"
            }
          >
            <div className="overflow-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    {(report?.columns ?? []).map((c) => <th key={c}>{c}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <EmptyRow colSpan={colSpan} message="Running report…" />
                  ) : rows.length === 0 ? (
                    <EmptyRow colSpan={colSpan} message="No data for this report and date range." />
                  ) : (
                    rows.map((r, i) => (
                      <tr key={i}>
                        {r.map((cell, j) => {
                          const header = report?.columns[j] ?? "";
                          const isNumeric = typeof cell === "number";
                          // Highlight urgency columns so problems stand out.
                          const danger =
                            (header === "Days remaining" && Number(cell) <= 30) ||
                            (header === "Days on bench" && Number(cell) > 90);
                          return (
                            <td key={j} className={`${isNumeric ? "text-right" : ""} ${danger ? "font-bold text-bad" : ""}`}>
                              {cell === "" || cell === null ? "—" : String(cell)}
                            </td>
                          );
                        })}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

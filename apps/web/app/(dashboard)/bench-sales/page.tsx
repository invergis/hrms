"use client";

import Link from "next/link";
import {
  PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { useBenchDashboard } from "@/hooks/use-bench-analytics";
import { PageHeader, Panel, formatEnum } from "@/components/ui";
import { BenchSalesTabs } from "@/components/bench-sales-tabs";
import { BenchSalesKpiGrid } from "@/components/bench-sales-kpi";

const pct = (n: number | null) => (n === null ? "—" : `${n.toFixed(0)}%`);
const barColors = ["bg-blue-chart", "bg-good-chart", "bg-expense", "bg-[#a35fd0]", "bg-bad", "bg-[#26abc2]"];
// Fixed categorical order, matching the app's existing brand tokens — never
// cycled or generated, so a visa type's color stays stable across renders.
const VISA_COLORS = ["#0E65A7", "#3d92d4", "#26a774", "#a96808", "#93a3b8"];

export default function BenchSalesDashboard() {
  const { data, isLoading } = useBenchDashboard();

  if (isLoading || !data) {
    return (
      <div>
        <PageHeader title="Bench Sales" subtitle="Consultant marketing, submissions, and placements." />
        <BenchSalesTabs />
        <BenchSalesKpiGrid />
        <div className="py-12 text-center text-muted">Loading dashboard…</div>
      </div>
    );
  }

  const { consultantMetrics: cm, marketingMetrics: mm, interviewMetrics: im, businessMetrics: bm } = data;
  const funnelMax = Math.max(...data.funnel.map((f) => f.count), 1);
  const totalByVisa = cm.byVisa.reduce((s, r) => s + r.count, 0);
  const topVisas = cm.byVisa.slice(0, 4);
  const otherVisaTotal = cm.byVisa.slice(4).reduce((s, r) => s + r.count, 0);
  const visaDonutData = otherVisaTotal > 0 ? [...topVisas, { label: "Others", count: otherVisaTotal }] : topVisas;

  return (
    <div>
      <PageHeader
        title="Bench Sales dashboard"
        subtitle="Consultant marketing, submissions, interviews, and placements at a glance."
        actions={
          <>
            <Link href="/bench-sales/reports" className="btn-secondary">Reports</Link>
            <Link href="/bench-sales/consultants" className="btn-primary">Consultants →</Link>
          </>
        }
      />

      <BenchSalesTabs />

      <BenchSalesKpiGrid data={data} />

      {(data.visaAlerts.expiring30 > 0 || data.visaAlerts.expired > 0) && (
        <div className="mb-[19px] rounded-[10px] border border-[#f3c6cb] bg-bad-bg px-4 py-3 font-semibold text-bad">
          ⚠ {data.visaAlerts.expired > 0 && `${data.visaAlerts.expired} consultant(s) with expired visas. `}
          {data.visaAlerts.expiring30 > 0 && `${data.visaAlerts.expiring30} expiring within 30 days. `}
          <Link href="/bench-sales/reports?type=visa-expiry" className="underline">View visa expiry report →</Link>
        </div>
      )}

      <section className="mb-[19px] grid gap-[18px] lg:grid-cols-2">
        <Panel title="Submission funnel" subtitle="Records that reached each stage">
          <div className="grid gap-2.5 px-[18px] pb-[18px]">
            {data.funnel.every((f) => f.count === 0) ? (
              <p className="py-4 text-center text-muted">No submission data yet.</p>
            ) : data.funnel.map((f) => (
              <div key={f.stage}>
                <div className="flex justify-between text-[12px]">
                  <span className="font-semibold">{formatEnum(f.stage)}</span>
                  <span className="text-muted">
                    {f.count}{f.conversionFromPrevious !== null && ` · ${f.conversionFromPrevious.toFixed(0)}% from previous`}
                  </span>
                </div>
                <div className="mt-1 h-4 rounded bg-[#eef1f6]">
                  <div className="h-4 rounded bg-blue" style={{ width: `${(f.count / funnelMax) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Bench aging" subtitle="Days since bench start">
          <div className="grid grid-cols-4 gap-3 px-[18px] pb-[18px]">
            {(["0-30", "31-60", "61-90", "90+"] as const).map((b) => (
              <Link
                key={b}
                href={`/bench-sales/consultants?bucket=${b}`}
                className="rounded-[10px] border border-line bg-[#f6f8fc] p-[15px] no-underline transition-colors hover:border-blue-bright"
              >
                <span className="block text-[11px] font-bold uppercase text-muted">{b} days</span>
                <strong className={`mt-1.5 block text-[22px] tracking-tight ${b === "90+" && cm.benchAging[b] > 0 ? "text-bad" : "text-ink"}`}>
                  {cm.benchAging[b]}
                </strong>
              </Link>
            ))}
          </div>
          <div className="border-t border-line px-[18px] py-3 text-[12px] text-muted">
            Consultants on bench over 90 days need attention — check the Bench Aging report for detail.
          </div>
        </Panel>
      </section>

      <section className="mb-[19px] grid gap-[18px] lg:grid-cols-3">
        <Panel title="Interview outcomes">
          <div className="grid grid-cols-3 gap-3 px-[18px] py-4 text-center">
            <div>
              <div className="text-[22px] font-bold">{im.scheduled}</div>
              <div className="text-[11px] uppercase text-muted">Scheduled</div>
            </div>
            <div>
              <div className="text-[22px] font-bold text-good">{im.offersReceived}</div>
              <div className="text-[11px] uppercase text-muted">Offers</div>
            </div>
            <div>
              <div className="text-[22px] font-bold text-bad">{im.rejections}</div>
              <div className="text-[11px] uppercase text-muted">Rejected</div>
            </div>
          </div>
          <div className="border-t border-line px-[18px] py-3 text-[12px]">
            <div className="flex justify-between py-1">
              <span className="text-muted">Interview conversion</span>
              <b>{pct(im.interviewConversionRate)}</b>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-muted">Offer acceptance</span>
              <b>{pct(im.offerAcceptanceRate)}</b>
            </div>
          </div>
        </Panel>

        <Panel title="Monthly trend" subtitle="Submissions vs placements">
          <div className="px-[18px] pb-[18px]">
            {mm.trend.length === 0 ? (
              <p className="py-8 text-center text-muted">No trend data yet.</p>
            ) : (
              <>
                <div className="mb-2 flex gap-3.5 text-[12px] text-muted">
                  <span><i className="mr-[5px] inline-block h-2 w-2 rounded-full bg-blue-chart" />Submissions</span>
                  <span><i className="mr-[5px] inline-block h-2 w-2 rounded-full bg-good-chart" />Placements</span>
                </div>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={mm.trend} margin={{ top: 10, left: -20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef1f6" />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} stroke="#687487" />
                    <YAxis tickLine={false} axisLine={false} fontSize={11} allowDecimals={false} stroke="#687487" />
                    <Tooltip contentStyle={{ borderRadius: 8, borderColor: "#e4e8ef", fontSize: 12.5 }} />
                    <Line type="monotone" dataKey="submissions" name="Submissions" stroke="#0E65A7" strokeWidth={2.5} dot={{ r: 4, fill: "#0E65A7" }} activeDot={{ r: 6 }} />
                    <Line type="monotone" dataKey="placements" name="Placements" stroke="#26a774" strokeWidth={2.5} dot={{ r: 4, fill: "#26a774" }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </>
            )}
          </div>
        </Panel>

        <Panel title="Bench composition">
          {totalByVisa === 0 ? (
            <p className="py-14 text-center text-muted">No consultant data yet.</p>
          ) : (
            <div className="px-[18px] pb-[18px]">
              <div className="mb-1.5 text-[12px] font-bold uppercase text-muted">By visa</div>
              <div className="flex flex-wrap items-center gap-4">
                <div className="relative h-[130px] w-[130px] shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={visaDonutData} dataKey="count" nameKey="label" innerRadius={42} outerRadius={62} strokeWidth={2} stroke="#fff">
                        {visaDonutData.map((d, i) => <Cell key={d.label} fill={VISA_COLORS[i % VISA_COLORS.length]} />)}
                      </Pie>
                      <Tooltip
                        formatter={(value: number, name: string) => [`${value} (${((value / totalByVisa) * 100).toFixed(0)}%)`, name]}
                        contentStyle={{ borderRadius: 8, borderColor: "#e4e8ef", fontSize: 12.5 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-[16px] font-bold leading-none">{totalByVisa}</span>
                    <span className="mt-1 text-[9px] font-semibold uppercase tracking-[.3px] text-muted">Consultants</span>
                  </div>
                </div>
                <ul className="min-w-[120px] flex-1 space-y-1.5">
                  {visaDonutData.map((d, i) => (
                    <li key={d.label} className="flex items-center justify-between gap-2 text-[12px]">
                      <span className="flex items-center gap-2 truncate">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: VISA_COLORS[i % VISA_COLORS.length] }} />
                        <span className="truncate">{d.label}</span>
                      </span>
                      <span className="shrink-0 font-semibold text-[#334966]">{d.count}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-3 border-t border-line pt-3">
                <Breakdown title="By experience" rows={cm.byExperience} total={cm.total} />
              </div>
            </div>
          )}
        </Panel>
      </section>

      <section className="grid gap-[18px] lg:grid-cols-2">
        <PerformanceTable title="Top vendors" rows={bm.topVendors} labelKey="name" />
        <PerformanceTable title="Top clients" rows={bm.topClients} labelKey="name" />
        <PerformanceTable title="Top recruiters" rows={bm.topRecruiters} labelKey="name" />
        <Panel title="Top technologies" subtitle="By submission volume">
          <div className="grid gap-[11px] px-[18px] pb-[18px] pt-0.5">
            {bm.topTechnologies.length === 0 ? (
              <p className="py-4 text-muted">No submission data yet.</p>
            ) : (() => {
              const max = Math.max(...bm.topTechnologies.map((t) => t.submissions), 1);
              return bm.topTechnologies.map((t, i) => (
                <div key={t.label} className="grid grid-cols-[110px_1fr_auto] items-center gap-2.5 text-[12px]">
                  <span className="truncate font-semibold text-muted">{t.label}</span>
                  <div className="h-2 overflow-hidden rounded-md bg-[#eef1f6]">
                    <div className={`h-full rounded-md ${barColors[i % barColors.length]}`} style={{ width: `${(t.submissions / max) * 100}%` }} />
                  </div>
                  <b>{t.submissions}{t.placements > 0 && <span className="ml-1 font-normal text-good">({t.placements} placed)</span>}</b>
                </div>
              ));
            })()}
          </div>
        </Panel>
      </section>
    </div>
  );
}

function Breakdown({ title, rows, total }: { title: string; rows: { label: string; count: number }[]; total: number }) {
  return (
    <div>
      <div className="mb-1.5 font-bold uppercase text-muted">{title}</div>
      {rows.length === 0 ? <span className="text-muted">No data</span> : rows.map((r) => (
        <div key={r.label} className="flex items-center justify-between py-0.5">
          <span className="truncate">{r.label}</span>
          <span>
            <b>{r.count}</b>
            {total > 0 && <span className="ml-1 text-muted">({((r.count / total) * 100).toFixed(0)}%)</span>}
          </span>
        </div>
      ))}
    </div>
  );
}

function PerformanceTable({ title, rows }: { title: string; rows: any[]; labelKey?: string }) {
  return (
    <Panel title={title} subtitle="Submissions, interviews, placements">
      {rows.length === 0 ? (
        <p className="px-[18px] pb-[18px] text-muted">No data yet.</p>
      ) : (
        <div className="overflow-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th><th className="text-right">Subs</th><th className="text-right">Interviews</th>
                <th className="text-right">Placed</th><th className="text-right">Rate</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="font-bold">{r.name}</td>
                  <td className="text-right">{r.submissions}</td>
                  <td className="text-right">{r.interviews}</td>
                  <td className="text-right font-bold text-good">{r.placements}</td>
                  <td className="text-right">{r.placementRate.toFixed(0)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

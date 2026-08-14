"use client";

import Link from "next/link";
import { useBenchDashboard } from "@/hooks/use-bench-analytics";
import { PageHeader, Metric, Panel, formatEnum } from "@/components/ui";
import { IconArrowLeft, IconDownload, IconPlus, IconSearch, IconRefresh, IconUsers, IconDollar, IconWallet, IconReceipt, IconTrendingUp, IconChart, IconCalendar, IconBriefcase, IconTarget, IconFileText, IconUser } from "@/components/icons";

const pct = (n: number | null) => (n === null ? "—" : `${n.toFixed(0)}%`);
const days = (n: number | null) => (n === null ? "—" : `${n.toFixed(0)} days`);
const barColors = ["bg-blue-chart", "bg-good-chart", "bg-expense", "bg-[#a35fd0]", "bg-bad", "bg-[#26abc2]"];

export default function BenchSalesDashboard() {
  const { data, isLoading } = useBenchDashboard();

  if (isLoading || !data) {
    return (
      <div>
        <PageHeader title="Bench Sales" subtitle="Consultant marketing, submissions, and placements." />
        <div className="py-12 text-center text-muted">Loading dashboard…</div>
      </div>
    );
  }

  const { consultantMetrics: cm, marketingMetrics: mm, interviewMetrics: im, businessMetrics: bm } = data;
  const funnelMax = Math.max(...data.funnel.map((f) => f.count), 1);
  const trendMax = Math.max(...mm.trend.flatMap((t) => [t.submissions, t.placements]), 1);

  return (
    <div>
      <PageHeader
        title="Bench Sales dashboard"
        subtitle="Consultant marketing, submissions, interviews, and placements at a glance."
        actions={
          <>
            <Link href="/bench-sales/reports" className="btn-secondary">▥ Reports</Link>
            <Link href="/bench-sales/consultants" className="btn-primary">Consultants →</Link>
          </>
        }
      />

      {(data.visaAlerts.expiring30 > 0 || data.visaAlerts.expired > 0) && (
        <div className="mb-[19px] rounded-[10px] border border-[#f3c6cb] bg-bad-bg px-4 py-3 font-semibold text-bad">
          ⚠ {data.visaAlerts.expired > 0 && `${data.visaAlerts.expired} consultant(s) with expired visas. `}
          {data.visaAlerts.expiring30 > 0 && `${data.visaAlerts.expiring30} expiring within 30 days. `}
          <Link href="/bench-sales/reports?type=visa-expiry" className="underline">View visa expiry report →</Link>
        </div>
      )}

      <section className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
        <Metric label="Total consultants" tone="blue" icon={<IconUsers size={20} />} value={cm.total} note="On record" />
        <Metric label="Active bench" tone="blue" icon={<IconChart size={20} />} value={cm.activeBench} note="Being marketed" />
        <Metric label="Available today" tone="green" icon={<IconTrendingUp size={20} />} value={cm.availableToday} note="Ready to start" good />
        <Metric label="Submissions (30d)" tone="purple" icon={<IconChart size={20} />} value={mm.monthly} note={`${mm.daily} today · ${mm.weekly} this week`} />
        <Metric label="Placements" tone="blue" icon={<IconChart size={20} />} value={im.placements} note={`${im.offersAccepted} offers accepted`} good />
        <Metric label="Median time to place" tone="blue" icon={<IconChart size={20} />} value={days(data.timeToPlace.medianDays)} note={`${data.timeToPlace.sampleSize} placements`} />
      </section>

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
                <div className="flex h-[150px] items-end gap-3 border-b border-[#dce3ec] px-1 pt-2">
                  {mm.trend.map((t) => (
                    <div key={t.month} className="relative flex h-full flex-1 items-end justify-center gap-1">
                      <div className="w-3 rounded-t bg-blue-chart" style={{ height: `${(t.submissions / trendMax) * 100}%` }} title={`${t.submissions} submissions`} />
                      <div className="w-3 rounded-t bg-good-chart" style={{ height: `${(t.placements / trendMax) * 100}%` }} title={`${t.placements} placements`} />
                      <span className="absolute -bottom-[20px] text-[11px] text-muted">{t.label}</span>
                    </div>
                  ))}
                </div>
                <div className="h-5" />
              </>
            )}
          </div>
        </Panel>

        <Panel title="Bench composition">
          <div className="grid gap-3 px-[18px] pb-[18px] text-[12px]">
            <Breakdown title="By visa" rows={cm.byVisa.slice(0, 4)} total={cm.total} />
            <Breakdown title="By experience" rows={cm.byExperience} total={cm.total} />
          </div>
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

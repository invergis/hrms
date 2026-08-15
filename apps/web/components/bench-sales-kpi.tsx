"use client";

import Link from "next/link";
import type { BenchDashboard } from "@/hooks/use-bench-analytics";
import { METRIC_TONES, type MetricTone } from "@/components/ui";
import { IconUsers, IconChart, IconTrendingUp, IconAward, IconCalendar } from "@/components/icons";

const fmtDays = (n: number | null) => (n === null ? "—" : `${n.toFixed(0)} days`);

interface KpiCardDef {
  key: string;
  label: string;
  icon: React.ReactNode;
  tone: MetricTone;
  good?: boolean;
  value: (d: BenchDashboard) => string | number;
  note: (d: BenchDashboard) => string;
  href: string;
}

const CARDS: KpiCardDef[] = [
  {
    key: "totalConsultants", label: "Total consultants", icon: <IconUsers size={20} />, tone: "blue",
    value: (d) => d.consultantMetrics.total, note: () => "On record", href: "/bench-sales/consultants",
  },
  {
    key: "activeBench", label: "Active bench", icon: <IconChart size={20} />, tone: "blue",
    value: (d) => d.consultantMetrics.activeBench, note: () => "Being marketed", href: "/bench-sales/consultants",
  },
  {
    key: "availableToday", label: "Available today", icon: <IconTrendingUp size={20} />, tone: "green", good: true,
    value: (d) => d.consultantMetrics.availableToday, note: () => "Ready to start", href: "/bench-sales/consultants",
  },
  {
    key: "submissions", label: "Submissions (30d)", icon: <IconChart size={20} />, tone: "purple",
    value: (d) => d.marketingMetrics.monthly,
    note: (d) => `${d.marketingMetrics.daily} today · ${d.marketingMetrics.weekly} this week`,
    href: "/bench-sales/submissions",
  },
  {
    key: "placements", label: "Placements", icon: <IconAward size={20} />, tone: "blue", good: true,
    value: (d) => d.interviewMetrics.placements,
    note: (d) => `${d.interviewMetrics.offersAccepted} offers accepted`,
    href: "/bench-sales/submissions",
  },
  {
    key: "timeToPlace", label: "Median time to place", icon: <IconCalendar size={20} />, tone: "blue",
    value: (d) => fmtDays(d.timeToPlace.medianDays),
    note: (d) => `${d.timeToPlace.sampleSize} placements`,
    href: "/bench-sales/reports",
  },
];

function BenchSalesKpiCard({ def, data }: { def: KpiCardDef; data: BenchDashboard }) {
  const t = METRIC_TONES[def.tone];
  const value = def.value(data);
  const note = def.note(data);

  return (
    <Link href={def.href} className="block rounded-[14px] focus:outline-none focus-visible:ring-[3px] focus-visible:ring-blue/30">
      <div className="metric h-full transition-shadow hover:shadow-[0_2px_4px_rgba(16,36,61,.06),0_10px_24px_rgba(16,36,61,.09)]">
        <span className={`metric-icon ${t.bg} ${t.fg}`}>{def.icon}</span>
        <div className="min-w-0 flex-1">
          <div className="metric-label">{def.label}</div>
          <div className="metric-value">{value}</div>
          <div className={`mt-0.5 ${def.good ? "metric-note" : "metric-note-neutral"}`}>{note}</div>
        </div>
        <span className={`metric-bar ${t.bar}`} />
      </div>
    </Link>
  );
}

export function BenchSalesKpiGrid({ data }: { data?: BenchDashboard }) {
  if (!data) {
    return (
      <section className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
        {CARDS.map((c) => (
          <div key={c.key} className="metric h-[124px] animate-pulse">
            <span className="metric-icon bg-[#eef2f7]" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-2.5 w-20 rounded bg-[#eef2f7]" />
              <div className="h-5 w-12 rounded bg-[#eef2f7]" />
              <div className="h-2.5 w-24 rounded bg-[#eef2f7]" />
            </div>
          </div>
        ))}
      </section>
    );
  }

  return (
    <section className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
      {CARDS.map((c) => <BenchSalesKpiCard key={c.key} def={c} data={data} />)}
    </section>
  );
}

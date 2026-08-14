"use client";

import Link from "next/link";
import type { RecruitmentSummary } from "@/hooks/use-recruitment";
import { METRIC_TONES, type MetricTone } from "@/components/ui";
import {
  IconClipboard, IconBriefcase, IconUsers, IconHandshake, IconBuilding, IconAward,
} from "@/components/icons";

/** The two real datapoints behind the trend line (previous 7d, current 7d),
 *  drawn as a minimal bar pair — not a fabricated daily series. */
function MiniTrendBars({ previous, current, tone }: { previous: number; current: number; tone: MetricTone }) {
  const t = METRIC_TONES[tone];
  const max = Math.max(previous, current, 1);
  return (
    <span className="flex h-5 items-end gap-[3px]" aria-hidden="true">
      <span className={`w-1.5 rounded-sm opacity-40 ${t.bar}`} style={{ height: `${Math.max((previous / max) * 100, 12)}%` }} />
      <span className={`w-1.5 rounded-sm ${t.bar}`} style={{ height: `${Math.max((current / max) * 100, 12)}%` }} />
    </span>
  );
}

interface KpiCardDef {
  key: keyof RecruitmentSummary["trends"];
  label: string;
  icon: React.ReactNode;
  tone: MetricTone;
  note: string;
  value: (d: RecruitmentSummary) => number;
  href?: string;
}

const CARDS: KpiCardDef[] = [
  { key: "activeRequirements", label: "Active requirements", icon: <IconClipboard size={20} />, tone: "blue", note: "Open for sourcing", value: (d) => d.activeRequirements, href: "/recruitment/requirements" },
  { key: "openPositions", label: "Open positions", icon: <IconBriefcase size={20} />, tone: "blue", note: "Seats to fill", value: (d) => d.openPositions, href: "/recruitment/requirements" },
  { key: "candidates", label: "Candidates", icon: <IconUsers size={20} />, tone: "purple", note: "In pipeline", value: (d) => d.totalCandidates, href: "/recruitment/candidates" },
  { key: "vendors", label: "Vendors", icon: <IconHandshake size={20} />, tone: "amber", note: "Active partners", value: (d) => d.vendors, href: "/recruitment/partners" },
  { key: "clients", label: "Clients", icon: <IconBuilding size={20} />, tone: "slate", note: "Active accounts", value: (d) => d.clients, href: "/recruitment/partners" },
  { key: "placements", label: "Placements", icon: <IconAward size={20} />, tone: "green", note: "Candidates hired", value: (d) => d.placements, href: "/recruitment/candidates" },
];

function RecruitmentKpiCard({ def, data, days }: { def: KpiCardDef; data: RecruitmentSummary; days: number }) {
  const t = METRIC_TONES[def.tone];
  const trend = data.trends[def.key];
  const value = def.value(data);
  const hasBaseline = trend.pctChange !== null;

  const body = (
    <div className="metric h-full transition-shadow hover:shadow-[0_2px_4px_rgba(16,36,61,.06),0_10px_24px_rgba(16,36,61,.09)]">
      <span className={`metric-icon ${t.bg} ${t.fg}`}>{def.icon}</span>
      <div className="min-w-0 flex-1">
        <div className="metric-label">{def.label}</div>
        <div className="metric-value">{value}</div>
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <span className="metric-note-neutral">{def.note}</span>
          {(trend.current > 0 || trend.previous > 0) && (
            <MiniTrendBars previous={trend.previous} current={trend.current} tone={def.tone} />
          )}
        </div>
        <div className={`mt-1 text-[12px] font-semibold ${!hasBaseline ? "text-muted" : trend.pctChange! >= 0 ? "text-good" : "text-bad"}`}>
          {!hasBaseline ? "No prior period yet" : `${trend.pctChange! >= 0 ? "↑" : "↓"} ${Math.abs(trend.pctChange!).toFixed(0)}% vs last ${days} days`}
        </div>
      </div>
      <span className={`metric-bar ${t.bar}`} />
    </div>
  );

  if (!def.href) return body;
  return (
    <Link href={def.href} className="block rounded-[14px] focus:outline-none focus-visible:ring-[3px] focus-visible:ring-blue/30">
      {body}
    </Link>
  );
}

export function RecruitmentKpiGrid({ data, days }: { data?: RecruitmentSummary; days: number }) {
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
      {CARDS.map((c) => <RecruitmentKpiCard key={c.key} def={c} data={data} days={days} />)}
    </section>
  );
}

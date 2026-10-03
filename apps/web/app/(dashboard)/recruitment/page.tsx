"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRecruitmentSummary } from "@/hooks/use-recruitment";
import { AnalyticsView } from "@/components/recruitment-extras";
import { RecruitmentTabs } from "@/components/recruitment-tabs";
import { RecruitmentKpiGrid } from "@/components/recruitment-kpi";
import { PageHeader } from "@/components/ui";
import { IconCalendar } from "@/components/icons";

const DATE_RANGES = [
  { days: 7, label: "Last 7 days" },
  { days: 30, label: "Last 30 days" },
  { days: 90, label: "Last 90 days" },
];

function formatRangeLabel(days: number) {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - (days - 1));
  const sameMonth = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
  const startFmt = start.toLocaleDateString("en-US", { month: "short", day: "numeric", year: sameMonth ? undefined : "numeric" });
  const endFmt = end.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  return `${startFmt} – ${endFmt}`;
}

export default function RecruitmentDashboard() {
  const [days, setDays] = useState(7);
  const { data } = useRecruitmentSummary(days);
  const rangeLabel = useMemo(() => formatRangeLabel(days), [days]);

  return (
    <div>
      <PageHeader
        title="Recruitment"
        subtitle="Overview of your recruitment activities and key metrics."
        actions={
          <>
            <label className="flex items-center gap-2 rounded-[9px] border border-[#DCE5F0] bg-white px-2.5 py-[7px] text-[12.5px] font-semibold text-[#526176]">
              <IconCalendar size={15} className="text-muted" />
              <select
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                aria-label="Date range"
                className="cursor-pointer bg-transparent focus:outline-none"
              >
                {DATE_RANGES.map((r) => <option key={r.days} value={r.days}>{r.label}</option>)}
              </select>
              <span className="hidden text-muted sm:inline">· {rangeLabel}</span>
            </label>
            <Link href="/recruitment/requirements" className="btn-secondary">Requirements →</Link>
            <Link href="/recruitment/pipeline" className="btn-primary">Open pipeline</Link>
          </>
        }
      />

      <RecruitmentTabs />

      <RecruitmentKpiGrid data={data} days={days} />

      <AnalyticsView days={days} />
    </div>
  );
}

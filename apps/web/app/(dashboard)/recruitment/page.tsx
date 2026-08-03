"use client";

import Link from "next/link";
import { useRecruitmentSummary } from "@/hooks/use-recruitment";
import { AnalyticsView } from "@/components/recruitment-extras";
import { RecruitmentTabs } from "@/components/recruitment-tabs";
import { PageHeader, Metric } from "@/components/ui";

export default function RecruitmentDashboard() {
  const { data } = useRecruitmentSummary();

  return (
    <div>
      <PageHeader
        title="Recruitment"
        subtitle="Requirements, candidates, and placements across your client base."
        actions={
          <>
            <Link href="/recruitment/requirements" className="btn-secondary">Requirements →</Link>
            <Link href="/recruitment/pipeline" className="btn-primary">Open pipeline</Link>
          </>
        }
      />

      <RecruitmentTabs />

      <section className="mb-[21px] grid grid-cols-2 gap-3.5 md:grid-cols-3 lg:grid-cols-6">
        <Metric label="ACTIVE REQUIREMENTS" value={data?.activeRequirements ?? "…"} note="Open for sourcing" />
        <Metric label="OPEN POSITIONS" value={data?.openPositions ?? "…"} note="Seats to fill" />
        <Metric label="CANDIDATES" value={data?.totalCandidates ?? "…"} note={data ? `${data.inPipeline} in pipeline` : ""} />
        <Metric label="VENDORS" value={data?.vendors ?? "…"} note="Active partners" />
        <Metric label="CLIENTS" value={data?.clients ?? "…"} note="Active accounts" />
        <Metric label="PLACEMENTS" value={data?.placements ?? "…"} note="Candidates hired" good />
      </section>

      <AnalyticsView />
    </div>
  );
}

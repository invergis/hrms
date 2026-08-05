"use client";

import Link from "next/link";
import { useRecruitmentSummary } from "@/hooks/use-recruitment";
import { AnalyticsView } from "@/components/recruitment-extras";
import { RecruitmentTabs } from "@/components/recruitment-tabs";
import { PageHeader, Metric } from "@/components/ui";
import { IconArrowLeft, IconDownload, IconPlus, IconSearch, IconRefresh, IconUsers, IconDollar, IconWallet, IconReceipt, IconTrendingUp, IconChart, IconCalendar, IconBriefcase, IconTarget, IconFileText, IconUser } from "@/components/icons";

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

      <section className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
        <Metric label="Active requirements" tone="blue" icon={<IconBriefcase size={20} />} value={data?.activeRequirements ?? "…"} note="Open for sourcing" />
        <Metric label="Open positions" tone="blue" icon={<IconBriefcase size={20} />} value={data?.openPositions ?? "…"} note="Seats to fill" />
        <Metric label="Candidates" tone="blue" icon={<IconUsers size={20} />} value={data?.totalCandidates ?? "…"} note={data ? `${data.inPipeline} in pipeline` : ""} />
        <Metric label="Vendors" tone="blue" icon={<IconUsers size={20} />} value={data?.vendors ?? "…"} note="Active partners" />
        <Metric label="Clients" tone="blue" icon={<IconUsers size={20} />} value={data?.clients ?? "…"} note="Active accounts" />
        <Metric label="Placements" tone="blue" icon={<IconChart size={20} />} value={data?.placements ?? "…"} note="Candidates hired" good />
      </section>

      <AnalyticsView />
    </div>
  );
}

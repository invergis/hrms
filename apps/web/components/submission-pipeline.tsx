"use client";

import { Panel } from "@/components/ui";
import {
  IconFileText, IconClipboard, IconCalendar, IconTarget, IconHandshake, IconAward,
} from "@/components/icons";

// Order and icon/label for each submission pipeline stage, matching the
// backend's fixed STAGES list in analytics.service.ts.
export const SUBMISSION_STAGE_META: Record<string, { label: string; icon: React.ComponentType<{ size?: number; className?: string }> }> = {
  SUBMITTED: { label: "Submitted", icon: IconFileText },
  SHORTLISTED: { label: "Shortlisted", icon: IconClipboard },
  INTERVIEW_SCHEDULED: { label: "Interview Scheduled", icon: IconCalendar },
  SELECTED: { label: "Selected", icon: IconTarget },
  OFFER_RECEIVED: { label: "Offer Received", icon: IconHandshake },
  PLACED: { label: "Placed", icon: IconAward },
};

export interface FunnelStage {
  stage: string;
  count: number;
  conversionFromPrevious: number | null;
}

/** Compact pipeline overview: a mini bar chart showing the shape of the
 *  funnel, plus a stat grid with per-stage counts and conversion rates.
 *  Shared between the Bench Sales dashboard and the Submissions list. */
export function SubmissionPipeline({
  funnel, funnelMax, title = "Submission", subtitle = "Current pipeline overview", className,
}: { funnel: FunnelStage[]; funnelMax: number; title?: string; subtitle?: string; className?: string }) {
  return (
    <Panel title={title} subtitle={subtitle} className={className}>
      {funnel.length === 0 || funnel.every((f) => f.count === 0) ? (
        <p className="py-8 text-center text-muted">No submission data yet.</p>
      ) : (
        <div className="px-[18px] pb-[18px]">
          {/* Shape of the pipeline at a glance — one bar per stage, sized
              relative to the largest stage (always Submitted). */}
          <div className="flex h-9 items-end gap-1.5">
            {funnel.map((f) => {
              const isPlaced = f.stage === "PLACED";
              const heightPct = funnelMax > 0 && f.count > 0 ? Math.max((f.count / funnelMax) * 100, 10) : 0;
              return (
                <div key={f.stage} className="h-full flex-1 self-end rounded-t-[3px] bg-[#eef1f6]">
                  <div
                    className={`w-full rounded-t-[3px] ${isPlaced ? "bg-good" : "bg-blue"}`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
              );
            })}
          </div>

          <div className="mt-4 grid grid-cols-3 gap-x-3 gap-y-3.5">
            {funnel.map((f) => {
              const meta = SUBMISSION_STAGE_META[f.stage];
              const Icon = meta?.icon ?? IconFileText;
              const isPlaced = f.stage === "PLACED";
              return (
                <div key={f.stage} className="flex items-start gap-2">
                  <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full ${isPlaced ? "bg-good-bg text-good" : "bg-blue-soft text-blue"}`}>
                    <Icon size={12} />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[10.5px] font-bold uppercase leading-tight tracking-[.2px] text-muted">
                      {meta?.label ?? f.stage}
                    </div>
                    <div className="text-[15px] font-bold leading-tight">
                      {f.count}
                      {f.conversionFromPrevious !== null && (
                        <span className="ml-1 text-[10.5px] font-semibold text-muted">
                          {f.conversionFromPrevious.toFixed(0)}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Panel>
  );
}

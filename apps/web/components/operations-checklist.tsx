"use client";

import Link from "next/link";
import { useOperationsChecklist } from "@/hooks/use-dashboard";
import { Panel } from "@/components/ui";
import { IconArrowRight, IconCheck } from "@/components/icons";

/**
 * This month's operations checklist. Items tick themselves from existing
 * payroll, revenue and expense records — there's nothing to check by hand.
 */
export function OperationsChecklistPanel() {
  const { data, isLoading } = useOperationsChecklist();

  // Hidden, like Top performers, when the role can't see any of the modules.
  if (data && data.total === 0) return null;

  const pct = data && data.total ? Math.round((data.completed / data.total) * 100) : 0;

  return (
    <Panel title="Monthly operations" subtitle={data?.label}>
      <div className="px-5 pb-5">
        {isLoading || !data ? (
          <p className="py-6 text-center text-muted">Loading…</p>
        ) : (
          <>
            <div className="mb-3">
              <div className="mb-1.5 flex items-baseline justify-between text-[12.5px]">
                <span className="font-semibold text-ink">{data.completed} of {data.total} complete</span>
                <span className="text-muted">{pct}%</span>
              </div>
              <div
                className="h-1.5 overflow-hidden rounded-full bg-[#edf0f4]"
                role="progressbar" aria-valuenow={data.completed} aria-valuemin={0} aria-valuemax={data.total}
              >
                <div className="h-full rounded-full bg-good transition-[width]" style={{ width: `${pct}%` }} />
              </div>
            </div>

            <ul className="grid gap-0.5">
              {data.items.map((item) => (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    className="group grid grid-cols-[22px_1fr_auto] items-center gap-3 rounded-[10px] px-2 py-2 no-underline transition-colors hover:bg-[#f5f8fc]"
                  >
                    {item.done ? (
                      <span className="grid h-[22px] w-[22px] place-items-center rounded-full bg-good text-white" aria-label="Done">
                        <IconCheck size={13} />
                      </span>
                    ) : (
                      <span className="h-[22px] w-[22px] rounded-full border-2 border-warn bg-warn-bg" aria-label="Outstanding" />
                    )}
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-ink">{item.label}</span>
                      <span className={`block text-[12px] ${item.done ? "text-muted" : "text-warn"}`}>{item.detail}</span>
                    </span>
                    <IconArrowRight size={14} className="text-muted opacity-0 transition-opacity group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Panel>
  );
}

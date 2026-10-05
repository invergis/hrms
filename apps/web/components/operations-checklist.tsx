"use client";

import Link from "next/link";
import { useOperationsChecklist } from "@/hooks/use-dashboard";
import { Panel } from "@/components/ui";
import { IconArrowRight, IconCheck } from "@/components/icons";

// Inline call to action for an outstanding item.
const ACTIONS: Record<string, string> = {
  timesheets: "Open timesheets",
  payrollRun: "Run payroll",
  payrollApproved: "Approve payroll",
  invoicesSent: "Invoice timesheets",
  paymentsReceived: "Review overdue",
  expensesApproved: "Review expenses",
};

/**
 * This month's operations checklist. Items tick themselves from existing
 * timesheet, payroll, invoice and expense records — there's nothing to check by hand.
 */
export function OperationsChecklistPanel() {
  const { data, isLoading } = useOperationsChecklist();

  // Hidden when the role can't see any of the modules behind it.
  if (data && data.total === 0) return null;

  const pct = data && data.total ? Math.round((data.completed / data.total) * 100) : 0;

  return (
    <Panel className="panel-flat" title="Monthly operations" subtitle={data?.label}>
      {isLoading || !data ? (
        <p className="py-6 text-center text-muted">Loading…</p>
      ) : (
        <>
          <div className="mb-2">
            <div className="mb-1.5 flex items-baseline justify-between text-[12px]">
              <span className="font-semibold text-ink">{data.completed} of {data.total} complete</span>
              <span className="tabular-nums text-muted">{pct}%</span>
            </div>
            <div
              className="h-1 overflow-hidden rounded-full bg-line"
              role="progressbar" aria-valuenow={data.completed} aria-valuemin={0} aria-valuemax={data.total}
            >
              <div className="h-full rounded-full bg-good" style={{ width: `${pct}%` }} />
            </div>
          </div>

          <ul className="divide-y divide-line">
            {data.items.map((item) => (
              <li key={item.key} className="grid grid-cols-[18px_1fr_auto] items-center gap-3 py-3">
                {item.done ? (
                  <span className="grid h-[18px] w-[18px] place-items-center rounded-full bg-good text-white" aria-label="Done">
                    <IconCheck size={11} />
                  </span>
                ) : (
                  <span className="h-[18px] w-[18px] rounded-full border-2 border-warn" aria-label="Outstanding" />
                )}
                <span className="min-w-0">
                  <span className={`block truncate text-[13px] font-medium ${item.done ? "text-muted" : "text-ink"}`}>{item.label}</span>
                  <span className={`block text-[12px] ${item.done ? "text-muted" : "text-warn"}`}>{item.detail}</span>
                </span>
                {!item.done && (
                  <Link href={item.href} className="btn-link inline-flex items-center gap-1 whitespace-nowrap text-[12px]">
                    {ACTIONS[item.key] ?? "Open"} <IconArrowRight size={12} />
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
}

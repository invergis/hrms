"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { Panel, EmptyRow } from "@/components/ui";
import { IconChevronDown } from "@/components/icons";
import { usePersonTimesheets, type PersonType, type TimesheetStatus } from "@/hooks/use-period-timesheets";
import { useCan } from "@/hooks/use-permissions";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);
const money2 = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n || 0);
const hrs = (n: number) => (Math.round(n * 100) / 100).toLocaleString("en-US");

const STATUS_STYLE: Record<TimesheetStatus, string> = {
  DRAFT: "status-neutral", SUBMITTED: "status-pending", APPROVED: "status-positive", REJECTED: "status-negative",
};

/**
 * Read-only monthly timesheet history for a profile: one row per month with
 * hours by type and amounts, expandable to the half-month periods beneath.
 * Entry and approval happen in the Timesheets module.
 */
export function PersonTimesheets({ type, id }: { type: PersonType; id: string }) {
  const { can } = useCan();
  const allowed = can("TIMESHEETS");
  const { data, isLoading } = usePersonTimesheets(type, allowed ? id : undefined);
  const [open, setOpen] = useState<Set<string>>(new Set());

  if (!allowed) return null;

  const toggle = (m: string) => setOpen((s) => { const n = new Set(s); n.has(m) ? n.delete(m) : n.add(m); return n; });

  return (
    <Panel
      title="Timesheets by month"
      subtitle="Semi-monthly entries added up by month. Entered and approved in the Timesheets module."
      action={<Link href="/timesheets" className="btn-link text-[13px]">Open Timesheets →</Link>}
      className="mb-5"
    >
      <div className="overflow-x-auto">
        <table className="data-table min-w-[820px]">
          <thead>
            <tr>
              <th>Month</th>
              <th className="text-right">Regular</th><th className="text-right">Overtime</th>
              <th className="text-right">PTO</th><th className="text-right">Holiday</th>
              <th className="text-right">Total hours</th>
              <th className="text-right">Billable</th><th className="text-right">Pay cost</th>
              <th className="text-right">Margin</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? <EmptyRow colSpan={9} message="Loading…" />
              : !data?.length ? <EmptyRow colSpan={9} message="No semi-monthly timesheets yet." />
              : data.map((m) => (
                <Fragment key={m.month}>
                  <tr className="cursor-pointer" onClick={() => toggle(m.month)}>
                    <td className="font-semibold">
                      <span className="inline-flex items-center gap-1.5">
                        <IconChevronDown size={14} className={`text-muted transition-transform ${open.has(m.month) ? "rotate-180" : ""}`} />
                        {m.label}
                      </span>
                    </td>
                    <td className="text-right tabular-nums">{hrs(m.totals.regularHours)}</td>
                    <td className="text-right tabular-nums">{hrs(m.totals.overtimeHours)}</td>
                    <td className="text-right tabular-nums">{hrs(m.totals.ptoHours)}</td>
                    <td className="text-right tabular-nums">{hrs(m.totals.holidayHours)}</td>
                    <td className="text-right font-semibold tabular-nums">{hrs(m.totals.totalHours)}</td>
                    <td className="text-right tabular-nums">{money(m.totals.billableAmount)}</td>
                    <td className="text-right tabular-nums">{money(m.totals.payCost)}</td>
                    <td className={`text-right font-semibold tabular-nums ${m.totals.margin < 0 ? "text-bad" : ""}`}>{money(m.totals.margin)}</td>
                  </tr>
                  {open.has(m.month) && m.timesheets.map((t) => (
                    <tr key={t.id} className="bg-sidebar/60 text-[13px]">
                      <td className="pl-10">
                        <div>{t.period.label}</div>
                        <div className="text-[11.5px] text-muted">
                          {t.vendorName} · {money2(t.billRate)} / {money2(t.payRate)}{" "}
                          <span className={STATUS_STYLE[t.status]}>{t.status.charAt(0) + t.status.slice(1).toLowerCase()}</span>
                          {t.invoice && (
                            <Link href={`/vendor-invoices/${t.invoice.id}`} className="ml-1.5 font-semibold text-link hover:underline">
                              {t.invoice.invoiceNumber}
                            </Link>
                          )}
                        </div>
                      </td>
                      <td className="text-right tabular-nums">{hrs(t.regularHours)}</td>
                      <td className="text-right tabular-nums">{hrs(t.overtimeHours)}</td>
                      <td className="text-right tabular-nums">{hrs(t.ptoHours)}</td>
                      <td className="text-right tabular-nums">{hrs(t.holidayHours)}</td>
                      <td className="text-right tabular-nums">{hrs(t.totals.totalHours)}</td>
                      <td className="text-right tabular-nums">{money(t.totals.billableAmount)}</td>
                      <td className="text-right tabular-nums">{money(t.totals.payCost)}</td>
                      <td className="text-right tabular-nums">{money(t.totals.margin)}</td>
                    </tr>
                  ))}
                </Fragment>
              ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

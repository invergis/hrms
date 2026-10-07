"use client";

import { useMemo, useState } from "react";
import { DialogShell, Field, formInput } from "@/components/ui";
import type { PeriodTimesheet } from "@/hooks/use-period-timesheets";
import { useCreateVendorInvoices, type CreateInvoicesResult } from "@/hooks/use-vendor-invoices";

const money2 = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n || 0);
const hrs = (n: number) => (Math.round(n * 100) / 100).toLocaleString("en-US");
const today = () => new Date().toISOString().slice(0, 10);
const monthLabel = (date: string) =>
  new Date(`${date.slice(0, 7)}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

/**
 * Confirms invoicing a selection of approved timesheets. Previews the
 * grouping the server applies — one invoice per vendor per month, one line per timesheet — so nothing is a surprise.
 */
export function CreateInvoicesDialog({ timesheets, onCancel, onCreated }: {
  timesheets: PeriodTimesheet[];
  onCancel: () => void;
  onCreated: (result: CreateInvoicesResult) => void;
}) {
  const create = useCreateVendorInvoices();
  const [issueDate, setIssueDate] = useState(today());
  const [termsDays, setTermsDays] = useState("");
  const [notes, setNotes] = useState("");

  const groups = useMemo(() => {
    const map = new Map<string, { vendor: string; period: string; sheets: PeriodTimesheet[] }>();
    for (const t of timesheets) {
      const key = `${t.vendorName.trim().toLowerCase()}|${t.periodStart.slice(0, 7)}`;
      if (!map.has(key)) map.set(key, { vendor: t.vendorName, period: monthLabel(t.periodStart), sheets: [] });
      map.get(key)!.sheets.push(t);
    }
    return [...map.values()].sort((a, b) => a.vendor.localeCompare(b.vendor) || a.period.localeCompare(b.period));
  }, [timesheets]);

  const total = timesheets.reduce((s, t) => s + t.totals.billableAmount, 0);

  function submit() {
    create.mutate(
      {
        timesheetIds: timesheets.map((t) => t.id),
        issueDate,
        ...(termsDays.trim() ? { termsDays: Number(termsDays) } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      },
      { onSuccess: onCreated },
    );
  }

  return (
    <DialogShell
      title={`Create ${groups.length} invoice${groups.length === 1 ? "" : "s"}`}
      onCancel={onCancel}
      wide
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button onClick={submit} disabled={create.isPending || !issueDate} className="btn-primary disabled:opacity-60">
            {create.isPending ? "Creating…" : `Create draft${groups.length === 1 ? "" : "s"} · ${money2(total)}`}
          </button>
        </>
      }
    >
      <p className="mb-4 text-[13px] text-[#526176]">
        One invoice per vendor per month. Regular and overtime hours are billed at each timesheet&apos;s bill rate;
        PTO and holiday aren&apos;t. Invoices start as drafts, and each line is recorded as W2 or C2C revenue.
      </p>

      {create.error && (
        <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2 text-[13px] font-semibold text-bad">{(create.error as Error).message}</div>
      )}

      <div className="mb-4 grid gap-3">
        {groups.map((g) => {
          const subtotal = g.sheets.reduce((s, t) => s + t.totals.billableAmount, 0);
          return (
            <div key={`${g.vendor}|${g.period}`} className="rounded-[8px] border border-line">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line bg-sidebar px-3 py-2">
                <span className="font-semibold text-ink">{g.vendor}</span>
                <span className="text-[12px] text-muted">{g.period} · <b className="text-ink tabular-nums">{money2(subtotal)}</b></span>
              </div>
              <ul className="divide-y divide-line text-[12.5px]">
                {g.sheets.map((t) => (
                  <li key={t.id} className="flex flex-wrap justify-between gap-2 px-3 py-1.5">
                    <span>{t.person.name} <span className="text-muted">· {t.person.type}</span></span>
                    <span className="tabular-nums text-muted">
                      {hrs(t.totals.billableHours)} h × {money2(t.billRate)} = <b className="text-ink">{money2(t.totals.billableAmount)}</b>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Issue date" required>
          <input type="date" className={formInput} value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
        </Field>
        <Field label="Payment terms (days)">
          <input
            type="number" min={0} max={365} className={formInput} value={termsDays}
            onChange={(e) => setTermsDays(e.target.value)} placeholder="Vendor's terms, else 30"
          />
        </Field>
        <Field label="Notes" span={2}>
          <input className={formInput} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Shown on the invoice" />
        </Field>
      </div>
    </DialogShell>
  );
}

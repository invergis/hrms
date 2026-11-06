"use client";

import { UnavailableBadge } from "@/components/joining-override";
import { beforeJoining, formatJoined, monthRule, OVERRIDE_ROLE } from "@/lib/joining-date";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { PageHeader, Panel, Avatar, EmptyRow, DialogShell, ConfirmDialog, formInput } from "@/components/ui";
import { PeriodTimesheetDialog, formFromTimesheet, toRequest, type TimesheetFormValues } from "@/components/period-timesheet-dialog";
import {
  useTimesheetGrid, useTimesheetList, useTimesheetVendors,
  useCreatePeriodTimesheet, useUpdatePeriodTimesheet, useDeletePeriodTimesheet,
  useSubmitPeriodTimesheets, useApprovePeriodTimesheets, useRejectPeriodTimesheet,
  type GridCell, type PeriodTimesheet, type TimesheetFilters, type TimesheetStatus, type Totals,
} from "@/hooks/use-period-timesheets";
import { buildPayload, PERIOD_TIMESHEET_PAYLOAD } from "@/lib/build-payload";
import { CreateInvoicesDialog } from "@/components/create-invoices-dialog";
import { useCan } from "@/hooks/use-permissions";
import { IconPlus, IconDownload, IconRefresh, IconSearch } from "@/components/icons";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);
const money2 = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n || 0);
const hrs = (n: number) => (Math.round(n * 100) / 100).toLocaleString("en-US");

const STATUS_STYLE: Record<TimesheetStatus, string> = {
  DRAFT: "status-neutral",
  SUBMITTED: "status-pending",
  APPROVED: "status-positive",
  REJECTED: "status-negative",
};
const STATUS_LABEL: Record<TimesheetStatus, string> = {
  DRAFT: "Draft", SUBMITTED: "Submitted", APPROVED: "Approved", REJECTED: "Rejected",
};
// Matches the API: anything can be edited until it's on a sent invoice, but
// only drafts and rejected timesheets can be deleted.
const isEditable = (t: PeriodTimesheet) => !t.invoice || t.invoice.status === "DRAFT";
const isDeletable = (t: PeriodTimesheet) => t.status === "DRAFT" || t.status === "REJECTED";
// Matches the API: drafts and submissions with hours can be approved.
const isApprovable = (t: PeriodTimesheet) => (t.status === "DRAFT" || t.status === "SUBMITTED") && t.totals.totalHours > 0;

type DialogState =
  | { mode: "add"; initial: Partial<TimesheetFormValues> }
  | { mode: "edit"; timesheet: PeriodTimesheet };

const thisMonth = () => new Date().toISOString().slice(0, 7);
const EMPTY_FILTERS: TimesheetFilters = { month: thisMonth(), personType: "", search: "", vendor: "", status: "", billing: "" };

export default function TimesheetsPage() {
  const { can, user } = useCan();
  const isAdmin = user?.role === OVERRIDE_ROLE;
  const canEdit = can("TIMESHEETS", "edit");
  const canDelete = can("TIMESHEETS", "delete");
  const canInvoice = can("INVOICES", "edit");

  const [view, setView] = useState<"grid" | "list">("grid");
  const [filters, setFilters] = useState<TimesheetFilters>(EMPTY_FILTERS);

  // Links can open a filtered view, e.g. the dashboard's "Invoice timesheets":
  // ?view=list&status=APPROVED&billing=unbilled. Read once on mount (rather
  // than useSearchParams) so the page stays statically renderable.
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get("view") === "list") setView("list");
    const status = p.get("status");
    const billing = p.get("billing");
    if (status || billing) {
      setFilters((f) => ({
        ...f,
        // Work from any month can be waiting to be invoiced, not just this one.
        ...(billing === "unbilled" ? { month: "" } : {}),
        ...(status && status in STATUS_LABEL ? { status: status as TimesheetStatus } : {}),
        ...(billing === "billed" || billing === "unbilled" ? { billing } : {}),
      }));
    }
  }, []);
  const setFilter = (k: keyof TimesheetFilters) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFilters((f) => ({ ...f, [k]: e.target.value }));
    setSelected(new Set());
  };

  const { data: grid, isLoading: gridLoading } = useTimesheetGrid(filters);
  const { data: list, isLoading: listLoading } = useTimesheetList(filters, view === "list");
  const { data: vendors } = useTimesheetVendors();

  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [rejectTarget, setRejectTarget] = useState<PeriodTimesheet | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PeriodTimesheet | null>(null);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [flash, setFlash] = useState<{ tone: "good" | "bad"; text: React.ReactNode } | null>(null);

  const create = useCreatePeriodTimesheet();
  const update = useUpdatePeriodTimesheet();
  const remove = useDeletePeriodTimesheet();
  const submit = useSubmitPeriodTimesheets();
  const approve = useApprovePeriodTimesheets();
  const reject = useRejectPeriodTimesheet();

  const items = list?.items ?? [];
  const totals: Totals | undefined = view === "list" ? list?.totals : grid?.totals;

  const missing = useMemo(
    () => grid ? { count: grid.missing[0]?.count ?? 0, label: grid.periods[0]?.label ?? "" } : null,
    [grid],
  );

  const closeDialog = () => { setDialog(null); create.reset(); update.reset(); };

  function save(values: TimesheetFormValues, andSubmit: boolean) {
    const data = buildPayload(toRequest(values, andSubmit), PERIOD_TIMESHEET_PAYLOAD);
    if (dialog?.mode === "edit") {
      update.mutate({ id: dialog.timesheet.id, data }, { onSuccess: closeDialog });
    } else {
      create.mutate(data, { onSuccess: closeDialog });
    }
  }

  function runBulk(kind: "submit" | "approve", ids: string[]) {
    const m = kind === "approve" ? approve : submit;
    m.mutate(ids, {
      onSuccess: (r: any) => {
        const done = r.approved ?? r.submitted ?? 0;
        const invoices: { id: string; invoiceNumber: string; vendorName: string }[] = r.invoices ?? [];
        setFlash({
          tone: "good",
          text: (
            <>
              {done} timesheet{done === 1 ? "" : "s"} {kind === "approve" ? "approved" : "submitted"}
              {invoices.length > 0 && <> · added to draft invoice{invoices.length === 1 ? "" : "s"}{" "}
                {invoices.map((c, i) => (
                  <span key={c.id}>
                    {i > 0 && ", "}
                    <Link href={`/vendor-invoices/${c.id}`} className="underline">{c.invoiceNumber}</Link> ({c.vendorName})
                  </span>
                ))}
              </>}
              {r.skipped > 0 && ` · ${r.skipped} skipped (${r.skippedNames.join(", ")})`}
            </>
          ),
        });
        setSelected(new Set());
      },
      onError: (e) => setFlash({ tone: "bad", text: (e as Error).message }),
    });
  }

  function addFor(personKey: string, periodStart: string) {
    setDialog({ mode: "add", initial: { personKey, month: periodStart.slice(0, 7) } });
  }

  function exportCsv() {
    const rows = view === "list" ? items : (grid?.rows ?? []).flatMap((r) => r.cells.flatMap((c) => c.timesheets));
    const header = ["Person", "Type", "Period", "Vendor", "Regular", "Overtime", "PTO", "Holiday", "Bill rate", "Pay rate", "Billable", "Pay cost", "Margin", "Status"];
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = rows.map((t) => [
      t.person.name, t.person.type, t.period.label, t.vendorName, t.regularHours, t.overtimeHours, t.ptoHours, t.holidayHours,
      t.billRate, t.payRate, t.totals.billableAmount, t.totals.payCost, t.totals.margin, STATUS_LABEL[t.status],
    ].map(esc).join(","));
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `timesheets-${filters.month || "all"}.csv`; a.click();
    URL.revokeObjectURL(url);
  }

  // Unapproved timesheets are selected to submit or approve; approved,
  // unbilled ones to invoice (approval drafts them automatically, so these are
  // mostly ones approved earlier). Invoiced timesheets are locked.
  const lockedFor = (t: PeriodTimesheet) => !isAdmin && beforeJoining(t.person.joinDate, t.periodEnd);
  const canSelect = (t: PeriodTimesheet) =>
    !t.invoice && !lockedFor(t) && (t.status === "APPROVED" ? canInvoice : canEdit);
  const selectable = items.filter(canSelect);
  const selectedItems = items.filter((t) => selected.has(t.id));
  const toInvoice = selectedItems.filter((t) => t.status === "APPROVED" && !t.invoice);
  const toApprove = selectedItems.filter((t) => t.status !== "APPROVED");
  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  return (
    <div>
      <PageHeader
        title="Timesheets"
        subtitle="Monthly hours for W2 employees and C2C consultants."
        actions={
          <>
            <button onClick={exportCsv} className="btn-secondary"><IconDownload /> Export CSV</button>
            {canEdit && (
              <button onClick={() => setDialog({ mode: "add", initial: { month: filters.month || thisMonth() } })} className="btn-primary">
                <IconPlus /> Add timesheet
              </button>
            )}
          </>
        }
      />

      <section className="metric-row md:grid-cols-3 xl:grid-cols-5">
        <Figure label="Hours" value={totals ? hrs(totals.totalHours) : "…"} note={totals ? `${hrs(totals.billableHours)} billable` : ""} />
        <Figure label="Billable" value={totals ? money(totals.billableAmount) : "…"} note="Regular + overtime at bill rate" />
        <Figure label="Pay cost" value={totals ? money(totals.payCost) : "…"} note="W2 estimate + C2C pass-through" />
        <Figure label="Margin" value={totals ? money(totals.margin) : "…"} tone={totals && totals.margin < 0 ? "bad" : undefined} note="Billable − pay cost" />
        <Figure
          label="Missing timesheets"
          value={missing ? String(missing.count) : "…"}
          tone={missing && missing.count > 0 ? "warn" : undefined}
          note={missing?.label ?? ""}
        />
      </section>

      <section className="filters">
        <input type="month" value={filters.month} onChange={setFilter("month")} className="input min-w-[150px]" aria-label="Month" />
        {filters.month ? (
          <button onClick={() => { setFilters((f) => ({ ...f, month: "" })); setSelected(new Set()); }} className="btn-link text-[12.5px]">
            All months
          </button>
        ) : (
          <span className="text-[12.5px] font-semibold text-muted">All months</span>
        )}
        <span className="relative flex min-w-[200px] flex-1 items-center sm:max-w-[260px]">
          <IconSearch className="pointer-events-none absolute left-3 text-muted" />
          <input value={filters.search} onChange={setFilter("search")} placeholder="Search person or code" className="input w-full pl-9" />
        </span>
        <select value={filters.personType} onChange={setFilter("personType")} className="input min-w-[130px]" aria-label="Person type">
          <option value="">W2 and C2C</option>
          <option value="W2">W2 only</option>
          <option value="C2C">C2C only</option>
        </select>
        <select value={filters.vendor} onChange={setFilter("vendor")} className="input min-w-[150px]" aria-label="Vendor">
          <option value="">All vendors</option>
          {vendors?.map((v) => <option key={v} value={v}>{v}</option>)}
        </select>
        <select value={filters.status} onChange={setFilter("status")} className="input min-w-[130px]" aria-label="Status">
          <option value="">All statuses</option>
          {(Object.keys(STATUS_LABEL) as TimesheetStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
        <select value={filters.billing} onChange={setFilter("billing")} className="input min-w-[130px]" aria-label="Billing">
          <option value="">Billed and unbilled</option>
          <option value="unbilled">Not invoiced</option>
          <option value="billed">Invoiced</option>
        </select>
        <button
          onClick={() => { setFilters(EMPTY_FILTERS); setSelected(new Set()); }}
          className="btn-link inline-flex items-center gap-1 px-1 text-[12.5px]"
        >
          <IconRefresh size={14} /> Reset
        </button>
      </section>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="segmented">
          <button onClick={() => setView("grid")} className={`segment ${view === "grid" ? "segment-active" : ""}`}>Monthly grid</button>
          <button onClick={() => setView("list")} className={`segment ${view === "list" ? "segment-active" : ""}`}>List</button>
        </div>
        {view === "list" && selectedItems.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12px] font-semibold text-muted">{selectedItems.length} selected</span>
            {canEdit && toApprove.length > 0 && (
              <>
                <button onClick={() => runBulk("submit", toApprove.map((t) => t.id))} disabled={submit.isPending} className="btn-secondary">
                  Submit selected
                </button>
                <button onClick={() => runBulk("approve", toApprove.map((t) => t.id))} disabled={approve.isPending} className={toInvoice.length ? "btn-secondary" : "btn-primary"}>
                  {approve.isPending ? "Approving…" : "Approve selected"}
                </button>
              </>
            )}
            {canInvoice && toInvoice.length > 0 && (
              <button onClick={() => setInvoiceOpen(true)} className="btn-primary">
                Create invoice{toInvoice.length === 1 ? "" : "s"} · {toInvoice.length}
              </button>
            )}
          </div>
        )}
        {view === "grid" && canInvoice && (
          <button
            onClick={() => { setView("list"); setFilters((f) => ({ ...f, month: "", status: "APPROVED", billing: "unbilled" })); setSelected(new Set()); }}
            className="btn-link text-[12.5px]"
          >
            Invoice approved timesheets →
          </button>
        )}
      </div>

      {flash && (
        <div className={`mb-4 flex items-start justify-between gap-3 rounded-lg px-3 py-2.5 text-[13px] font-semibold ${
          flash.tone === "good" ? "bg-good-bg text-good" : "bg-bad-bg text-bad"}`}>
          <span>{flash.text}</span>
          <button onClick={() => setFlash(null)} className="text-[16px] leading-none opacity-70 hover:opacity-100" aria-label="Dismiss">×</button>
        </div>
      )}

      {view === "grid" ? (
        <Panel
          title={grid?.label ?? "Monthly grid"}
          subtitle="One row per person. Empty cells are months with no timesheet yet."
        >
          <div className="overflow-x-auto">
            <table className="data-table min-w-[860px]">
              <thead>
                <tr>
                  <th>Person</th>
                  {(grid?.periods ?? []).map((p) => (
                    <th key={p.periodStart}>{p.label}</th>
                  ))}
                  <th className="text-right">Month hours</th>
                  <th className="text-right">Billable</th>
                  <th className="text-right">Pay cost</th>
                  <th className="text-right">Margin</th>
                </tr>
              </thead>
              <tbody>
                {gridLoading || !grid ? <EmptyRow colSpan={7} message="Loading…" />
                  : grid.rows.length === 0 ? <EmptyRow colSpan={7} message="No people or timesheets match your filters." />
                  : grid.rows.map((row) => (
                    <tr key={`${row.person.type}:${row.person.id}`}>
                      <td>
                        <PersonCell person={row.person} inactive={!row.active} />
                      </td>
                      {row.cells.map((cell, i) => (
                        <td key={cell.periodStart} className="align-top">
                          <GridCellView
                            cell={cell}
                            periodEnd={grid.periods[i].periodEnd}
                            joinDate={row.person.joinDate}
                            isAdmin={isAdmin}
                            active={row.active}
                            canEdit={canEdit}
                            approving={approve.isPending}
                            onAdd={() => addFor(`${row.person.type}:${row.person.id}`, cell.periodStart)}
                            onEdit={(t) => setDialog({ mode: "edit", timesheet: t })}
                            onApprove={(t) => runBulk("approve", [t.id])}
                          />
                        </td>
                      ))}
                      <td className="text-right font-semibold tabular-nums">{hrs(row.totals.totalHours)}</td>
                      <td className="text-right tabular-nums">{money(row.totals.billableAmount)}</td>
                      <td className="text-right tabular-nums">{money(row.totals.payCost)}</td>
                      <td className={`text-right font-semibold tabular-nums ${row.totals.margin < 0 ? "text-bad" : ""}`}>{money(row.totals.margin)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : (
        <Panel title="Timesheets" subtitle={list ? `${items.length} timesheet${items.length === 1 ? "" : "s"}` : "Loading…"}>
          <div className="overflow-x-auto">
            <table className="data-table min-w-[1180px]">
              <thead>
                <tr>
                  <th className="w-8 text-center">
                    {canEdit && (
                      <input
                        type="checkbox" aria-label="Select all"
                        checked={selectable.length > 0 && selectable.every((t) => selected.has(t.id))}
                        onChange={() => setSelected(selectable.every((t) => selected.has(t.id)) ? new Set() : new Set(selectable.map((t) => t.id)))}
                      />
                    )}
                  </th>
                  <th>Person</th><th>Period</th><th>Vendor</th>
                  <th className="text-right">Reg</th><th className="text-right">OT</th>
                  <th className="text-right">PTO</th><th className="text-right">Hol</th>
                  <th className="text-right">Bill / pay rate</th>
                  <th className="text-right">Billable</th><th className="text-right">Pay cost</th>
                  <th>Status</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {listLoading ? <EmptyRow colSpan={13} message="Loading…" />
                  : items.length === 0 ? <EmptyRow colSpan={13} message="No timesheets match your filters." />
                  : items.map((t) => (
                    <tr key={t.id} className={beforeJoining(t.person.joinDate, t.periodEnd) ? "bg-[#f6f8fc] text-muted" : ""}>
                      <td className="text-center">
                        {canSelect(t) && (
                          <input type="checkbox" checked={selected.has(t.id)} onChange={() => toggle(t.id)} aria-label={`Select ${t.person.name}`} />
                        )}
                      </td>
                      <td><PersonCell person={t.person} /></td>
                      <td className="whitespace-nowrap">{t.period.label}</td>
                      <td>{t.vendorName}</td>
                      <td className="text-right tabular-nums">{hrs(t.regularHours)}</td>
                      <td className="text-right tabular-nums">{hrs(t.overtimeHours)}</td>
                      <td className="text-right tabular-nums">{hrs(t.ptoHours)}</td>
                      <td className="text-right tabular-nums">{hrs(t.holidayHours)}</td>
                      <td className="whitespace-nowrap text-right tabular-nums text-muted">{money2(t.billRate)} / {money2(t.payRate)}</td>
                      <td className="text-right font-semibold tabular-nums">{money(t.totals.billableAmount)}</td>
                      <td className="text-right tabular-nums">{money(t.totals.payCost)}</td>
                      <td>
                        <span className={STATUS_STYLE[t.status]} title={t.rejectionReason ?? undefined}>{STATUS_LABEL[t.status]}</span>
                        <InvoiceTag invoice={t.invoice} />
                        {beforeJoining(t.person.joinDate, t.periodEnd) && <div className="mt-1"><UnavailableBadge /></div>}
                      </td>
                      <td>
                        {!lockedFor(t) && <div className="flex items-center gap-1.5">
                          {canEdit && isEditable(t) && (
                            <button onClick={() => setDialog({ mode: "edit", timesheet: t })} className="icon-btn">Edit</button>
                          )}
                          {canEdit && isApprovable(t) && (
                            <button onClick={() => runBulk("approve", [t.id])} disabled={approve.isPending} className="icon-btn-success">Approve</button>
                          )}
                          {canEdit && (!t.invoice || t.invoice.status === "DRAFT") && (t.status === "SUBMITTED" || t.status === "APPROVED") && (
                            <button onClick={() => setRejectTarget(t)} className="icon-btn">Reject</button>
                          )}
                          {canDelete && isDeletable(t) && (
                            <button onClick={() => setDeleteTarget(t)} className="icon-btn-danger">Delete</button>
                          )}
                        </div>}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <p className="mt-3 text-[12px] text-muted">
        Older C2C timesheets, used for employer payments, are on{" "}
        <Link href="/employees/c2c/timesheets" className="text-link hover:underline">C2C timesheets</Link>.
      </p>

      {dialog && (
        <PeriodTimesheetDialog
          editing={dialog.mode === "edit"}
          title={dialog.mode === "edit" ? `Edit timesheet · ${dialog.timesheet.person.name}` : "Add timesheet"}
          initial={dialog.mode === "edit" ? formFromTimesheet(dialog.timesheet) : dialog.initial}
          rejectionReason={dialog.mode === "edit" ? dialog.timesheet.rejectionReason : null}
          approved={dialog.mode === "edit" && dialog.timesheet.status === "APPROVED"}
          onCancel={closeDialog}
          onSave={save}
          isPending={create.isPending || update.isPending}
          error={(create.error as Error)?.message || (update.error as Error)?.message}
        />
      )}

      {rejectTarget && (
        <RejectDialog
          timesheet={rejectTarget}
          isPending={reject.isPending}
          error={(reject.error as Error)?.message}
          onCancel={() => { setRejectTarget(null); reject.reset(); }}
          onConfirm={(reason) => reject.mutate({ id: rejectTarget.id, reason }, { onSuccess: () => setRejectTarget(null) })}
        />
      )}

      {invoiceOpen && (
        <CreateInvoicesDialog
          timesheets={toInvoice}
          onCancel={() => setInvoiceOpen(false)}
          onCreated={(r) => {
            setInvoiceOpen(false);
            setSelected(new Set());
            setFlash({
              tone: "good",
              text: (
                <>
                  Added to {r.created.length} draft invoice{r.created.length === 1 ? "" : "s"}:{" "}
                  {r.created.map((c, i) => (
                    <span key={c.id}>
                      {i > 0 && ", "}
                      <Link href={`/vendor-invoices/${c.id}`} className="underline">{c.invoiceNumber}</Link> ({c.vendorName}, {money2(c.totalAmount)})
                    </span>
                  ))}
                  {r.skipped > 0 && ` · ${r.skipped} skipped (${r.skippedNames.join(", ")})`}
                </>
              ),
            });
          }}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete timesheet"
          message={`Delete ${deleteTarget.person.name}'s timesheet for ${deleteTarget.period.label} (${deleteTarget.vendorName})?`}
          isPending={remove.isPending}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => remove.mutate(deleteTarget.id, {
            onSuccess: () => setDeleteTarget(null),
            onError: (e) => { setDeleteTarget(null); setFlash({ tone: "bad", text: (e as Error).message }); },
          })}
        />
      )}
    </div>
  );
}

function Figure({ label, value, note, tone }: { label: string; value: string; note?: string; tone?: "bad" | "warn" }) {
  return (
    <div className="metric">
      <div className="min-w-0">
        <div className="metric-label">{label}</div>
        <div className={`metric-value ${tone === "bad" ? "text-bad" : tone === "warn" ? "text-warn" : ""}`}>{value}</div>
        {note && <div className="metric-note-neutral">{note}</div>}
      </div>
    </div>
  );
}

function InvoiceTag({ invoice }: { invoice: PeriodTimesheet["invoice"] }) {
  if (!invoice) return null;
  return (
    <Link
      href={`/vendor-invoices/${invoice.id}`}
      className="ml-1.5 whitespace-nowrap text-[11.5px] font-semibold text-link hover:underline"
      title="Billed on this vendor invoice"
    >
      {invoice.invoiceNumber}
    </Link>
  );
}

function PersonCell({ person, inactive }: { person: PeriodTimesheet["person"]; inactive?: boolean }) {
  const href = person.type === "W2" ? `/employees/${person.id}` : `/employees/c2c/${person.id}`;
  return (
    <Link href={href} className="flex items-center gap-2.5 whitespace-nowrap font-semibold text-ink hover:text-blue">
      <Avatar initials={person.initials} />
      <span className="min-w-0">
        <span className="block">{person.name}</span>
        <span className="block text-[11px] font-medium text-muted">
          {person.type} · {person.code}{inactive ? " · inactive" : ""}
        </span>
      </span>
    </Link>
  );
}

function GridCellView({ cell, periodEnd, joinDate, isAdmin, active, canEdit: canEditRole, approving, onAdd, onEdit, onApprove }: {
  cell: GridCell; periodEnd: string; joinDate?: string | null; isAdmin: boolean; active: boolean; canEdit: boolean; approving: boolean;
  onAdd: () => void; onEdit: (t: PeriodTimesheet) => void; onApprove: (t: PeriodTimesheet) => void;
}) {
  const started = cell.periodStart <= new Date().toISOString().slice(0, 10);
  const locked = beforeJoining(joinDate, periodEnd);
  // Only an Administrator can act on what's in a locked period.
  const canEdit = canEditRole && (!locked || isAdmin);
  if (cell.timesheets.length === 0) {
    if (locked) return <UnavailableBadge />;
    if (!started) return <span className="text-[12px] text-muted">Not started</span>;
    if (!active) return <span className="text-muted">—</span>;
    const from = monthRule(joinDate, cell.periodStart.slice(0, 7));
    return (
      <div className="grid justify-items-start gap-1">
        {canEdit ? (
          <button onClick={onAdd} className="status-pending cursor-pointer border-0 hover:underline" title={`Add for period ending ${periodEnd}`}>
            Missing · Add
          </button>
        ) : <span className="status-pending">Missing</span>}
        {from.kind === "partial" && <span className="text-[11px] text-muted">From {formatJoined(from.joinDate)}</span>}
      </div>
    );
  }
  return (
    <div className={`grid gap-1.5 ${locked ? "opacity-70" : ""}`}>
      {locked && <UnavailableBadge />}
      {cell.timesheets.map((t) => {
        const editable = canEdit && isEditable(t);
        const body = (
          <>
            <span className="font-semibold tabular-nums text-ink">{hrs(t.totals.totalHours)} h</span>
            <span className={STATUS_STYLE[t.status]}>{STATUS_LABEL[t.status]}</span>
            <span className="block w-full truncate text-[11px] text-muted">
              {t.vendorName}{t.invoice ? ` · ${t.invoice.invoiceNumber}` : ""}
            </span>
          </>
        );
        const approvable = canEdit && isApprovable(t);
        return (
          <div key={t.id} className="grid max-w-[220px] justify-items-start gap-1">
            {editable ? (
              <button
                onClick={() => onEdit(t)}
                className="flex w-full flex-wrap items-center gap-x-2 rounded-[6px] border-0 bg-transparent p-0 text-left hover:opacity-80"
                title={t.rejectionReason ? `Rejected: ${t.rejectionReason}` : "Edit"}
              >
                {body}
              </button>
            ) : (
              <div className="flex w-full flex-wrap items-center gap-x-2">{body}</div>
            )}
            {approvable && (
              <button onClick={() => onApprove(t)} disabled={approving} className="icon-btn-success">Approve</button>
            )}
          </div>
        );
      })}
    </div>
  );
}

function RejectDialog({ timesheet, onCancel, onConfirm, isPending, error }: {
  timesheet: PeriodTimesheet; onCancel: () => void; onConfirm: (reason: string) => void; isPending?: boolean; error?: string;
}) {
  const [reason, setReason] = useState("");
  return (
    <DialogShell
      title="Reject timesheet"
      onCancel={onCancel}
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button onClick={() => onConfirm(reason)} disabled={isPending || !reason.trim()} className="btn-danger">
            {isPending ? "Rejecting…" : "Reject"}
          </button>
        </>
      }
    >
      <p className="mb-3 text-[13px] text-[#526176]">
        {timesheet.person.name} · {timesheet.period.label} · {timesheet.vendorName}. It goes back for correction and can be edited and resubmitted.
        {timesheet.invoice && <> It will also be taken off draft invoice {timesheet.invoice.invoiceNumber}.</>}
      </p>
      {error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2 text-[13px] font-semibold text-bad">{error}</div>}
      <label className="field-label">
        Reason
        <textarea className={`${formInput} min-h-[80px]`} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="What needs correcting?" />
      </label>
    </DialogShell>
  );
}

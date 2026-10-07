"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ConfirmDialog, PageHeader, TableFoot } from "@/components/ui";
import { IconDownload, IconPlus, IconSearch, IconX, IconReceipt } from "@/components/icons";
import { useDeleteVendorInvoice, useVendorInvoices, type VendorInvoiceRow } from "@/hooks/use-vendor-invoices";
import { useCan } from "@/hooks/use-permissions";
import { PaymentDialog, date, money, money2, vendorHref } from "@/components/vendor-invoice-ui";
import { VendorInvoiceReports } from "@/components/vendor-invoice-reports";
import {
  ColumnsMenu, FollowUpHints, MarkPaidDialog, Menu, PromiseDialog, ReminderDialog, StatusBadge, SummaryCard, dueHint,
} from "@/components/receivables";
import {
  EMPTY_FILTERS, SORTS, applyFilters, followUp, isFiltered, isOpen, needsAttention, sortInvoices, summarize, todayIso, vendorKey,
  type FollowUpKind, type QuickFilter, type ReceivableFilters, type SortKey,
} from "@/lib/receivables";

const PAGE_SIZE = 25;

const QUICK: { value: QuickFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "open", label: "Outstanding" },
  { value: "overdue", label: "Overdue only" },
  { value: "draft", label: "Drafts" },
  { value: "paid", label: "Paid" },
];

const STATUS_OPTIONS: { value: FollowUpKind; label: string }[] = [
  { value: "draft", label: "Draft" },
  { value: "sent", label: "Sent" },
  { value: "due-today", label: "Due today" },
  { value: "due-soon", label: "Due soon" },
  { value: "overdue", label: "Overdue" },
  { value: "partial", label: "Partially paid" },
  { value: "paid", label: "Paid" },
];

type Column = "vendor" | "period" | "issue" | "due" | "status" | "amount";
const COLUMNS: { key: Column; label: string }[] = [
  { key: "vendor", label: "Vendor" },
  { key: "period", label: "Period worked" },
  { key: "issue", label: "Issue date" },
  { key: "due", label: "Due date" },
  { key: "status", label: "Status" },
  { key: "amount", label: "Amount" },
];
const DEFAULT_COLUMNS: Column[] = ["vendor", "issue", "due", "status", "amount"];
const COLUMNS_KEY = "receivables.columns";

/** Waits for typing to pause before searching. */
function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

export default function VendorInvoicesPage() {
  const [tab, setTab] = useState<"receivables" | "reports">("receivables");
  const [initialQuick, setInitialQuick] = useState<QuickFilter | null>(null);

  // Links can open a view: the dashboard's ?status=OVERDUE, or ?tab=reports.
  // Read once on mount so the page stays statically renderable.
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get("tab") === "reports") setTab("reports");
    if (p.get("status") === "OVERDUE") setInitialQuick("overdue");
  }, []);

  return (
    <div>
      <div className="tabs" role="tablist" aria-label="Invoices">
        {(["receivables", "reports"] as const).map((t) => (
          <button
            key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={`tab ${tab === t ? "tab-active" : "tab-idle"}`}
          >
            {t === "receivables" ? "Receivables" : "Reports"}
          </button>
        ))}
      </div>
      {tab === "receivables"
        ? <Receivables initialQuick={initialQuick} onReports={() => setTab("reports")} />
        : (
          <>
            <PageHeader title="Invoice reports" subtitle="Invoices by month worked, person and vendor." />
            <VendorInvoiceReports />
          </>
        )}
    </div>
  );
}

function Receivables({ initialQuick, onReports }: { initialQuick: QuickFilter | null; onReports: () => void }) {
  const router = useRouter();
  const { can } = useCan();
  const canEdit = can("INVOICES", "edit");
  const canDelete = can("INVOICES", "delete");
  const today = todayIso();

  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim());
  const [filters, setFilters] = useState<ReceivableFilters>(EMPTY_FILTERS);
  const [sort, setSort] = useState<SortKey>("overdue-desc");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [columns, setColumns] = useState<Set<Column>>(new Set(DEFAULT_COLUMNS));
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [flash, setFlash] = useState("");

  const [paying, setPaying] = useState<VendorInvoiceRow | null>(null);
  const [promising, setPromising] = useState<VendorInvoiceRow | null>(null);
  const [reminding, setReminding] = useState<VendorInvoiceRow[] | null>(null);
  const [markingPaid, setMarkingPaid] = useState<VendorInvoiceRow[] | null>(null);
  const [deleting, setDeleting] = useState<VendorInvoiceRow[] | null>(null);
  const deleteInvoice = useDeleteVendorInvoice();

  useEffect(() => { if (initialQuick) setFilters((f) => ({ ...f, quick: initialQuick })); }, [initialQuick]);

  // Column choice is a per-viewer convenience; the page works without it.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(COLUMNS_KEY) ?? "null");
      if (Array.isArray(saved)) setColumns(new Set(saved.filter((c) => COLUMNS.some((x) => x.key === c))));
    } catch { /* storage unavailable */ }
  }, []);
  const saveColumns = (next: Set<Column>) => {
    setColumns(next);
    try { localStorage.setItem(COLUMNS_KEY, JSON.stringify([...next])); } catch { /* storage unavailable */ }
  };

  // Everything for the summary; the searched list for the table. Same query
  // (and cache entry) when there's no search.
  const { data: all, isLoading: allLoading } = useVendorInvoices({});
  const { data: searched, isLoading: searchLoading } = useVendorInvoices(q ? { search: q } : {});
  const invoices = all ?? [];
  const summary = useMemo(() => summarize(invoices, today), [invoices, today]);
  const attention = useMemo(() => needsAttention(invoices, today), [invoices, today]);
  const vendors = useMemo(() => {
    const m = new Map<string, string>();
    for (const i of invoices) if (!m.has(vendorKey(i.vendorName))) m.set(vendorKey(i.vendorName), i.vendorName);
    return [...m.values()].sort((a, b) => a.localeCompare(b));
  }, [invoices]);

  const rows = useMemo(
    () => sortInvoices(applyFilters(searched ?? [], filters, today), sort),
    [searched, filters, sort, today],
  );
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const selectedRows = rows.filter((r) => selected.has(r.id));
  const overdueOpen = invoices.filter((i) => isOpen(i) && followUp(i, today).kind === "overdue");

  const resetPaging = () => { setPage(1); setSelected(new Set()); };
  useEffect(resetPaging, [q]);
  const setFilter = <K extends keyof ReceivableFilters>(k: K, v: ReceivableFilters[K]) => { setFilters((f) => ({ ...f, [k]: v })); resetPaging(); };
  const clearAll = () => { setFilters(EMPTY_FILTERS); setSearch(""); resetPaging(); };
  const advancedCount = [filters.status, filters.vendor, filters.from || filters.to, filters.minAmount || filters.maxAmount].filter(Boolean).length;

  function toggle(id: string) {
    setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }
  const allOnPage = pageRows.length > 0 && pageRows.every((r) => selected.has(r.id));

  function exportCsv(list: VendorInvoiceRow[], name: string) {
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const out = [
      ["Invoice", "Vendor", "Period worked", "Issue date", "Due date", "Status", "Amount", "Received", "Balance due", "Promised", "Reminders", "Last reminder"],
      ...list.map((i) => [
        i.invoiceNumber, i.vendorName, i.periodLabel, i.issueDate, i.dueDate, followUp(i, today).label,
        i.totalAmount, i.amountReceived, i.outstandingAmount, i.promiseDate ?? "", i.reminderCount, i.lastReminderAt?.slice(0, 10) ?? "",
      ]),
    ];
    const url = URL.createObjectURL(new Blob([out.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url; a.download = `${name}-${today}.csv`; a.click();
    URL.revokeObjectURL(url);
  }

  async function deleteDrafts(list: VendorInvoiceRow[]) {
    for (const i of list) await deleteInvoice.mutateAsync(i.id);
    setDeleting(null); setSelected(new Set());
    setFlash(`Deleted ${list.length} draft invoice${list.length === 1 ? "" : "s"}. Their timesheets can be invoiced again.`);
  }

  const rowActions = (i: VendorInvoiceRow) => [
    { label: "Open invoice", onSelect: () => router.push(`/vendor-invoices/${i.id}`) },
    canEdit && isOpen(i) && { label: "Record payment", onSelect: () => setPaying(i) },
    canEdit && isOpen(i) && { label: "Send reminder", onSelect: () => setReminding([i]) },
    canEdit && isOpen(i) && { label: i.promiseDate ? "Change promise date" : "Add promise date", onSelect: () => setPromising(i) },
    { label: "View vendor", onSelect: () => router.push(vendorHref(i.vendorName)) },
    canDelete && i.status === "DRAFT" && { label: "Delete draft", danger: true, onSelect: () => setDeleting([i]) },
  ];

  const selectedDraftsOnly = selectedRows.length > 0 && selectedRows.every((r) => r.status === "DRAFT");
  const selectedOpen = selectedRows.filter(isOpen);
  const show = (c: Column) => columns.has(c);
  const loading = allLoading || searchLoading;
  const s = summary;
  const dtp = s.daysToPay;
  const dtpDelta = dtp.average !== null && dtp.previous !== null ? dtp.average - dtp.previous : null;

  return (
    <>
      <PageHeader
        title="Invoices"
        subtitle="Track outstanding vendor invoices and follow up on overdue payments."
        actions={
          <>
            <button onClick={() => exportCsv(rows, "invoices")} disabled={!rows.length} className="btn-secondary"><IconDownload /> Export</button>
            {canEdit && (
              <button
                onClick={() => setReminding(overdueOpen)} disabled={!overdueOpen.length} className="btn-secondary"
                title={overdueOpen.length ? `Remind vendors about ${overdueOpen.length} overdue invoice(s)` : "No overdue invoices"}
              >
                Send reminders
              </button>
            )}
            <Menu
              label="More actions" icon="chevron"
              items={[
                { label: "Invoice reports", onSelect: onReports },
                { label: "Print this list", onSelect: () => window.print() },
                { label: "Export everything", onSelect: () => exportCsv(invoices, "all-invoices"), disabled: !invoices.length },
              ]}
            />
            {canEdit && (
              <Link href="/timesheets?view=list&status=APPROVED&billing=unbilled" className="btn-primary">
                <IconPlus /> Create invoice
              </Link>
            )}
          </>
        }
      />

      {/* Global search */}
      <label className="relative mb-5 flex max-w-[560px] items-center">
        <span className="sr-only">Search invoices</span>
        <IconSearch className="pointer-events-none absolute left-3.5 text-muted" />
        <input
          type="search" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search invoice number, vendor or person billed"
          className="input h-11 w-full pl-10 text-[14px]"
        />
      </label>

      {/* Receivables summary */}
      <section aria-label="Receivables summary" className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Total outstanding" value={allLoading ? "…" : money(s.outstanding.amount)}
          detail={`${s.outstanding.count} open invoice${s.outstanding.count === 1 ? "" : "s"} · ${s.outstanding.vendors} vendor${s.outstanding.vendors === 1 ? "" : "s"}`}
          comparison={s.drafts.count ? `${money(s.drafts.amount)} more in ${s.drafts.count} draft${s.drafts.count === 1 ? "" : "s"}, not sent` : "No drafts waiting to be sent"}
        />
        <SummaryCard
          label="Overdue" value={allLoading ? "…" : money(s.overdue.amount)} tone={s.overdue.count ? "bad" : undefined}
          detail={s.overdue.count ? `${s.overdue.count} invoice${s.overdue.count === 1 ? "" : "s"} overdue` : "Nothing overdue"}
          comparison={s.overdue.count ? `${Math.round(s.overdue.share * 100)}% of outstanding${s.overdue.attentionCount ? ` · ${s.overdue.attentionCount} over ${30} days` : ""}` : "All open invoices are within terms"}
          comparisonTone={s.overdue.count ? "warn" : "good"}
        />
        <SummaryCard
          label="Due this week" value={allLoading ? "…" : money(s.dueThisWeek.amount)}
          detail={`${s.dueThisWeek.count} invoice${s.dueThisWeek.count === 1 ? "" : "s"} in the next 7 days`}
          comparison={`${money(s.due30.amount)} due in 30 days · ${s.due30.count} invoice${s.due30.count === 1 ? "" : "s"}`}
        />
        <SummaryCard
          label="Average days to payment" value={allLoading ? "…" : dtp.average === null ? "—" : `${dtp.average} days`}
          detail={dtp.count ? `From ${dtp.count} invoice${dtp.count === 1 ? "" : "s"} paid in the last 90 days` : "No invoices paid in the last 90 days"}
          comparison={dtpDelta === null ? undefined : dtpDelta === 0 ? "Same as the 90 days before"
            : `${Math.abs(dtpDelta)} day${Math.abs(dtpDelta) === 1 ? "" : "s"} ${dtpDelta < 0 ? "faster" : "slower"} than the 90 days before`}
          comparisonTone={dtpDelta === null || dtpDelta === 0 ? undefined : dtpDelta < 0 ? "good" : "warn"}
        />
      </section>

      {/* Needs attention */}
      {attention.length > 0 && (
        <section aria-labelledby="attention-title" className="mb-5 rounded-[10px] border border-[#F3D9B5] bg-[#FFFBF4] px-4 py-3.5 sm:px-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 id="attention-title" className="m-0 text-[14px] font-semibold text-ink">
              Needs attention <span className="font-normal text-[#526176]">· {attention.length} invoice{attention.length === 1 ? "" : "s"} overdue by more than 30 days</span>
            </h2>
            <div className="flex gap-2">
              {canEdit && <button onClick={() => setReminding(attention)} className="btn-secondary h-8 py-1 text-[12.5px]">Remind all</button>}
              <button onClick={() => { setFilters({ ...EMPTY_FILTERS, quick: "overdue" }); setSort("overdue-desc"); resetPaging(); }} className="btn-link text-[12.5px]">
                View all overdue
              </button>
            </div>
          </div>
          <ul className="m-0 list-none divide-y divide-[#F3E6D2] p-0">
            {attention.slice(0, 4).map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2 text-[13px]">
                <Link href={`/vendor-invoices/${i.id}`} className="font-mono text-[12.5px] font-semibold text-link hover:underline">{i.invoiceNumber}</Link>
                <span className="min-w-[120px] flex-1 truncate text-ink">{i.vendorName}</span>
                <StatusBadge inv={i} today={today} />
                <span className="text-[12px] text-muted">
                  {i.lastReminderAt ? `Last reminded ${date(i.lastReminderAt)}` : "Not reminded yet"}
                  {i.promiseDate ? ` · promised ${date(i.promiseDate)}` : ""}
                </span>
                <span className="ml-auto font-semibold tabular-nums text-ink">{money2(i.outstandingAmount)}</span>
                {canEdit && <button onClick={() => setReminding([i])} className="icon-btn">Remind</button>}
              </li>
            ))}
          </ul>
          {attention.length > 4 && <div className="mt-1 text-[12px] text-muted">and {attention.length - 4} more</div>}
        </section>
      )}

      {flash && (
        <div role="status" className="mb-4 flex items-center justify-between gap-3 rounded-[10px] bg-good-bg px-4 py-2.5 text-[13px] font-semibold text-[#146B52]">
          <span>{flash}</span>
          <button onClick={() => setFlash("")} aria-label="Dismiss" className="cursor-pointer border-0 bg-transparent text-[#146B52]"><IconX size={15} /></button>
        </div>
      )}

      <section className="panel shadow-[0_1px_2px_rgba(22,35,58,.04)]" aria-busy={loading}>
        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2.5 border-b border-line px-4 py-3 sm:px-5">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick filter">
            {QUICK.map((f) => (
              <button
                key={f.value} aria-pressed={filters.quick === f.value} onClick={() => setFilter("quick", f.value)}
                className={`chip ${filters.quick === f.value ? "chip-active" : ""}`}
              >
                {f.label}
                {f.value === "overdue" && s.overdue.count > 0 && <span className="chip-count">{s.overdue.count}</span>}
              </button>
            ))}
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <button
              aria-expanded={showMoreFilters} onClick={() => setShowMoreFilters((v) => !v)}
              className={`btn-secondary h-9 ${advancedCount ? "border-blue text-blue-dark" : ""}`}
            >
              Filters{advancedCount ? ` · ${advancedCount}` : ""}
            </button>
            <select value={sort} onChange={(e) => { setSort(e.target.value as SortKey); setPage(1); }} className="input" aria-label="Sort by">
              {SORTS.map((o) => <option key={o.value} value={o.value}>Sort: {o.label}</option>)}
            </select>
            <ColumnsMenu columns={COLUMNS} visible={columns} onChange={saveColumns} />
          </div>

          {showMoreFilters && (
            <div className="grid w-full gap-3 pt-1 sm:grid-cols-2 lg:grid-cols-4">
              <label className="field-label">
                Status
                <select value={filters.status} onChange={(e) => setFilter("status", e.target.value as ReceivableFilters["status"])} className="input w-full">
                  <option value="">Any status</option>
                  {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </label>
              <label className="field-label">
                Vendor
                <select value={filters.vendor} onChange={(e) => setFilter("vendor", e.target.value)} className="input w-full">
                  <option value="">All vendors</option>
                  {vendors.map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
              </label>
              <fieldset className="field-label m-0 border-0 p-0">
                <legend className="mb-[5px] p-0">Issued between</legend>
                <div className="flex items-center gap-1.5">
                  <input type="date" value={filters.from} onChange={(e) => setFilter("from", e.target.value)} className="input min-w-0 flex-1" aria-label="Issued from" />
                  <span className="text-muted">–</span>
                  <input type="date" value={filters.to} onChange={(e) => setFilter("to", e.target.value)} className="input min-w-0 flex-1" aria-label="Issued to" />
                </div>
              </fieldset>
              <fieldset className="field-label m-0 border-0 p-0">
                <legend className="mb-[5px] p-0">Balance due</legend>
                <div className="flex items-center gap-1.5">
                  <input type="number" min={0} inputMode="decimal" value={filters.minAmount} onChange={(e) => setFilter("minAmount", e.target.value)} placeholder="Min $" className="input min-w-0 flex-1" aria-label="Minimum balance" />
                  <span className="text-muted">–</span>
                  <input type="number" min={0} inputMode="decimal" value={filters.maxAmount} onChange={(e) => setFilter("maxAmount", e.target.value)} placeholder="Max $" className="input min-w-0 flex-1" aria-label="Maximum balance" />
                </div>
              </fieldset>
            </div>
          )}
          {(isFiltered(filters) || q) && (
            <button onClick={clearAll} className="btn-link inline-flex items-center gap-1 text-[12.5px]"><IconX size={13} /> Clear filters</button>
          )}
        </div>

        {/* Bulk actions */}
        {selectedRows.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5 border-b border-[#cfe0f3] bg-blue-soft px-4 py-2.5 text-[13px] sm:px-5" role="region" aria-label="Bulk actions">
            <span className="font-semibold text-blue-dark">{selectedRows.length} selected</span>
            {canEdit && <button onClick={() => setReminding(selectedRows)} disabled={!selectedOpen.length} className="icon-btn">Send reminder</button>}
            {canEdit && <button onClick={() => setMarkingPaid(selectedOpen)} disabled={!selectedOpen.length} className="icon-btn">Mark as paid</button>}
            <button onClick={() => exportCsv(selectedRows, "selected-invoices")} className="icon-btn">Export selected</button>
            {canDelete && selectedDraftsOnly && <button onClick={() => setDeleting(selectedRows)} className="icon-btn-danger">Delete drafts</button>}
            <button onClick={() => setSelected(new Set())} className="btn-link ml-auto text-[12.5px]">Clear selection</button>
          </div>
        )}

        {loading ? (
          <LoadingRows />
        ) : rows.length === 0 ? (
          <EmptyState
            kind={!invoices.length ? "none" : q && !isFiltered(filters) ? "search" : filters.quick === "overdue" && !advancedCount && !q ? "no-overdue" : "filtered"}
            query={q} canCreate={canEdit} onClear={clearAll}
          />
        ) : (
          <>
            {/* Tablet and desktop */}
            <div className="hidden max-h-[calc(100vh-180px)] overflow-auto md:block">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="w-10 !pr-0">
                      <input
                        type="checkbox" aria-label="Select all on this page" checked={allOnPage}
                        onChange={() => setSelected((sel) => {
                          const n = new Set(sel);
                          pageRows.forEach((r) => (allOnPage ? n.delete(r.id) : n.add(r.id)));
                          return n;
                        })}
                      />
                    </th>
                    <th>Invoice</th>
                    {show("vendor") && <th>Vendor</th>}
                    {show("period") && <th className="hidden lg:table-cell">Period</th>}
                    {show("issue") && <th className="hidden lg:table-cell">Issued</th>}
                    {show("due") && <th>Due</th>}
                    {show("status") && <th>Status</th>}
                    {show("amount") && <th className="hidden text-right lg:table-cell">Amount</th>}
                    <th className="text-right">Balance due</th>
                    <th className="w-12"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((i) => (
                    <tr key={i.id} className={selected.has(i.id) ? "bg-blue-soft/50" : ""}>
                      <td className="!pr-0">
                        <input type="checkbox" checked={selected.has(i.id)} onChange={() => toggle(i.id)} aria-label={`Select ${i.invoiceNumber}`} />
                      </td>
                      <td className="whitespace-nowrap py-3.5">
                        <Link href={`/vendor-invoices/${i.id}`} className="font-mono text-[13px] font-semibold text-link hover:underline">{i.invoiceNumber}</Link>
                        {!show("vendor") && <FollowUpHints inv={i} today={today} />}
                      </td>
                      {show("vendor") && (
                        <td className="max-w-[280px]">
                          <div className="truncate font-medium text-ink">{i.vendorName}</div>
                          <FollowUpHints inv={i} today={today} />
                        </td>
                      )}
                      {show("period") && <td className="hidden whitespace-nowrap text-[#526176] lg:table-cell">{i.periodLabel}</td>}
                      {show("issue") && <td className="hidden whitespace-nowrap tabular-nums text-[#526176] lg:table-cell">{date(i.issueDate)}</td>}
                      {show("due") && (
                        <td className="whitespace-nowrap tabular-nums">
                          <div className="text-ink">{date(i.dueDate)}</div>
                          {dueHint(i, today) && <div className="text-[11.5px] text-muted">{dueHint(i, today)}</div>}
                        </td>
                      )}
                      {show("status") && <td><StatusBadge inv={i} today={today} /></td>}
                      {show("amount") && <td className="hidden text-right tabular-nums text-[#526176] lg:table-cell">{money2(i.totalAmount)}</td>}
                      <td className={`text-right font-semibold tabular-nums ${i.outstandingAmount > 0 && i.status !== "DRAFT" ? "text-ink" : "text-muted"}`}>
                        {i.status === "DRAFT" ? <span className="font-normal">Not sent</span> : money2(i.outstandingAmount)}
                      </td>
                      <td className="text-right"><Menu label="" icon="more" items={rowActions(i)} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Phones: one card per invoice */}
            <ul className="m-0 list-none divide-y divide-line p-0 md:hidden">
              {pageRows.map((i) => (
                <li key={i.id} className="flex gap-3 px-4 py-3.5">
                  <input type="checkbox" className="mt-1" checked={selected.has(i.id)} onChange={() => toggle(i.id)} aria-label={`Select ${i.invoiceNumber}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link href={`/vendor-invoices/${i.id}`} className="font-mono text-[13px] font-semibold text-link">{i.invoiceNumber}</Link>
                        <div className="truncate text-[13px] font-medium text-ink">{i.vendorName}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold tabular-nums text-ink">{i.status === "DRAFT" ? money2(i.totalAmount) : money2(i.outstandingAmount)}</div>
                        <div className="text-[11.5px] text-muted">{i.status === "DRAFT" ? "draft total" : "balance due"}</div>
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px] text-muted">
                      <StatusBadge inv={i} today={today} />
                      <span>Due {date(i.dueDate)}</span>
                    </div>
                    <FollowUpHints inv={i} today={today} />
                  </div>
                  <Menu label="" icon="more" items={rowActions(i)} />
                </li>
              ))}
            </ul>

            <TableFoot
              showing={pageRows.length} total={rows.length} page={page} totalPages={totalPages} label="invoices"
              onPrev={() => setPage((p) => p - 1)} onNext={() => setPage((p) => p + 1)}
            />
          </>
        )}
      </section>

      {paying && <PaymentDialog inv={paying} onClose={() => setPaying(null)} />}
      {promising && <PromiseDialog inv={promising} onClose={() => setPromising(null)} />}
      {reminding && <ReminderDialog invoices={reminding} onClose={() => { setReminding(null); setSelected(new Set()); }} />}
      {markingPaid && (
        <MarkPaidDialog
          invoices={markingPaid} onClose={() => setMarkingPaid(null)}
          onDone={(n) => { setMarkingPaid(null); setSelected(new Set()); setFlash(`Recorded full payment on ${n} invoice${n === 1 ? "" : "s"}.`); }}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={`Delete ${deleting.length === 1 ? `draft ${deleting[0].invoiceNumber}` : `${deleting.length} drafts`}`}
          message="The draft and its revenue records are removed, and its timesheets can be invoiced again. Sent invoices can't be deleted."
          isPending={deleteInvoice.isPending}
          onCancel={() => setDeleting(null)}
          onConfirm={() => deleteDrafts(deleting)}
        />
      )}
    </>
  );
}

function EmptyState({ kind, query, canCreate, onClear }: {
  kind: "none" | "search" | "no-overdue" | "filtered"; query: string; canCreate: boolean; onClear: () => void;
}) {
  const content = {
    none: {
      title: "No invoices yet",
      text: "Approved timesheets are added to draft invoices automatically, one per vendor per month. Review a draft and send it to start tracking payment.",
      action: canCreate ? <Link href="/timesheets?view=list&status=APPROVED&billing=unbilled" className="btn-primary"><IconPlus /> Create invoice</Link> : null,
    },
    search: {
      title: `No invoices match “${query}”`,
      text: "Try an invoice number like VI-1004, a vendor, or the name of someone billed.",
      action: <button onClick={onClear} className="btn-secondary">Clear search</button>,
    },
    "no-overdue": {
      title: "No overdue invoices",
      text: "Every sent invoice is within its payment terms. Nice work.",
      action: <button onClick={onClear} className="btn-secondary">Show all invoices</button>,
    },
    filtered: {
      title: "No invoices match these filters",
      text: "Try widening the date or amount range, or clear the filters.",
      action: <button onClick={onClear} className="btn-secondary">Clear filters</button>,
    },
  }[kind];
  return (
    <div className="grid justify-items-center px-6 py-14 text-center">
      <span className={`mb-3 grid h-11 w-11 place-items-center rounded-full ${kind === "no-overdue" ? "bg-good-bg text-good" : "bg-blue-soft text-blue"}`}>
        <IconReceipt size={20} />
      </span>
      <h2 className="m-0 text-[15px] font-semibold text-ink">{content.title}</h2>
      <p className="mb-4 mt-1 max-w-[420px] text-[13px] text-muted">{content.text}</p>
      {content.action}
    </div>
  );
}

function LoadingRows() {
  return (
    <div className="divide-y divide-line" aria-label="Loading invoices">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex animate-pulse items-center gap-4 px-5 py-4">
          <span className="h-3 w-16 rounded bg-surface" />
          <span className="h-3 w-40 rounded bg-surface" />
          <span className="ml-auto hidden h-3 w-24 rounded bg-surface md:block" />
          <span className="h-5 w-20 rounded-full bg-surface" />
          <span className="h-3 w-16 rounded bg-surface" />
        </div>
      ))}
    </div>
  );
}

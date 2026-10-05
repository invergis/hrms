"use client";

import { buildPayload, CONSULTANT_PAYLOAD } from "@/lib/build-payload";

import { useState } from "react";
import Link from "next/link";
import {
  useConsultants, useConsultantSummary, useConsultantFacets,
  useCreateConsultant, useUpdateConsultant, useSetConsultantStatus,
  useArchiveConsultant, useDeleteConsultant, useBulkImportConsultants,
  type Consultant,
} from "@/hooks/use-consultants";
import { ConsultantDialog, MARKETING_STATUSES } from "@/components/consultant-dialog";
import { useEmployees } from "@/hooks/use-employees";
import { PageHeader, Metric, Panel, TableFoot, Avatar, EmptyRow, ConfirmDialog, DialogShell } from "@/components/ui";
import { IconArrowLeft, IconDownload, IconPlus, IconSearch, IconRefresh, IconUsers, IconDollar, IconWallet, IconReceipt, IconTrendingUp, IconChart, IconCalendar, IconBriefcase, IconTarget, IconFileText, IconUser } from "@/components/icons";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);

const PAGE_SIZE = 15;

// Marketing status colors, mirroring the original spec's per-status badges.
const statusStyle: Record<string, string> = {
  ACTIVE: "bg-good-bg text-good",
  MARKETING: "bg-blue-soft text-[#125B92]",
  SUBMITTED: "bg-warn-bg text-warn",
  INTERVIEW: "bg-[#f3e8ff] text-[#7c3aed]",
  OFFERED: "bg-[#fef3c7] text-[#b45309]",
  PLACED: "bg-good-bg text-good",
  HOLD: "bg-[#eef1f5] text-muted",
  INACTIVE: "bg-[#eef1f5] text-muted",
};

function StatusBadge({ status }: { status: string }) {
  return <span className={`status ${statusStyle[status] ?? "status-neutral"}`}>{status.charAt(0) + status.slice(1).toLowerCase()}</span>;
}

export default function ConsultantsPage() {
  const [search, setSearch] = useState("");
  const [marketingStatus, setMarketingStatus] = useState("");
  const [visaType, setVisaType] = useState("");
  const [skill, setSkill] = useState("");
  const [location, setLocation] = useState("");
  const [recruiterId, setRecruiterId] = useState("");
  const [benchAgingBucket, setBenchAgingBucket] = useState("");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [visaExpiringDays, setVisaExpiringDays] = useState("");
  const [includeArchived, setIncludeArchived] = useState(false);
  const [sortBy, setSortBy] = useState<"name" | "benchSince" | "availableFrom" | "experience" | "updatedAt">("updatedAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);

  const [dialogMode, setDialogMode] = useState<"add" | "edit" | null>(null);
  const [active, setActive] = useState<Consultant | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Consultant | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const params = {
    search, marketingStatus, visaType, skill, location, recruiterId, benchAgingBucket,
    availableOnly, includeArchived, sortBy, sortDir, page, pageSize: PAGE_SIZE,
    visaExpiringDays: visaExpiringDays || undefined,
  };
  const { data, isLoading } = useConsultants(params);
  const { data: summary } = useConsultantSummary();
  const { data: facets } = useConsultantFacets();
  const { data: employees } = useEmployees({ pageSize: 200 });

  const createConsultant = useCreateConsultant();
  const updateConsultant = useUpdateConsultant(active?.id ?? "");
  const setStatus = useSetConsultantStatus();
  const archive = useArchiveConsultant();
  const deleteConsultant = useDeleteConsultant();

  const items = data?.items ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  function toggleSort(col: typeof sortBy) {
    if (sortBy === col) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else { setSortBy(col); setSortDir("asc"); }
  }

  function resetFilters() {
    setSearch(""); setMarketingStatus(""); setVisaType(""); setSkill(""); setLocation("");
    setRecruiterId(""); setBenchAgingBucket(""); setAvailableOnly(false);
    setVisaExpiringDays(""); setIncludeArchived(false); setPage(1);
  }

  function exportCsv() {
    const header = ["Consultant ID", "Name", "Visa", "Primary skill", "Experience", "Location", "Available from", "Recruiter", "Current client", "Bill rate", "Pay rate", "Margin", "Status", "Bench days"];
    const lines = items.map((c) => [
      c.consultantCode, c.fullName, c.visaType ?? "", c.primarySkill ?? "",
      c.totalExperience ?? "", [c.city, c.state].filter(Boolean).join(" "),
      c.availableFrom ? new Date(c.availableFrom).toLocaleDateString() : "",
      c.recruiter?.name ?? "", c.currentClient?.name ?? "",
      c.billRate ?? "", c.payRate ?? "", c.margin ?? "", c.marketingStatus, c.benchDays ?? "",
    ].map((f) => (typeof f === "string" && f.includes(",") ? `"${f}"` : f)).join(","));
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "consultants.csv"; link.click();
    URL.revokeObjectURL(url);
  }

  const SortHeader = ({ col, children }: { col: typeof sortBy; children: React.ReactNode }) => (
    <th className="cursor-pointer select-none" onClick={() => toggleSort(col)}>
      {children} {sortBy === col ? (sortDir === "asc" ? "↑" : "↓") : ""}
    </th>
  );

  return (
    <div>
      <PageHeader
        title="Consultants"
        subtitle="Your bench database — availability, visa status, skills, and rates."
        actions={
          <>
            <Link href="/bench-sales" className="btn-secondary"><IconArrowLeft /> Bench Sales</Link>
            <button onClick={() => setImportOpen(true)} className="btn-secondary">⇧ Import</button>
            <button onClick={exportCsv} className="btn-secondary"><IconDownload /> Export CSV</button>
            <button onClick={() => setDialogMode("add")} className="btn-primary"><IconPlus /> Add consultant</button>
          </>
        }
      />

      <section className="metric-row md:grid-cols-3 xl:grid-cols-6">
        <Metric label="Total consultants" tone="blue" icon={<IconUsers size={20} />} value={summary?.total ?? "…"} note="On record" />
        <Metric label="Active bench" tone="blue" icon={<IconChart size={20} />} value={summary?.activeBench ?? "…"} note="Being marketed" />
        <Metric label="Marketing" tone="blue" icon={<IconChart size={20} />} value={summary?.marketing ?? "…"} note="Actively pitched" />
        <Metric label="Available today" tone="green" icon={<IconTrendingUp size={20} />} value={summary?.availableToday ?? "…"} note="Ready to start" good />
        <Metric label="Placed" tone="green" icon={<IconTrendingUp size={20} />} value={summary?.placed ?? "…"} note="On project" good />
        <Metric label="Visa expiring" tone="blue" icon={<IconChart size={20} />} value={summary?.visaExpiring30 ?? "…"} note="Within 30 days" />
      </section>

      {summary && (
        <section className="mb-[19px] grid gap-[18px] lg:grid-cols-2">
          <Panel title="Bench aging" subtitle="Days since bench start">
            <div className="grid grid-cols-2 gap-3 px-[18px] pb-[18px] sm:grid-cols-4">
              {(["0-30", "31-60", "61-90", "90+"] as const).map((b) => (
                <button
                  key={b}
                  onClick={() => { setBenchAgingBucket(benchAgingBucket === b ? "" : b); setPage(1); }}
                  className={`rounded-[10px] border p-[15px] text-left transition-colors ${
                    benchAgingBucket === b ? "border-blue bg-blue-soft" : "border-line bg-[#f6f8fc] hover:border-blue-bright"
                  }`}
                >
                  <span className="block text-[11px] font-bold uppercase text-muted">{b} days</span>
                  <strong className={`mt-1.5 block text-[22px] tracking-tight ${b === "90+" && summary.benchAging[b] > 0 ? "text-bad" : ""}`}>
                    {summary.benchAging[b]}
                  </strong>
                </button>
              ))}
            </div>
          </Panel>

          <Panel title="Bench composition" subtitle="Top segments">
            <div className="grid grid-cols-1 gap-4 px-[18px] pb-[18px] text-[12px] min-[420px]:grid-cols-2">
              <div>
                <div className="mb-1.5 font-bold uppercase text-muted">By visa</div>
                {summary.byVisa.slice(0, 5).map((r) => (
                  <div key={r.label} className="flex justify-between py-0.5">
                    <span>{r.label}</span><b>{r.count}</b>
                  </div>
                ))}
                {summary.byVisa.length === 0 && <span className="text-muted">No data</span>}
              </div>
              <div>
                <div className="mb-1.5 font-bold uppercase text-muted">By primary skill</div>
                {summary.byTechnology.slice(0, 5).map((r) => (
                  <div key={r.label} className="flex justify-between py-0.5">
                    <span className="truncate">{r.label}</span><b>{r.count}</b>
                  </div>
                ))}
                {summary.byTechnology.length === 0 && <span className="text-muted">No data</span>}
              </div>
            </div>
          </Panel>
        </section>
      )}

      <section className="filters">
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search name, ID, email, or skill" className="input min-w-[220px] flex-1" />
        <label className="filter-label">STATUS
          <select value={marketingStatus} onChange={(e) => { setMarketingStatus(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[130px]">
            <option value="">All statuses</option>
            {MARKETING_STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
          </select>
        </label>
        <label className="filter-label">VISA
          <select value={visaType} onChange={(e) => { setVisaType(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[120px]">
            <option value="">All visas</option>
            {facets?.visaTypes.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label className="filter-label">SKILL
          <select value={skill} onChange={(e) => { setSkill(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[130px]">
            <option value="">All skills</option>
            {facets?.skills.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="filter-label">RECRUITER
          <select value={recruiterId} onChange={(e) => { setRecruiterId(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[140px]">
            <option value="">All recruiters</option>
            {employees?.items.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </label>
        <label className="filter-label">VISA EXPIRING
          <select value={visaExpiringDays} onChange={(e) => { setVisaExpiringDays(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[130px]">
            <option value="">Any</option>
            <option value="30">Within 30 days</option>
            <option value="60">Within 60 days</option>
            <option value="90">Within 90 days</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-[12px] font-semibold text-muted">
          <input type="checkbox" checked={availableOnly} onChange={(e) => { setAvailableOnly(e.target.checked); setPage(1); }} />
          Available now
        </label>
        <label className="flex items-center gap-2 text-[12px] font-semibold text-muted">
          <input type="checkbox" checked={includeArchived} onChange={(e) => { setIncludeArchived(e.target.checked); setPage(1); }} />
          Show archived
        </label>
        <span className="flex-1" />
        <button onClick={resetFilters} className="btn-secondary"><IconRefresh /> Reset filters</button>
      </section>

      {error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}

      <Panel title="Consultant list" subtitle={data ? `${data.total} total` : "Loading…"}>
        <div className="overflow-auto">
          <table className="data-table min-w-[1250px]">
            <thead>
              <tr>
                <th>ID</th>
                <SortHeader col="name">Consultant</SortHeader>
                <th>Visa</th>
                <th>Primary skill</th>
                <SortHeader col="experience">Exp</SortHeader>
                <th>Location</th>
                <SortHeader col="benchSince">Bench days</SortHeader>
                <SortHeader col="availableFrom">Available</SortHeader>
                <th>Recruiter</th>
                <th>Current client</th>
                <th>Bill / Pay</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={13} message="Loading…" />
                : items.length === 0 ? <EmptyRow colSpan={13} message="No consultants match your filters." />
                : items.map((c) => {
                  const visaWarn = c.visaDaysRemaining != null && c.visaDaysRemaining <= 60;
                  return (
                    <tr key={c.id} className={c.isArchived ? "opacity-60" : ""}>
                      <td className="font-mono text-[12px]">{c.consultantCode}</td>
                      <td>
                        <Link href={`/bench-sales/consultants/${c.id}`} className="flex items-center gap-[9px] font-bold text-ink hover:text-blue">
                          <Avatar initials={c.initials} />
                          <span>
                            {c.fullName}
                            {c.email && <span className="block text-[11px] font-normal text-muted">{c.email}</span>}
                          </span>
                        </Link>
                      </td>
                      <td>
                        {c.visaType ?? "—"}
                        {visaWarn && (
                          <span className="ml-1.5 text-[11px] font-bold text-bad" title={`Expires in ${c.visaDaysRemaining} days`}>
                            ⚠ {c.visaDaysRemaining}d
                          </span>
                        )}
                      </td>
                      <td>{c.primarySkill ?? "—"}</td>
                      <td>{c.totalExperience ? `${Number(c.totalExperience)}y` : "—"}</td>
                      <td className="text-[12px]">{[c.city, c.state].filter(Boolean).join(", ") || "—"}</td>
                      <td className={c.benchDays != null && c.benchDays > 90 ? "font-bold text-bad" : ""}>
                        {c.benchDays != null ? `${c.benchDays}d` : "—"}
                      </td>
                      <td className="text-[12px]">
                        {c.availableFrom
                          ? <span className={c.isAvailable ? "font-semibold text-good" : ""}>{new Date(c.availableFrom).toLocaleDateString()}</span>
                          : "—"}
                      </td>
                      <td className="text-[12px]">{c.recruiter?.name ?? "—"}</td>
                      <td className="text-[12px]">{c.currentClient?.name ?? c.currentEmployer ?? "—"}</td>
                      <td className="text-[12px]">
                        {Number(c.billRate) > 0
                          ? <>{money(Number(c.billRate))} / {money(Number(c.payRate))}
                              <span className={`ml-1 font-bold ${Number(c.margin) < 0 ? "text-bad" : "text-good"}`}>
                                ({money(Number(c.margin))})
                              </span>
                            </>
                          : "—"}
                      </td>
                      <td><StatusBadge status={c.marketingStatus} /></td>
                      <td>
                        <div className="flex flex-wrap gap-1.5">
                          <Link href={`/bench-sales/consultants/${c.id}`} className="icon-btn">View</Link>
                          <button onClick={() => { setActive(c); setDialogMode("edit"); }} className="icon-btn">Edit</button>
                          {c.isArchived
                            ? <button onClick={() => archive.mutate({ id: c.id, archived: false })} className="icon-btn">Restore</button>
                            : <button onClick={() => archive.mutate({ id: c.id, archived: true })} className="icon-btn">Archive</button>}
                          <button onClick={() => { setError(null); setDeleteTarget(c); }} className="icon-btn-danger">Delete</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
        <TableFoot showing={items.length} total={data?.total ?? 0} page={page} totalPages={totalPages}
          label="consultants" onPrev={() => setPage((p) => p - 1)} onNext={() => setPage((p) => p + 1)} />
      </Panel>

      {dialogMode && (
        <ConsultantDialog
          title={dialogMode === "edit" ? "Edit consultant" : "Add consultant"}
          initial={dialogMode === "edit" && active ? toFormValues(active) : undefined}
          onCancel={() => { setDialogMode(null); setActive(null); }}
          onSave={(v) => {
            if (dialogMode === "edit" && active) updateConsultant.mutate(buildPayload(v, CONSULTANT_PAYLOAD) as any, { onSuccess: () => { setDialogMode(null); setActive(null); } });
            else createConsultant.mutate(buildPayload(v, CONSULTANT_PAYLOAD) as any, { onSuccess: () => setDialogMode(null) });
          }}
          isPending={createConsultant.isPending || updateConsultant.isPending}
          error={(createConsultant.error as Error)?.message || (updateConsultant.error as Error)?.message}
        />
      )}

      {importOpen && <ImportDialog onClose={() => setImportOpen(false)} />}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete consultant"
          message={`Delete ${deleteTarget.fullName}? Archiving is usually safer — it keeps history intact.`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => deleteConsultant.mutate(deleteTarget.id, {
            onSuccess: () => setDeleteTarget(null),
            onError: (e: any) => { setError(e.message); setDeleteTarget(null); },
          })}
          isPending={deleteConsultant.isPending}
        />
      )}
    </div>
  );
}

/** Maps an API record onto the flat shape the dialog expects (dates trimmed
 *  to yyyy-mm-dd, relations flattened to ids, decimals to numbers). */
function toFormValues(c: any) {
  const d = (v?: string | null) => (v ? v.slice(0, 10) : "");
  return {
    ...c,
    dob: d(c.dob), benchSince: d(c.benchSince), availableFrom: d(c.availableFrom),
    projectEndDate: d(c.projectEndDate), lastWorkingDate: d(c.lastWorkingDate),
    visaExpiry: d(c.visaExpiry), passportExpiry: d(c.passportExpiry), i94Expiry: d(c.i94Expiry),
    eadExpiry: d(c.eadExpiry), optExpiry: d(c.optExpiry), stemOptExpiry: d(c.stemOptExpiry),
    h1bValidity: d(c.h1bValidity), priorityDate: d(c.priorityDate),
    recruiterId: c.recruiter?.id ?? c.recruiterId ?? "",
    accountManagerId: c.accountManager?.id ?? c.accountManagerId ?? "",
    currentClientId: c.currentClient?.id ?? c.currentClientId ?? "",
    currentVendorId: c.currentVendor?.id ?? c.currentVendorId ?? "",
    totalExperience: Number(c.totalExperience ?? 0), usExperience: Number(c.usExperience ?? 0),
    currentRate: Number(c.currentRate ?? 0), expectedRate: Number(c.expectedRate ?? 0),
    minimumRate: Number(c.minimumRate ?? 0), billRate: Number(c.billRate ?? 0), payRate: Number(c.payRate ?? 0),
  };
}

/** CSV import. Expects a header row; unmatched columns are ignored so a
 *  vendor's export can be pasted in without reshaping it first. */
function ImportDialog({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState("");
  const [result, setResult] = useState<{ importedCount: number; failedCount: number; failed: { row: number; reason: string }[] } | null>(null);
  const bulkImport = useBulkImportConsultants();

  const TEMPLATE = "firstName,lastName,email,mobile,visaType,primarySkill,totalExperience,city,state,billRate,payRate,marketingStatus";

  function parseAndImport() {
    const lines = text.trim().split("\n").filter(Boolean);
    if (lines.length < 2) return;
    const headers = lines[0].split(",").map((h) => h.trim());
    const numeric = new Set(["totalExperience", "usExperience", "currentRate", "expectedRate", "minimumRate", "billRate", "payRate"]);

    const rows = lines.slice(1).map((line) => {
      const cells = line.split(",").map((c) => c.trim());
      const row: Record<string, unknown> = {};
      headers.forEach((h, i) => {
        const val = cells[i] ?? "";
        if (!val) return;
        row[h] = numeric.has(h) ? Number(val) : val;
      });
      return row;
    });

    bulkImport.mutate(rows, { onSuccess: (r) => setResult(r) });
  }

  return (
    <DialogShell
      title="Import consultants"
      onCancel={onClose}
      wide
      footer={
        result ? (
          <button onClick={onClose} className="btn-primary">Done</button>
        ) : (
          <>
            <button onClick={onClose} className="btn-secondary">Cancel</button>
            <button onClick={parseAndImport} disabled={bulkImport.isPending || !text.trim()} className="btn-primary disabled:opacity-60">
              {bulkImport.isPending ? "Importing…" : "Import"}
            </button>
          </>
        )
      }
    >
      {result ? (
        <div>
          <div className="rounded-lg bg-good-bg px-3 py-2.5 font-semibold text-good">
            ✓ {result.importedCount} consultant(s) imported
          </div>
          {result.failedCount > 0 && (
            <div className="mt-3">
              <div className="rounded-lg bg-bad-bg px-3 py-2.5 font-semibold text-bad">
                {result.failedCount} row(s) failed
              </div>
              <div className="mt-2 max-h-[200px] overflow-auto text-[12px]">
                {result.failed.map((f) => (
                  <div key={f.row} className="border-b border-[#edf0f4] py-1.5">
                    Row {f.row}: <span className="text-muted">{f.reason}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div>
          <p className="text-[#526176]">
            Paste CSV data below, including a header row. Unrecognised columns are ignored.
          </p>
          <div className="mt-2 rounded-lg bg-[#f6f8fc] px-3 py-2.5 font-mono text-[11px] text-muted">
            {TEMPLATE}
          </div>
          <textarea
            rows={10}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`${TEMPLATE}\nPriya,Nair,priya@example.com,4155550100,H-1B,React,7,Dallas,TX,85,68,ACTIVE`}
            className="mt-3 w-full rounded-[7px] border border-[#DCE5F0] bg-white px-[9px] py-2 font-mono text-[12px] text-[#263449]"
          />
          {bulkImport.isError && (
            <div className="mt-2 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">
              {(bulkImport.error as Error).message}
            </div>
          )}
        </div>
      )}
    </DialogShell>
  );
}

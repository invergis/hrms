"use client";

import { buildPayload, SUBMISSION_PAYLOAD } from "@/lib/build-payload";

import { useState } from "react";
import Link from "next/link";
import {
  useSubmissions, useSubmissionSummary, useCreateSubmission,
  useUpdateSubmission, useMoveSubmission, useDeleteSubmission, type Submission,
} from "@/hooks/use-submissions";
import { SubmissionDialog, MoveStatusDialog, SUBMISSION_STATUSES } from "@/components/submission-dialogs";
import { useConsultants } from "@/hooks/use-consultants";
import { useVendors, useClients } from "@/hooks/use-bench-partners";
import { PageHeader, Metric, Panel, TableFoot, Avatar, EmptyRow, ConfirmDialog, formatEnum } from "@/components/ui";
import { IconArrowLeft, IconDownload, IconPlus, IconSearch, IconRefresh, IconUsers, IconDollar, IconWallet, IconReceipt, IconTrendingUp, IconChart, IconCalendar, IconBriefcase, IconTarget, IconFileText, IconUser } from "@/components/icons";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);
const date = (v?: string | null) => (v ? new Date(v).toLocaleDateString() : "—");
const PAGE_SIZE = 15;

// Colour groups: neutral early stages, amber in-flight, green wins, red losses.
const statusStyle: Record<string, string> = {
  DRAFT: "status-neutral",
  SUBMITTED: "bg-blue-soft text-[#0b5189]",
  VENDOR_REVIEW: "bg-blue-soft text-[#0b5189]",
  UNDER_REVIEW: "bg-blue-soft text-[#0b5189]",
  SHORTLISTED: "bg-warn-bg text-warn",
  CLIENT_REVIEW: "bg-warn-bg text-warn",
  INTERVIEW_SCHEDULED: "bg-[#f3e8ff] text-[#7c3aed]",
  INTERVIEW_COMPLETED: "bg-[#f3e8ff] text-[#7c3aed]",
  SELECTED: "bg-good-bg text-good",
  OFFER_RECEIVED: "bg-good-bg text-good",
  OFFER_ACCEPTED: "bg-good-bg text-good",
  PLACED: "bg-good-bg text-good",
  ON_HOLD: "status-neutral",
  REJECTED: "bg-bad-bg text-bad",
  CLOSED: "status-neutral",
};

function StatusBadge({ status }: { status: string }) {
  return <span className={`status ${statusStyle[status] ?? "status-neutral"}`}>{formatEnum(status)}</span>;
}

export default function SubmissionsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [consultantId, setConsultantId] = useState("");
  const [vendorId, setVendorId] = useState("");
  const [clientId, setClientId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [followUpDue, setFollowUpDue] = useState(false);
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "followUp">("newest");
  const [page, setPage] = useState(1);

  const [dialogMode, setDialogMode] = useState<"add" | "edit" | null>(null);
  const [active, setActive] = useState<Submission | null>(null);
  const [moveTarget, setMoveTarget] = useState<Submission | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Submission | null>(null);

  const params = { search, status, consultantId, vendorId, clientId, dateFrom, dateTo, followUpDue, sortBy, page, pageSize: PAGE_SIZE };
  const { data, isLoading } = useSubmissions(params);
  const { data: summary } = useSubmissionSummary();
  const { data: consultants } = useConsultants({ pageSize: 300 });
  const { data: vendors } = useVendors({ pageSize: 200 });
  const { data: clients } = useClients({ pageSize: 200 });

  const createSubmission = useCreateSubmission();
  const updateSubmission = useUpdateSubmission(active?.id ?? "");
  const moveSubmission = useMoveSubmission();
  const deleteSubmission = useDeleteSubmission();

  const items = data?.items ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  function resetFilters() {
    setSearch(""); setStatus(""); setConsultantId(""); setVendorId(""); setClientId("");
    setDateFrom(""); setDateTo(""); setFollowUpDue(false); setPage(1);
  }

  function exportCsv() {
    const header = ["Submission ID", "Date", "Consultant", "Requirement", "Client", "Vendor", "Prime vendor", "Recruiter", "Submitted rate", "Bill rate", "Pay rate", "Margin", "Status", "Follow-up"];
    const lines = items.map((s) => [
      s.submissionCode, date(s.submissionDate), `${s.consultant.firstName} ${s.consultant.lastName}`,
      s.requirement?.title ?? "", s.client?.name ?? "", s.vendor?.name ?? "", s.primeVendor?.name ?? "",
      s.recruiter?.name ?? "", s.submittedRate ?? "", s.billRate ?? "", s.payRate ?? "", s.margin ?? "",
      s.status, date(s.followUpDate),
    ].map((f) => (typeof f === "string" && f.includes(",") ? `"${f}"` : f)).join(","));
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "submissions.csv"; link.click();
    URL.revokeObjectURL(url);
  }

  // Funnel counts from the summary, limited to the meaningful pipeline stages.
  const funnelStages = ["SUBMITTED", "SHORTLISTED", "INTERVIEW_SCHEDULED", "SELECTED", "OFFER_RECEIVED", "PLACED"];
  const funnel = summary
    ? funnelStages.map((s) => ({ status: s, count: summary.byStatus.find((b) => b.status === s)?.count ?? 0 }))
    : [];
  const funnelMax = Math.max(...funnel.map((f) => f.count), 1);

  return (
    <div>
      <PageHeader
        title="Submissions"
        subtitle="Track every consultant profile submitted to vendors and clients."
        actions={
          <>
            <Link href="/bench-sales" className="btn-secondary"><IconArrowLeft /> Bench Sales</Link>
            <button onClick={exportCsv} className="btn-secondary"><IconDownload /> Export CSV</button>
            <button onClick={() => setDialogMode("add")} className="btn-primary"><IconPlus /> Add submission</button>
          </>
        }
      />

      <section className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
        <Metric label="Total submissions" tone="purple" icon={<IconTarget size={20} />} value={summary?.total ?? "…"} note="All time" />
        <Metric label="Today" tone="blue" icon={<IconChart size={20} />} value={summary?.today ?? "…"} note="Submitted today" />
        <Metric label="This week" tone="blue" icon={<IconChart size={20} />} value={summary?.thisWeek ?? "…"} note="Last 7 days" />
        <Metric label="Active" tone="blue" icon={<IconChart size={20} />} value={summary?.active ?? "…"} note="In pipeline" />
        <Metric label="Placed" tone="green" icon={<IconTrendingUp size={20} />} value={summary?.placed ?? "…"} note={summary ? `${summary.placementRate.toFixed(1)}% placement rate` : ""} good />
        <Metric label="Follow-ups due" tone="amber" icon={<IconCalendar size={20} />} value={summary?.followUpsDue ?? "…"} note="Needs attention" />
      </section>

      {funnel.length > 0 && (
        <Panel title="Submission funnel" subtitle="Records currently at each stage" className="mb-[19px]">
          <div className="grid gap-2.5 px-[18px] pb-[18px]">
            {funnel.map((f, i) => {
              const prev = i > 0 ? funnel[i - 1].count : null;
              const conv = prev && prev > 0 ? (f.count / prev) * 100 : null;
              return (
                <div key={f.status}>
                  <div className="flex justify-between text-[12px]">
                    <span className="font-semibold">{formatEnum(f.status)}</span>
                    <span className="text-muted">
                      {f.count}{conv !== null && ` · ${conv.toFixed(0)}% from previous`}
                    </span>
                  </div>
                  <div className="mt-1 h-4 rounded bg-[#eef1f6]">
                    <div className="h-4 rounded bg-blue" style={{ width: `${(f.count / funnelMax) * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      )}

      <section className="filters">
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search ID, consultant, client, or vendor" className="input min-w-[230px] flex-1" />
        <label className="filter-label">STATUS
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[160px]">
            <option value="">All statuses</option>
            {SUBMISSION_STATUSES.map((s) => <option key={s} value={s}>{formatEnum(s)}</option>)}
          </select>
        </label>
        <label className="filter-label">CONSULTANT
          <select value={consultantId} onChange={(e) => { setConsultantId(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[150px]">
            <option value="">All consultants</option>
            {consultants?.items.map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}
          </select>
        </label>
        <label className="filter-label">VENDOR
          <select value={vendorId} onChange={(e) => { setVendorId(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[140px]">
            <option value="">All vendors</option>
            {vendors?.items.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </label>
        <label className="filter-label">CLIENT
          <select value={clientId} onChange={(e) => { setClientId(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[140px]">
            <option value="">All clients</option>
            {clients?.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="filter-label">FROM
          <input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} className="input ml-1.5" />
        </label>
        <label className="filter-label">TO
          <input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} className="input ml-1.5" />
        </label>
        <label className="flex items-center gap-2 text-[12px] font-semibold text-muted">
          <input type="checkbox" checked={followUpDue} onChange={(e) => { setFollowUpDue(e.target.checked); setPage(1); }} />
          Follow-ups due
        </label>
        <label className="filter-label">SORT
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)} className="input ml-1.5 min-w-[130px]">
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="followUp">Follow-up date</option>
          </select>
        </label>
        <span className="flex-1" />
        <button onClick={resetFilters} className="btn-secondary"><IconRefresh /> Reset filters</button>
      </section>

      <Panel title="Submission records" subtitle={data ? `${data.total} total` : "Loading…"}>
        <div className="overflow-auto">
          <table className="data-table min-w-[1200px]">
            <thead>
              <tr>
                {["Sub ID", "Date", "Consultant", "Requirement", "Client", "Vendor", "Rates", "Margin", "Recruiter", "Interviews", "Follow-up", "Status", "Actions"].map((h) => <th key={h}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={13} message="Loading…" />
                : items.length === 0 ? <EmptyRow colSpan={13} message="No submissions match your filters." />
                : items.map((s) => {
                  const overdue = s.followUpDate && new Date(s.followUpDate) <= new Date() && !["PLACED", "REJECTED", "CLOSED"].includes(s.status);
                  return (
                    <tr key={s.id}>
                      <td className="font-mono text-[12px]">
                        <Link href={`/bench-sales/submissions/${s.id}`} className="text-blue hover:underline">{s.submissionCode}</Link>
                      </td>
                      <td className="text-[12px]">{date(s.submissionDate)}</td>
                      <td>
                        <Link href={`/bench-sales/consultants/${s.consultant.id}`} className="flex items-center gap-[9px] font-bold text-ink hover:text-blue">
                          <Avatar initials={s.consultant.initials} />
                          <span>
                            {s.consultant.firstName} {s.consultant.lastName}
                            {s.consultant.primarySkill && <span className="block text-[11px] font-normal text-muted">{s.consultant.primarySkill}</span>}
                          </span>
                        </Link>
                      </td>
                      <td className="text-[12px]">{s.requirement?.title ?? "—"}</td>
                      <td className="text-[12px]">{s.client?.name ?? "—"}</td>
                      <td className="text-[12px]">
                        {s.vendor?.name ?? "—"}
                        {s.primeVendor && <span className="block text-[11px] text-muted">via {s.primeVendor.name}</span>}
                      </td>
                      <td className="text-[12px]">
                        {Number(s.billRate) > 0 ? `${money(Number(s.billRate))} / ${money(Number(s.payRate))}` : "—"}
                      </td>
                      <td className={`font-bold ${Number(s.margin) < 0 ? "text-bad" : Number(s.margin) > 0 ? "text-good" : ""}`}>
                        {s.margin != null ? money(Number(s.margin)) : "—"}
                      </td>
                      <td className="text-[12px]">{s.recruiter?.name ?? "—"}</td>
                      <td>{s._count?.interviews ?? 0}</td>
                      <td className={`text-[12px] ${overdue ? "font-bold text-bad" : ""}`}>
                        {date(s.followUpDate)}{overdue && " ⚠"}
                      </td>
                      <td><StatusBadge status={s.status} /></td>
                      <td>
                        <div className="flex flex-wrap gap-1.5">
                          <Link href={`/bench-sales/submissions/${s.id}`} className="icon-btn">View</Link>
                          <button onClick={() => setMoveTarget(s)} className="icon-btn">Status</button>
                          <button onClick={() => { setActive(s); setDialogMode("edit"); }} className="icon-btn">Edit</button>
                          <button onClick={() => setDeleteTarget(s)} className="icon-btn-danger">Delete</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
        <TableFoot showing={items.length} total={data?.total ?? 0} page={page} totalPages={totalPages}
          label="submissions" onPrev={() => setPage((p) => p - 1)} onNext={() => setPage((p) => p + 1)} />
      </Panel>

      {dialogMode && (
        <SubmissionDialog
          title={dialogMode === "edit" ? "Edit submission" : "Add submission"}
          initial={dialogMode === "edit" && active ? {
            ...active,
            consultantId: active.consultant.id,
            clientId: active.client?.id ?? "",
            vendorId: active.vendor?.id ?? "",
            primeVendorId: active.primeVendor?.id ?? "",
            requirementId: active.requirement?.id ?? "",
            recruiterId: active.recruiter?.id ?? "",
            submissionDate: active.submissionDate?.slice(0, 10) ?? "",
            followUpDate: active.followUpDate?.slice(0, 10) ?? "",
            submittedRate: Number(active.submittedRate ?? 0),
            billRate: Number(active.billRate ?? 0),
            payRate: Number(active.payRate ?? 0),
          } : undefined}
          onCancel={() => { setDialogMode(null); setActive(null); }}
          onSave={(v) => {
            if (dialogMode === "edit" && active) updateSubmission.mutate(buildPayload(v, SUBMISSION_PAYLOAD) as any, { onSuccess: () => { setDialogMode(null); setActive(null); } });
            else createSubmission.mutate(buildPayload(v, SUBMISSION_PAYLOAD) as any, { onSuccess: () => setDialogMode(null) });
          }}
          isPending={createSubmission.isPending || updateSubmission.isPending}
          error={(createSubmission.error as Error)?.message || (updateSubmission.error as Error)?.message}
        />
      )}

      {moveTarget && (
        <MoveStatusDialog
          current={moveTarget.status}
          submissionCode={moveTarget.submissionCode}
          onCancel={() => setMoveTarget(null)}
          onConfirm={(toStatus, note) =>
            moveSubmission.mutate({ id: moveTarget.id, toStatus, note }, { onSuccess: () => setMoveTarget(null) })
          }
          isPending={moveSubmission.isPending}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete submission"
          message={`Delete ${deleteTarget.submissionCode}? Its status history will be removed too.`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => deleteSubmission.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) })}
          isPending={deleteSubmission.isPending}
        />
      )}
    </div>
  );
}

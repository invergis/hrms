"use client";

import { buildPayload, REQUIREMENT_PAYLOAD } from "@/lib/build-payload";

import { useState } from "react";
import Link from "next/link";
import {
  useRequirementList, useRequirementFacets, useCreateRequirement,
  useUpdateRequirement, useDeleteRequirement,
  REQUIREMENT_STATUSES, REQUIREMENT_PRIORITIES, EMPLOYMENT_TYPES,
  type Requirement,
} from "@/hooks/use-requirements";
import { useVendors } from "@/hooks/use-bench-partners";
import { useEmployees } from "@/hooks/use-employees";
import { RequirementDialog } from "@/components/requirement-dialog";
import { RecruitmentTabs } from "@/components/recruitment-tabs";
import { PageHeader, Metric, Panel, TableFoot, StatusPill, EmptyRow, ConfirmDialog, formatEnum } from "@/components/ui";
import { IconArrowLeft, IconDownload, IconPlus, IconSearch, IconRefresh, IconUsers, IconDollar, IconWallet, IconReceipt, IconTrendingUp, IconChart, IconCalendar, IconBriefcase, IconTarget, IconFileText, IconUser } from "@/components/icons";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);
const PAGE_SIZE = 15;

const priorityStyle: Record<string, string> = {
  LOW: "status-neutral",
  MEDIUM: "bg-blue-soft text-[#125B92]",
  HIGH: "bg-warn-bg text-warn",
  URGENT: "bg-bad-bg text-bad",
};

export default function RequirementsPage() {
  const [search, setSearch] = useState("");
  const [vendorId, setVendorId] = useState("");
  const [status, setStatus] = useState("");
  const [technology, setTechnology] = useState("");
  const [recruiterId, setRecruiterId] = useState("");
  const [page, setPage] = useState(1);

  const [dialogMode, setDialogMode] = useState<"add" | "edit" | "view" | null>(null);
  const [active, setActive] = useState<Requirement | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Requirement | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useRequirementList({ search, vendorId, status, technology, recruiterId, page, pageSize: PAGE_SIZE });
  const { data: facets } = useRequirementFacets();
  const { data: vendors } = useVendors({ pageSize: 200 });
  const { data: employees } = useEmployees({ pageSize: 200 });

  const createReq = useCreateRequirement();
  const updateReq = useUpdateRequirement(active?.id ?? "");
  const deleteReq = useDeleteRequirement();

  const items = data?.items ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  const openReqs = items.filter((r) => r.status === "OPEN");
  const totalOpenings = openReqs.reduce((s, r) => s + r.positions, 0);
  const urgent = items.filter((r) => r.priority === "URGENT").length;

  function exportCsv() {
    const header = ["Requirement ID", "Requirement Title", "Vendor", "End Client", "Technology", "Location", "Employment Type", "Priority", "Openings", "Max Bill Rate", "Recruiter", "Status"];
    const lines = items.map((r) => [
      r.requirementCode, r.title, r.vendor?.name ?? "", r.endClient ?? "",
      r.primarySkill ?? "", r.location ?? "", r.employmentType, r.priority, r.positions,
      Number(r.maxBillRate) > 0 ? Number(r.maxBillRate) : "",
      r.recruiter?.name ?? "", r.status,
    ].map((f) => (typeof f === "string" && f.includes(",") ? `"${f}"` : f)).join(","));
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "requirements.csv"; link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <PageHeader
        title="Requirements"
        subtitle="Requirements open for sourcing and submission."
        actions={
          <>
            <button onClick={exportCsv} className="btn-secondary"><IconDownload /> Export CSV</button>
            <button onClick={() => setDialogMode("add")} className="btn-primary"><IconPlus /> Add Requirement</button>
          </>
        }
      />

      <RecruitmentTabs />

      <section className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
        <Metric label="Total requirements" tone="blue" icon={<IconBriefcase size={20} />} value={data?.total ?? "…"} note="All time" />
        <Metric label="Open on this page" tone="blue" icon={<IconChart size={20} />} value={openReqs.length} note="Accepting candidates" />
        <Metric label="Open positions" tone="blue" icon={<IconBriefcase size={20} />} value={totalOpenings} note="Seats to fill" />
        <Metric label="Urgent" tone="amber" icon={<IconCalendar size={20} />} value={urgent} note="Highest priority" />
      </section>

      <section className="filters">
        <input
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search Requirement Title or Requirement ID"
          className="input min-w-[280px] flex-1"
        />
        <label className="filter-label">VENDOR
          <select value={vendorId} onChange={(e) => { setVendorId(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[140px]">
            <option value="">All vendors</option>
            {vendors?.items.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </label>
        <label className="filter-label">STATUS
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[130px]">
            <option value="">All statuses</option>
            {REQUIREMENT_STATUSES.map((s) => <option key={s} value={s}>{formatEnum(s)}</option>)}
          </select>
        </label>
        <label className="filter-label">TECHNOLOGY
          <select value={technology} onChange={(e) => { setTechnology(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[140px]">
            <option value="">All technologies</option>
            {facets?.technologies.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label className="filter-label">RECRUITER
          <select value={recruiterId} onChange={(e) => { setRecruiterId(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[140px]">
            <option value="">All recruiters</option>
            {employees?.items.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </label>
        <span className="flex-1" />
        <button
          onClick={() => { setSearch(""); setVendorId(""); setStatus(""); setTechnology(""); setRecruiterId(""); setPage(1); }}
          className="btn-secondary"
        >
          Reset filters
        </button>
      </section>

      {error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}

      <Panel title="Requirement list" subtitle={data ? `${data.total} total` : "Loading…"}>
        <div className="overflow-auto">
          <table className="data-table min-w-[980px]">
            <thead>
              <tr>
                {["Requirement", "Vendor", "Skill & Location", "Type & Priority", "Openings & Rate", "Recruiter", "Status", "Actions"].map((h) => <th key={h}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={8} message="Loading…" />
                : items.length === 0 ? (
                  <EmptyRow colSpan={8} message="No requirements found. Click Add Requirement to create your first one." />
                ) : items.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div className="font-bold">{r.title}</div>
                      <div className="font-mono text-[11px] text-muted">{r.requirementCode}</div>
                    </td>
                    <td className="text-[12px]">
                      <div className="font-semibold">{r.vendor?.name ?? "—"}</div>
                      {r.endClient && <div className="text-muted">End: {r.endClient}</div>}
                    </td>
                    <td className="text-[12px]">
                      <div className="font-semibold">{r.primarySkill ?? "—"}</div>
                      <div className="text-muted">
                        {r.location ?? "—"}{r.workMode ? ` · ${r.workMode}` : ""}
                      </div>
                    </td>
                    <td className="text-[12px]">
                      <div>{EMPLOYMENT_TYPES.find((t) => t.value === r.employmentType)?.label ?? r.employmentType}</div>
                      <span className={`status mt-1 ${priorityStyle[r.priority] ?? "status-neutral"}`}>{r.priority}</span>
                    </td>
                    <td className="text-[12px]">
                      <div className="font-semibold">{r.positions}</div>
                      <div className="text-muted">
                        {Number(r.maxBillRate) > 0 ? `${money(Number(r.maxBillRate))}/hr` : "—"}
                      </div>
                    </td>
                    <td className="text-[12px]">{r.recruiter?.name ?? "—"}</td>
                    <td><StatusPill status={r.status} /></td>
                    <td>
                      <div className="flex gap-1.5">
                        <button onClick={() => { setActive(r); setDialogMode("view"); }} className="icon-btn">View</button>
                        <button onClick={() => { setActive(r); setDialogMode("edit"); }} className="icon-btn">Edit</button>
                        <button onClick={() => { setError(null); setDeleteTarget(r); }} className="icon-btn-danger">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <TableFoot showing={items.length} total={data?.total ?? 0} page={page} totalPages={totalPages}
          label="requirements" onPrev={() => setPage((p) => p - 1)} onNext={() => setPage((p) => p + 1)} />
      </Panel>

      {dialogMode && (
        <RequirementDialog
          title={dialogMode === "edit" ? "Edit Requirement" : dialogMode === "view" ? "View Requirement" : "Add Requirement"}
          readOnly={dialogMode === "view"}
          initial={(dialogMode === "edit" || dialogMode === "view") && active ? {
            ...active,
            vendorId: active.vendor?.id ?? "",
            recruiterId: active.recruiter?.id ?? "",
            experienceYears: Number(active.experienceYears ?? 0),
            maxBillRate: Number(active.maxBillRate ?? 0),
            receivedDate: active.receivedDate?.slice(0, 10) ?? "",
            closingDate: active.closingDate?.slice(0, 10) ?? "",
          } : undefined}
          onCancel={() => { setDialogMode(null); setActive(null); }}
          onSave={(v) => {
            if (dialogMode === "edit" && active) updateReq.mutate(buildPayload(v, REQUIREMENT_PAYLOAD) as any, { onSuccess: () => { setDialogMode(null); setActive(null); } });
            else createReq.mutate(buildPayload(v, REQUIREMENT_PAYLOAD) as any, { onSuccess: () => setDialogMode(null) });
          }}
          isPending={createReq.isPending || updateReq.isPending}
          error={(createReq.error as Error)?.message || (updateReq.error as Error)?.message}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete Requirement"
          message={`Delete ${deleteTarget.title}?`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => deleteReq.mutate(deleteTarget.id, {
            onSuccess: () => setDeleteTarget(null),
            onError: (e: any) => { setError(e.message); setDeleteTarget(null); },
          })}
          isPending={deleteReq.isPending}
        />
      )}
    </div>
  );
}

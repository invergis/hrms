"use client";

import { buildPayload, REQUIREMENT_PAYLOAD } from "@/lib/build-payload";

import { useState } from "react";
import Link from "next/link";
import {
  useRequirements, useCreateRequirement, useUpdateRequirement, useDeleteRequirement,
  useVendors, useClients, type Requirement,
} from "@/hooks/use-bench-partners";
import { RequirementDialog } from "@/components/bench-partner-dialogs";
import { PageHeader, Metric, Panel, TableFoot, StatusPill, EmptyRow, ConfirmDialog, formatEnum } from "@/components/ui";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);

const PAGE_SIZE = 15;
const STATUSES = ["OPEN", "SUBMITTED", "ON_HOLD", "FILLED", "CLOSED", "CANCELLED"];

export default function RequirementsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [clientId, setClientId] = useState("");
  const [vendorId, setVendorId] = useState("");
  const [page, setPage] = useState(1);
  const [dialogMode, setDialogMode] = useState<"add" | "edit" | null>(null);
  const [active, setActive] = useState<Requirement | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Requirement | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useRequirements({ search, status, clientId, vendorId, page, pageSize: PAGE_SIZE });
  const { data: vendors } = useVendors({ pageSize: 200, status: "ACTIVE" });
  const { data: clients } = useClients({ pageSize: 200, status: "ACTIVE" });
  const createReq = useCreateRequirement();
  const updateReq = useUpdateRequirement(active?.id ?? "");
  const deleteReq = useDeleteRequirement();

  const items = data?.items ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  const openCount = items.filter((r) => r.status === "OPEN").length;
  const totalPositions = items.filter((r) => r.status === "OPEN").reduce((s, r) => s + r.positions, 0);
  const filledCount = items.filter((r) => r.status === "FILLED").length;

  function exportCsv() {
    const header = ["Requirement ID", "Title", "Client", "Vendor", "Location", "Skill", "Positions", "Max bill rate", "Status"];
    const lines = items.map((r) => [
      r.requirementCode, r.title, r.client?.name ?? "", r.vendor?.name ?? "",
      r.location ?? "", r.primarySkill ?? "", r.positions, r.maxBillRate ?? "", r.status,
    ].join(","));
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
        subtitle="Open positions from clients and vendors that consultants can be submitted against."
        actions={
          <>
            <Link href="/bench-sales" className="btn-secondary">← Bench Sales</Link>
            <button onClick={exportCsv} className="btn-secondary">⇩ Export CSV</button>
            <button onClick={() => setDialogMode("add")} className="btn-primary">＋ Add requirement</button>
          </>
        }
      />

      <section className="mb-[21px] grid grid-cols-2 gap-3.5 md:grid-cols-4">
        <Metric label="TOTAL REQUIREMENTS" value={data?.total ?? "…"} note="All time" />
        <Metric label="OPEN ON THIS PAGE" value={openCount} note="Accepting submissions" />
        <Metric label="OPEN POSITIONS" value={totalPositions} note="Seats to fill" />
        <Metric label="FILLED" value={filledCount} note="Placed" good />
      </section>

      <section className="filters">
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search title, ID, or skill" className="input min-w-[220px] flex-1" />
        <label className="filter-label">CLIENT
          <select value={clientId} onChange={(e) => { setClientId(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[150px]">
            <option value="">All clients</option>
            {clients?.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="filter-label">VENDOR
          <select value={vendorId} onChange={(e) => { setVendorId(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[150px]">
            <option value="">All vendors</option>
            {vendors?.items.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </label>
        <label className="filter-label">STATUS
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[140px]">
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{formatEnum(s)}</option>)}
          </select>
        </label>
        <span className="flex-1" />
        <button onClick={() => { setSearch(""); setStatus(""); setClientId(""); setVendorId(""); setPage(1); }} className="btn-secondary">Reset filters</button>
      </section>

      {error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}

      <Panel title="Requirement list" subtitle={data ? `${data.total} total` : "Loading…"}>
        <div className="overflow-auto">
          <table className="data-table min-w-[1050px]">
            <thead>
              <tr>
                {["Req ID", "Title", "Client", "Vendor", "Location", "Mode", "Primary skill", "Exp", "Positions", "Max rate", "Submissions", "Status", "Actions"].map((h) => <th key={h}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={13} message="Loading…" />
                : items.length === 0 ? <EmptyRow colSpan={13} message="No requirements match your filters." />
                : items.map((r) => (
                  <tr key={r.id}>
                    <td className="font-mono text-[12px]">{r.requirementCode}</td>
                    <td className="font-bold">{r.title}</td>
                    <td>{r.client?.name ?? "—"}</td>
                    <td>{r.vendor?.name ?? "—"}</td>
                    <td className="text-[12px]">{r.location ?? "—"}</td>
                    <td className="text-[12px]">{r.workMode ?? "—"}</td>
                    <td>{r.primarySkill ?? "—"}</td>
                    <td>{r.experienceYears ? `${Number(r.experienceYears)}y` : "—"}</td>
                    <td>{r.positions}</td>
                    <td>{Number(r.maxBillRate) > 0 ? `${money(Number(r.maxBillRate))}/hr` : "—"}</td>
                    <td>{r._count.submissions}</td>
                    <td><StatusPill status={r.status} /></td>
                    <td>
                      <div className="flex gap-1.5">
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
          title={dialogMode === "edit" ? "Edit requirement" : "Add requirement"}
          initial={dialogMode === "edit" && active ? {
            ...active,
            clientId: active.client?.id ?? "",
            vendorId: active.vendor?.id ?? "",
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
          title="Delete requirement"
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

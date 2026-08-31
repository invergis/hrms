"use client";

import { useState } from "react";
import Link from "next/link";
import {
  useC2CVendors, useCreateC2CVendor, useUpdateC2CVendor, useDeleteC2CVendor, type C2CVendor,
} from "@/hooks/use-c2c-vendors";
import { C2CVendorDialog } from "@/components/c2c-vendor-dialog";
import { EmployeesTabs } from "@/components/employees-tabs";
import { PageHeader, Panel, TableFoot, StatusPill, EmptyRow, ConfirmDialog } from "@/components/ui";
import { IconArrowLeft, IconPlus } from "@/components/icons";

const PAGE_SIZE = 20;
const STATUSES = ["ACTIVE", "INACTIVE", "BLACKLISTED"];

export default function C2CVendorsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [dialogMode, setDialogMode] = useState<"add" | "edit" | null>(null);
  const [active, setActive] = useState<C2CVendor | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<C2CVendor | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useC2CVendors({ search, status, page, pageSize: PAGE_SIZE });
  const createVendor = useCreateC2CVendor();
  const updateVendor = useUpdateC2CVendor(active?.id ?? "");
  const deleteVendor = useDeleteC2CVendor();

  const items = data?.items ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <div>
      <EmployeesTabs />
      <PageHeader
        title="C2C Clients"
        subtitle="C2C's own client directory — used only for the Client field on consultants, timesheets, and invoices. Kept separate from Bench Sales/Recruitment."
        actions={
          <>
            <Link href="/employees/c2c" className="btn-secondary"><IconArrowLeft /> C2C Employees</Link>
            <button onClick={() => setDialogMode("add")} className="btn-primary"><IconPlus /> Add client</button>
          </>
        }
      />

      <section className="filters">
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search client, contact, or ID" className="input min-w-[240px] flex-1" />
        <label className="filter-label">STATUS
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[140px]">
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
          </select>
        </label>
      </section>

      {error && <div className="mb-4 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}

      <Panel title="C2C clients" subtitle={data ? `${data.total} total` : "Loading…"}>
        <div className="overflow-auto">
          <table className="data-table min-w-[760px]">
            <thead>
              <tr>{["Client ID", "Name", "Contact", "Email", "Phone", "Status", "Actions"].map((h) => <th key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={7} message="Loading…" />
                : items.length === 0 ? <EmptyRow colSpan={7} message="No C2C clients yet — add your first one." />
                : items.map((v) => (
                  <tr key={v.id}>
                    <td className="font-mono text-[12px]">{v.vendorCode}</td>
                    <td className="font-bold">{v.name}</td>
                    <td>{v.contactName ?? "—"}</td>
                    <td className="text-[12px]">{v.email ?? "—"}</td>
                    <td className="text-[12px]">{v.phone ?? "—"}</td>
                    <td><StatusPill status={v.status} /></td>
                    <td>
                      <div className="flex gap-1.5">
                        <button onClick={() => { setActive(v); setDialogMode("edit"); }} className="icon-btn">Edit</button>
                        <button onClick={() => { setError(null); setDeleteTarget(v); }} className="icon-btn-danger">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <TableFoot showing={items.length} total={data?.total ?? 0} page={page} totalPages={totalPages}
          label="clients" onPrev={() => setPage((p) => p - 1)} onNext={() => setPage((p) => p + 1)} />
      </Panel>

      {dialogMode && (
        <C2CVendorDialog
          title={dialogMode === "edit" ? "Edit C2C client" : "Add C2C client"}
          initial={dialogMode === "edit" ? active ?? undefined : undefined}
          onCancel={() => { setDialogMode(null); setActive(null); }}
          onSave={(v) => {
            if (dialogMode === "edit" && active) updateVendor.mutate(v, { onSuccess: () => { setDialogMode(null); setActive(null); } });
            else createVendor.mutate(v, { onSuccess: () => setDialogMode(null) });
          }}
          isPending={createVendor.isPending || updateVendor.isPending}
          error={(createVendor.error as Error)?.message || (updateVendor.error as Error)?.message}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete C2C client"
          message={`Delete ${deleteTarget.name}?`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => deleteVendor.mutate(deleteTarget.id, {
            onSuccess: () => setDeleteTarget(null),
            onError: (e: any) => { setError(e.message); setDeleteTarget(null); },
          })}
          isPending={deleteVendor.isPending}
        />
      )}
    </div>
  );
}

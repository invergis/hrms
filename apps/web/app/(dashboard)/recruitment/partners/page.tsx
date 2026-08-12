"use client";

import { buildPayload, CLIENT_PAYLOAD, VENDOR_PAYLOAD } from "@/lib/build-payload";

import { useState } from "react";
import Link from "next/link";
import {
  useVendors, useCreateVendor, useUpdateVendor, useDeleteVendor,
  useClients, useCreateClient, useUpdateClient, useDeleteClient,
  type Vendor, type Client,
} from "@/hooks/use-bench-partners";
import { VendorDialog, ClientDialog } from "@/components/bench-partner-dialogs";
import { PageHeader, Panel, TableFoot, StatusPill, EmptyRow, ConfirmDialog } from "@/components/ui";
import { IconArrowLeft, IconDownload, IconPlus, IconSearch, IconRefresh, IconUsers, IconDollar, IconWallet, IconReceipt, IconTrendingUp, IconChart, IconCalendar, IconBriefcase, IconTarget, IconFileText, IconUser } from "@/components/icons";
import { RecruitmentTabs } from "@/components/recruitment-tabs";

const PAGE_SIZE = 15;
const STATUSES = ["ACTIVE", "INACTIVE", "BLACKLISTED"];

export default function PartnersPage() {
  const [tab, setTab] = useState<"vendors" | "clients">("vendors");

  return (
    <div>
      <PageHeader
        title="Vendors & Clients"
        subtitle="Manage the vendor and client relationships behind your requirements."
      />

      <RecruitmentTabs />

      <div className="mb-[19px] flex flex-wrap gap-[7px] rounded-[11px] border border-line bg-white p-3.5">
        {(["vendors", "clients"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-full border px-[13px] py-2 text-[12.5px] font-semibold capitalize transition-colors ${
              tab === t ? "border-blue bg-blue text-white" : "border-line bg-white text-[#526176] hover:bg-[#f3f6fb]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "vendors" ? <VendorsTab /> : <ClientsTab />}
    </div>
  );
}

function VendorsTab() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [primeOnly, setPrimeOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [dialogMode, setDialogMode] = useState<"add" | "edit" | null>(null);
  const [active, setActive] = useState<Vendor | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Vendor | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useVendors({ search, status, isPrimeVendor: primeOnly || undefined, page, pageSize: PAGE_SIZE });
  const createVendor = useCreateVendor();
  const updateVendor = useUpdateVendor(active?.id ?? "");
  const deleteVendor = useDeleteVendor();

  const items = data?.items ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <div className="space-y-3">
      <section className="filters">
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search vendor, contact, or email" className="input min-w-[240px] flex-1" />
        <label className="filter-label">STATUS
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[140px]">
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 text-[12px] font-semibold text-muted">
          <input type="checkbox" checked={primeOnly} onChange={(e) => { setPrimeOnly(e.target.checked); setPage(1); }} />
          Prime vendors only
        </label>
        <span className="flex-1" />
        <button onClick={() => setDialogMode("add")} className="btn-primary"><IconPlus /> Add vendor</button>
      </section>

      {error && <div className="rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}

      <Panel title="Vendors" subtitle={data ? `${data.total} total` : "Loading…"}>
        <div className="overflow-auto">
          <table className="data-table min-w-[900px]">
            <thead>
              <tr>
                {["Vendor ID", "Company Name", "Contact Person", "Email", "Phone", "Vendor Type", "Agreement End", "Requirements", "Status", "Actions"].map((h) => <th key={h}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={10} message="Loading…" />
                : items.length === 0 ? <EmptyRow colSpan={10} message="No vendors yet — add your first one." />
                : items.map((v) => (
                  <tr key={v.id}>
                    <td className="font-mono text-[12px]">{v.vendorCode}</td>
                    <td className="font-bold">{v.name}</td>
                    <td>{v.contactName ?? "—"}</td>
                    <td className="text-[12px]">{v.email ?? "—"}</td>
                    <td className="text-[12px]">{v.phone ?? "—"}</td>
                    <td className="text-[12px]">
                      {v.vendorType ?? (v.isPrimeVendor ? "Prime" : "—")}
                      {v.isPrimeVendor && v.vendorType && <span className="ml-1 status-positive">Prime</span>}
                    </td>
                    <td className="text-[12px]">
                      {v.agreementEnd
                        ? <span className={new Date(v.agreementEnd) < new Date() ? "font-bold text-bad" : ""}>
                            {new Date(v.agreementEnd).toLocaleDateString()}
                          </span>
                        : "—"}
                    </td>
                    <td>{v._count.requirements}</td>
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
          label="vendors" onPrev={() => setPage((p) => p - 1)} onNext={() => setPage((p) => p + 1)} />
      </Panel>

      {dialogMode && (
        <VendorDialog
          title={dialogMode === "edit" ? "Edit vendor" : "Add vendor"}
          initial={dialogMode === "edit" ? active : undefined}
          onCancel={() => { setDialogMode(null); setActive(null); }}
          onSave={(v) => {
            if (dialogMode === "edit" && active) updateVendor.mutate(buildPayload(v, VENDOR_PAYLOAD) as any, { onSuccess: () => { setDialogMode(null); setActive(null); } });
            else createVendor.mutate(buildPayload(v, VENDOR_PAYLOAD) as any, { onSuccess: () => setDialogMode(null) });
          }}
          isPending={createVendor.isPending || updateVendor.isPending}
          error={(createVendor.error as Error)?.message || (updateVendor.error as Error)?.message}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete vendor"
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

function ClientsTab() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [dialogMode, setDialogMode] = useState<"add" | "edit" | null>(null);
  const [active, setActive] = useState<Client | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useClients({ search, status, page, pageSize: PAGE_SIZE });
  const createClient = useCreateClient();
  const updateClient = useUpdateClient(active?.id ?? "");
  const deleteClient = useDeleteClient();

  const items = data?.items ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <div className="space-y-3">
      <section className="filters">
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search client or industry" className="input min-w-[240px] flex-1" />
        <label className="filter-label">STATUS
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[140px]">
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
          </select>
        </label>
        <span className="flex-1" />
        <button onClick={() => setDialogMode("add")} className="btn-primary"><IconPlus /> Add client</button>
      </section>

      {error && <div className="rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}

      <Panel title="Clients" subtitle={data ? `${data.total} total` : "Loading…"}>
        <div className="overflow-auto">
          <table className="data-table min-w-[900px]">
            <thead>
              <tr>
                {["Client ID", "Client Name", "End Client", "Industry", "Contact Person", "Hiring Manager", "Email", "Active Requirements", "Status", "Actions"].map((h) => <th key={h}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={10} message="Loading…" />
                : items.length === 0 ? <EmptyRow colSpan={10} message="No clients yet — add your first one." />
                : items.map((c) => (
                  <tr key={c.id}>
                    <td className="font-mono text-[12px]">{c.clientCode}</td>
                    <td className="font-bold">{c.name}</td>
                    <td className="text-[12px]">{c.endClient ?? "—"}</td>
                    <td>{c.industry ?? "—"}</td>
                    <td>{c.contactName ?? "—"}</td>
                    <td className="text-[12px]">{c.hiringManager ?? "—"}</td>
                    <td className="text-[12px]">{c.email ?? "—"}</td>
                    <td>{c._count.requirements}</td>
                    <td><StatusPill status={c.status} /></td>
                    <td>
                      <div className="flex gap-1.5">
                        <button onClick={() => { setActive(c); setDialogMode("edit"); }} className="icon-btn">Edit</button>
                        <button onClick={() => { setError(null); setDeleteTarget(c); }} className="icon-btn-danger">Delete</button>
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
        <ClientDialog
          title={dialogMode === "edit" ? "Edit client" : "Add client"}
          initial={dialogMode === "edit" ? active : undefined}
          onCancel={() => { setDialogMode(null); setActive(null); }}
          onSave={(v) => {
            if (dialogMode === "edit" && active) updateClient.mutate(buildPayload(v, CLIENT_PAYLOAD) as any, { onSuccess: () => { setDialogMode(null); setActive(null); } });
            else createClient.mutate(buildPayload(v, CLIENT_PAYLOAD) as any, { onSuccess: () => setDialogMode(null) });
          }}
          isPending={createClient.isPending || updateClient.isPending}
          error={(createClient.error as Error)?.message || (updateClient.error as Error)?.message}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete client"
          message={`Delete ${deleteTarget.name}?`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => deleteClient.mutate(deleteTarget.id, {
            onSuccess: () => setDeleteTarget(null),
            onError: (e: any) => { setError(e.message); setDeleteTarget(null); },
          })}
          isPending={deleteClient.isPending}
        />
      )}
    </div>
  );
}

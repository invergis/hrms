"use client";

import { useState } from "react";
import Link from "next/link";
import {
  usePipeline, useCandidates, useCreateCandidate, useUpdateCandidate,
  useMoveStage, useHireCandidate, useDeleteCandidate,
  type Candidate, type CandidateStage,
} from "@/hooks/use-recruitment";
import { useRequirementList } from "@/hooks/use-requirements";
import { CandidateDialog, MoveStageDialog, HireDialog } from "@/components/recruitment-dialogs";
import { RecruitmentTabs } from "@/components/recruitment-tabs";
import { PageHeader, Panel, Avatar, EmptyRow, ConfirmDialog } from "@/components/ui";

const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);

const stageStyle: Record<string, string> = {
  APPLIED: "border-slate-300",
  SCREENING: "border-blue-300",
  INTERVIEW: "border-purple-300",
  OFFER: "border-amber-300",
  HIRED: "border-green-400",
  REJECTED: "border-red-300",
};

export default function PipelinePage() {
  return (
    <div>
      <PageHeader title="Pipeline" subtitle="Move candidates through your hiring stages." />
      <RecruitmentTabs />
      <PipelineView />
    </div>
  );
}

function PipelineView() {
  const [jobFilter, setJobFilter] = useState("");
  const [moveTarget, setMoveTarget] = useState<{ candidate: Candidate; toStage: CandidateStage } | null>(null);
  const [hireTarget, setHireTarget] = useState<Candidate | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const { data: pipeline, isLoading } = usePipeline(jobFilter || undefined);
  const { data: requirements } = useRequirementList({ pageSize: 200 });
  const moveStage = useMoveStage();
  const hire = useHireCandidate();
  const createCandidate = useCreateCandidate();

  const nextStage: Record<string, CandidateStage | null> = {
    APPLIED: "SCREENING", SCREENING: "INTERVIEW", INTERVIEW: "OFFER", OFFER: "HIRED", HIRED: null, REJECTED: null,
  };

  return (
    <div className="space-y-3">
      <section className="filters">
        <select value={jobFilter} onChange={(e) => setJobFilter(e.target.value)} className="input min-w-[150px]">
          <option value="">All requirements</option>
          {requirements?.items.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
        </select>
        <button onClick={() => setAddOpen(true)} className="btn-primary ml-auto">＋ Add Candidate</button>
      </section>

      {isLoading ? (
        <div className="py-8 text-center text-sm text-slate-400">Loading pipeline…</div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {pipeline?.map((col) => (
            <div key={col.stage} className="rounded-xl border border-border bg-slate-50 p-2">
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-xs font-semibold">{col.stage}</span>
                <span className="rounded-full bg-white px-2 py-0.5 text-xs text-slate-500">{col.count}</span>
              </div>
              <div className="space-y-2">
                {col.candidates.length === 0 ? (
                  <p className="px-1 py-3 text-xs text-slate-400">Empty</p>
                ) : col.candidates.map((c) => (
                  <div key={c.id} className={`rounded-lg border-l-4 bg-white p-2 shadow-sm ${stageStyle[c.stage]}`}>
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-[10px] font-medium">{c.initials}</span>
                      <Link href={`/recruitment/candidates/${c.id}`} className="text-xs font-medium hover:underline">{c.name}</Link>
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500">{c.requirement?.title}</div>
                    {c.rating && <div className="mt-0.5 text-[11px] text-amber-600">{"★".repeat(c.rating)}</div>}
                    {!["HIRED", "REJECTED"].includes(c.stage) && (
                      <div className="mt-2 flex gap-1">
                        {nextStage[c.stage] === "HIRED" ? (
                          <button onClick={() => setHireTarget(c)} className="rounded bg-green-600 px-2 py-0.5 text-[11px] text-white">Hire</button>
                        ) : nextStage[c.stage] ? (
                          <button onClick={() => setMoveTarget({ candidate: c, toStage: nextStage[c.stage]! })} className="rounded bg-primary px-2 py-0.5 text-[11px] text-primary-foreground">
                            → {nextStage[c.stage]}
                          </button>
                        ) : null}
                        <button onClick={() => setMoveTarget({ candidate: c, toStage: "REJECTED" })} className="rounded border border-red-300 px-2 py-0.5 text-[11px] text-red-600">Reject</button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {moveTarget && (
        <MoveStageDialog
          candidate={moveTarget.candidate}
          toStage={moveTarget.toStage}
          onCancel={() => setMoveTarget(null)}
          onConfirm={(d) => moveStage.mutate({ id: moveTarget.candidate.id, ...d }, { onSuccess: () => setMoveTarget(null) })}
          isPending={moveStage.isPending}
          error={(moveStage.error as Error)?.message}
        />
      )}

      {hireTarget && (
        <HireDialog
          candidate={hireTarget}
          onCancel={() => setHireTarget(null)}
          onConfirm={(d) => hire.mutate({ id: hireTarget.id, ...d }, { onSuccess: () => setHireTarget(null) })}
          isPending={hire.isPending}
          error={(hire.error as Error)?.message}
        />
      )}

      {addOpen && (
        <CandidateDialog
          title="Add candidate"
          defaultJobId={jobFilter || undefined}
          onCancel={() => setAddOpen(false)}
          onSave={(v) => createCandidate.mutate(v, { onSuccess: () => setAddOpen(false) })}
          isPending={createCandidate.isPending}
          error={(createCandidate.error as Error)?.message}
        />
      )}
    </div>
  );
}MODEOF

cat > 'apps/web/app/(dashboard)/recruitment/partners/page.tsx' << 'MODEOF'
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  useVendors, useCreateVendor, useUpdateVendor, useDeleteVendor,
  useClients, useCreateClient, useUpdateClient, useDeleteClient,
  type Vendor, type Client,
} from "@/hooks/use-bench-partners";
import { VendorDialog, ClientDialog } from "@/components/bench-partner-dialogs";
import { PageHeader, Panel, TableFoot, StatusPill, EmptyRow, ConfirmDialog } from "@/components/ui";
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
        <button onClick={() => setDialogMode("add")} className="btn-primary">＋ Add vendor</button>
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
            if (dialogMode === "edit" && active) updateVendor.mutate(v, { onSuccess: () => { setDialogMode(null); setActive(null); } });
            else createVendor.mutate(v, { onSuccess: () => setDialogMode(null) });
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
        <button onClick={() => setDialogMode("add")} className="btn-primary">＋ Add client</button>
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
            if (dialogMode === "edit" && active) updateClient.mutate(v, { onSuccess: () => { setDialogMode(null); setActive(null); } });
            else createClient.mutate(v, { onSuccess: () => setDialogMode(null) });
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

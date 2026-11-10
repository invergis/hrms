"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  useEmployee, useEmployeeCashSurplus, useEmployeeSummary, useDeleteEmployee, useRestoreEmployee, useRelatedCounts,
  useEmployeeDocuments, useEmployeeActivity, type EmployeeDetail, type EmployeeDocument,
} from "@/hooks/use-employees";
import { usePayrollList } from "@/hooks/use-payroll";
import { useCan } from "@/hooks/use-permissions";
import { PersonTimesheets } from "@/components/person-timesheets";
import { DeleteEmployeeDialog } from "@/components/employee-delete-dialog";
import { FileUpload } from "@/components/file-upload";
import { downloadFile } from "@/hooks/use-file-upload";
import { Panel, DialogShell, EmptyRow, InfoTip, StatusPill, formatEnum } from "@/components/ui";
import { formatMoney, formatSurplus, periodRange, surplusColor, type SurplusPeriod } from "@/lib/cash-surplus";
import { IconArrowLeft, IconDownload, IconPlus, IconFileText, IconMore } from "@/components/icons";
import { EditableSection } from "@/components/employee-section";
import {
  departmentOptions, employmentLabel, formatDate, locationText, money, rate, tenure, workModeLabel, type FieldKey,
} from "@/components/employee-ui";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "personal", label: "Personal details" },
  { id: "employment", label: "Employment" },
  { id: "compensation", label: "Compensation" },
  { id: "documents", label: "Documents" },
  { id: "activity", label: "Activity" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const LEAVE_WARNING = "You have unsaved changes in this section. Leave without saving?";

/** How a field reads on the profile. */
function display(key: FieldKey, e: EmployeeDetail): React.ReactNode {
  switch (key) {
    case "employment": return employmentLabel(e.employment);
    case "workMode": return workModeLabel(e.workMode);
    case "status": return e.status === "ACTIVE" ? "Active" : "Inactive";
    case "startDate": return e.startDate ? `${formatDate(e.startDate)} · ${tenure(e.startDate)}` : "";
    case "dob": return formatDate(e.dob);
    case "hourlyRate": return rate(e.hourlyRate);
    case "vendorRate": return rate(e.vendorRate);
    case "ssn": return e.ssnMasked ? <span className="font-mono">{e.ssnMasked}</span> : "";
    case "email": return e.email ? <a href={`mailto:${e.email}`} className="text-link no-underline hover:underline">{e.email}</a> : "";
    case "phone": return e.phone ? <a href={`tel:${e.phone}`} className="text-link no-underline hover:underline">{e.phone}</a> : "";
    default: return (e as unknown as Record<string, string | null | undefined>)[key] ?? "";
  }
}

export default function EmployeeProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { can } = useCan();
  const canEdit = can("EMPLOYEES", "edit");
  const canDelete = can("EMPLOYEES", "delete");

  const [tab, setTab] = useState<TabId>("overview");
  const [editing, setEditing] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const { data: e, isLoading, isError } = useEmployee(id);
  const { data: summary } = useEmployeeSummary();
  const { data: relatedCounts } = useRelatedCounts(deleteOpen ? id : undefined);
  const deleteEmployee = useDeleteEmployee();
  const restore = useRestoreEmployee();
  const departments = departmentOptions(summary?.departments);

  // Deep links: ?tab=personal (the old /edit route lands here).
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t && TABS.some((x) => x.id === t)) setTab(t as TabId);
  }, []);

  // Warn before closing the page with unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const warn = (ev: BeforeUnloadEvent) => { ev.preventDefault(); ev.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const confirmLeave = () => !dirty || window.confirm(LEAVE_WARNING);

  function openTab(t: TabId) {
    if (t === tab || !confirmLeave()) return;
    setEditing(null); setDirty(false); setTab(t);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", t);
    window.history.replaceState(null, "", url);
  }
  function startEdit(section: string) {
    if (!confirmLeave()) return;
    setDirty(false); setEditing(section);
  }
  const doneEditing = () => { setEditing(null); setDirty(false); };
  const onDirtyChange = useCallback((d: boolean) => setDirty(d), []);

  if (isError) {
    return (
      <div className="py-16 text-center">
        <p className="mb-3 text-muted">This employee couldn&apos;t be found.</p>
        <Link href="/employees" className="btn-secondary">Back to employees</Link>
      </div>
    );
  }
  if (isLoading || !e) return <ProfileSkeleton />;

  const deleted = !!e.deleted && e.deleted !== "NONE";
  const sectionProps = {
    employee: e, departments, onDone: doneEditing, onDirtyChange, display, canEdit: canEdit && !deleted,
  };
  const section = (key: string, title: string, keys: FieldKey[], description?: string, labels?: Parameters<typeof EditableSection>[0]["labels"]) => (
    <EditableSection
      key={key} {...sectionProps} title={title} keys={keys} description={description} labels={labels}
      editing={editing === key} onEdit={() => startEdit(key)}
    />
  );

  return (
    <div>
      <Link
        href="/employees" onClick={(ev) => { if (!confirmLeave()) ev.preventDefault(); }}
        className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted no-underline hover:text-ink"
      >
        <IconArrowLeft /> Employees
      </Link>

      {deleted && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-[10px] bg-bad-bg px-4 py-3 text-[13px] text-bad">
          <span className="font-semibold">This employee has been deleted.</span>
          {canEdit && <button onClick={() => restore.mutate(id)} className="btn-secondary">Restore employee</button>}
        </div>
      )}

      {/* Identity and quick actions */}
      <header className="mb-6 flex flex-wrap items-start gap-x-5 gap-y-4">
        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-blue-soft text-[20px] font-bold text-blue sm:h-[72px] sm:w-[72px] sm:text-[22px]">
          {e.initials}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="m-0 text-[22px] font-bold tracking-[-.5px] sm:text-[24px]">{e.name}</h1>
            <span className={e.status === "ACTIVE" ? "status-positive" : "status-neutral"}>{e.status === "ACTIVE" ? "Active" : "Inactive"}</span>
          </div>
          <p className="m-0 mt-1 text-[14px] text-[#3d4f69]">
            {[e.title, e.department].filter(Boolean).join(" · ")}
          </p>
          <p className="m-0 mt-1 text-[12.5px] text-muted">
            {[e.employeeCode, employmentLabel(e.employment), locationText(e), e.startDate && `Joined ${formatDate(e.startDate)}`].filter(Boolean).join(" · ")}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {e.email && <a href={`mailto:${e.email}`} className="icon-btn no-underline">Email</a>}
            {e.phone && <a href={`tel:${e.phone}`} className="icon-btn no-underline">Call</a>}
            {e.email && (
              <button
                onClick={() => { navigator.clipboard?.writeText(e.email!).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }); }}
                className="icon-btn"
              >
                {copied ? "Copied" : "Copy email"}
              </button>
            )}
          </div>
        </div>
        {canDelete && !deleted && (
          <div className="relative">
            <button
              onClick={() => setMenuOpen((o) => !o)} aria-haspopup="menu" aria-expanded={menuOpen}
              className="btn-secondary" aria-label="More actions"
            >
              <IconMore />
            </button>
            {menuOpen && (
              <div role="menu" className="absolute right-0 top-full z-20 mt-1.5 w-[190px] overflow-hidden rounded-[8px] border border-line bg-white py-1 shadow-[0_4px_16px_rgba(22,35,58,.08)]">
                <button
                  role="menuitem" onClick={() => { setMenuOpen(false); setDeleteOpen(true); }}
                  className="block w-full cursor-pointer border-0 bg-transparent px-4 py-2.5 text-left text-[13px] text-bad hover:bg-bad-bg"
                >
                  Delete employee
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      <div className="tabs" role="tablist" aria-label="Employee profile">
        {TABS.map((t) => (
          <button
            key={t.id} role="tab" aria-selected={tab === t.id} id={`tab-${t.id}`} aria-controls={`panel-${t.id}`}
            onClick={() => openTab(t.id)} className={`tab ${tab === t.id ? "tab-active" : "tab-idle"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "overview" && <Overview e={e} onOpen={openTab} />}

        {tab === "personal" && (
          <div className="grid gap-5">
            {section("contact", "Contact information", ["email", "phone", "address", "emergencyContact"], "How to reach them, and who to call in an emergency.")}
            {section("personal", "Personal information", ["name", "gender", "dob"], "Private to HR. The date of birth isn't shown in change history.")}
          </div>
        )}

        {tab === "employment" && (
          <div className="grid gap-5">
            {section("role", "Role", ["title", "department", "employeeCode"], "How they appear in the directory.")}
            {section("terms", "Employment terms", ["employment", "status", "startDate", "workLocation", "workMode"],
              "The joining date limits which months can have timesheets.")}
            <div>
              <h2 className="mb-3 mt-2 text-[15px] font-semibold">Timesheets</h2>
              <PersonTimesheets type="W2" id={id} />
            </div>
          </div>
        )}

        {tab === "compensation" && (
          <div className="grid gap-5">
            {section("rates", "Pay rates", ["hourlyRate", "vendorRate"], "Per hour. They pre-fill pay and bill rates on new timesheets.")}
            {section("compliance", "Compliance", ["visa", "ssn"], "Sensitive details, stored encrypted.", {
              ssn: { label: "Replace SSN", hint: e.ssnMasked ? `Leave blank to keep the current SSN (${e.ssnMasked}).` : "Stored encrypted and only ever shown masked." },
            })}
            <PayrollHistory employeeId={id} />
          </div>
        )}

        {tab === "documents" && <DocumentsTab employeeId={id} />}
        {tab === "activity" && <ActivityTab employeeId={id} />}
      </div>

      {deleteOpen && (
        <DeleteEmployeeDialog
          title="Delete employee"
          targetLabel={e.name}
          relatedCounts={relatedCounts}
          isPending={deleteEmployee.isPending}
          onCancel={() => setDeleteOpen(false)}
          onConfirm={(d) => deleteEmployee.mutate({ id, ...d }, { onSuccess: () => setDeleteOpen(false) })}
        />
      )}
    </div>
  );
}

// ------------------------------------------------------------- overview

function Overview({ e, onOpen }: { e: EmployeeDetail; onOpen: (t: TabId) => void }) {
  const { data: activity } = useEmployeeActivity(e.id);
  // This period applies to Cash Surplus, Total pay and Employer liability; the
  // other cards stay all-time. Cash Surplus's note spells out its two figures.
  const [period, setPeriod] = useState<SurplusPeriod>("all");
  const [custom, setCustom] = useState({ from: "", to: "" });
  const range = period === "all" ? {} : period === "custom" ? custom : periodRange(period);
  const customProblem = period !== "custom" ? null
    : !custom.from || !custom.to ? "Choose a start and end date"
    : custom.from > custom.to ? "The start date is after the end date"
    : null;
  const { data: surplus } = useEmployeeCashSurplus(e.id, range, !customProblem);
  const surplusValue = customProblem ? "—"
    : !surplus ? "…"
    : <span style={{ color: surplusColor(surplus.cashSurplus) }}>{formatSurplus(surplus.cashSurplus)}</span>;
  const surplusNote = (
    <span className="metric-note-neutral">
      {customProblem ?? (surplus ? `${formatMoney(surplus.paymentsReceived)} received − ${formatMoney(surplus.payrollCost)} payroll` : "")}
    </span>
  );
  const periodValue = (amount?: number) => customProblem ? "—" : !surplus ? "…" : formatMoney(amount ?? 0);
  const periodNote = (text: string) => (
    <span className="metric-note-neutral">{customProblem ?? text}</span>
  );
  const facts: [string, React.ReactNode][] = [
    ["Job title", e.title],
    ["Department", e.department],
    ["Employment type", employmentLabel(e.employment)],
    ["Date of joining", e.startDate ? formatDate(e.startDate) : ""],
    ["Time with company", tenure(e.startDate)],
    ["Work location", locationText(e)],
    ["Work authorization", e.visa],
    ["Hourly pay rate", rate(e.hourlyRate)],
  ];
  const trend = (t?: number | null, invert?: boolean) => {
    if (t === null || t === undefined) return <span className="metric-note-neutral">No prior month to compare</span>;
    const good = invert ? t <= 0 : t >= 0;
    return <span className={`text-[12px] font-medium ${good ? "text-good" : "text-bad"}`}>{t >= 0 ? "↑" : "↓"} {Math.abs(t).toFixed(0)}% vs last 30 days</span>;
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="grid content-start gap-6">
        <section className="panel">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="m-0 text-[15px] font-semibold">At a glance</h2>
            <button onClick={() => onOpen("employment")} className="btn-link text-[12.5px]">Employment details</button>
          </div>
          <dl className="m-0 grid grid-cols-1 gap-x-8 px-5 py-2 sm:grid-cols-2">
            {facts.map(([label, value]) => (
              <div key={label} className="grid gap-0.5 border-b border-line/60 py-3">
                <dt className="text-[12px] text-muted">{label}</dt>
                <dd className="m-0 text-[13.5px] font-medium">{value || <span className="font-normal text-muted">Not provided</span>}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-label="Financial summary">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="m-0 text-[15px] font-semibold">Financial summary</h2>
            <div className="flex flex-wrap items-center gap-2">
              <label className="filter-label flex items-center gap-2">
                PERIOD
                <select value={period} onChange={(ev) => setPeriod(ev.target.value as SurplusPeriod)} className="input">
                  <option value="month">This month</option>
                  <option value="previous">Previous month</option>
                  <option value="custom">Custom range</option>
                  <option value="all">All time</option>
                </select>
              </label>
              {period === "custom" && (
                <>
                  <input type="date" aria-label="From" value={custom.from} onChange={(ev) => setCustom((c) => ({ ...c, from: ev.target.value }))} className="input" />
                  <input type="date" aria-label="To" value={custom.to} onChange={(ev) => setCustom((c) => ({ ...c, to: ev.target.value }))} className="input" />
                </>
              )}
            </div>
          </div>
          <div className="metric-row mb-0 sm:grid-cols-2 xl:grid-cols-3">
            {[
              ["Payroll cost", money(e.payrollCost), trend(e.trends?.payroll, true)],
              ["Total invoices", money(e.invoiceTotal ?? 0), (
                <span key="n" className="grid gap-0.5">
                  {trend(e.trends?.invoices)}
                  <span className="metric-note-neutral">
                    {e.invoiceCount ?? 0} invoice{e.invoiceCount === 1 ? "" : "s"} billed to clients
                  </span>
                </span>
              )],
              ["Payments received", money(e.paymentsReceived ?? 0), (
                <span key="n" className="grid gap-0.5">
                  {trend(e.trends?.payments)}
                  <span className="metric-note-neutral">
                    {e.invoiceTotal
                      ? `${Math.round(((e.paymentsReceived ?? 0) / e.invoiceTotal) * 100)}% collected`
                      : "Nothing invoiced yet"}
                  </span>
                </span>
              )],
              ["Total pay", periodValue(surplus?.totalPay), periodNote("Tax withheld + deductions + net pay")],
              ["Employer liability", periodValue(surplus?.employerLiability), periodNote("Employer taxes and contributions")],
              ["Cash surplus", surplusValue, surplusNote],
              ["Outstanding", money(e.outstanding ?? 0), (
                <span key="n" className="metric-note-neutral">Invoiced but not yet paid</span>
              )],
              ["Profit", money(e.profit), trend(e.trends?.profit)],
              ["Other expenses", money(e.expenseCost), <span key="n" className="metric-note-neutral">All time</span>],
            ].map(([label, value, note]) => (
              <div key={label as string} className="metric">
                <div className="min-w-0">
                  <div className="metric-label">
                    {label}
                    {label === "Total pay" && (
                      <InfoTip text="Tax withheld + employee deductions + net pay, on finalized payroll in the selected period. Excludes employer taxes and liabilities." />
                    )}
                    {label === "Employer liability" && (
                      <InfoTip text="Employer payroll taxes and contributions on finalized payroll in the selected period, such as employer Social Security, Medicare, FUTA and SUTA. Excludes employee withholdings and other employer costs. Counted once per payroll record." />
                    )}
                    {label === "Cash surplus" && (
                      <InfoTip text="Payments actually received for this employee, minus payroll cost including employer liabilities. Partial payments count on the day they arrive. Only finalized payroll counts. Not profit or a bank balance." />
                    )}
                  </div>
                  <div className={`metric-value ${label === "Profit" && e.profit < 0 ? "text-bad" : ""}`}>{value}</div>
                  {note}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="grid content-start gap-6">
        <section className="panel">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="m-0 text-[15px] font-semibold">Contact</h2>
            <button onClick={() => onOpen("personal")} className="btn-link text-[12.5px]">Personal details</button>
          </div>
          <dl className="m-0 px-5 py-2">
            {([["Email", display("email", e)], ["Phone", display("phone", e)], ["Emergency contact", e.emergencyContact]] as [string, React.ReactNode][]).map(([l, v]) => (
              <div key={l} className="grid gap-0.5 border-b border-line/60 py-3 last:border-0">
                <dt className="text-[12px] text-muted">{l}</dt>
                <dd className="m-0 break-words text-[13.5px] font-medium">{v || <span className="font-normal text-muted">Not provided</span>}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="panel">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="m-0 text-[15px] font-semibold">Recent activity</h2>
            <button onClick={() => onOpen("activity")} className="btn-link text-[12.5px]">View all</button>
          </div>
          <ul className="m-0 list-none px-5 py-3">
            {(activity ?? []).slice(0, 4).map((a) => (
              <li key={a.id} className="py-2">
                <div className="text-[13px] font-semibold">{a.action}</div>
                <div className="text-[12px] text-muted">{when(a.createdAt)}{a.actorName ? ` · ${a.actorName}` : ""}</div>
              </li>
            ))}
            {activity && activity.length === 0 && <li className="py-2 text-[13px] text-muted">No activity yet.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });

// ------------------------------------------------------------- compensation

function PayrollHistory({ employeeId }: { employeeId: string }) {
  const { data, isLoading } = usePayrollList({ employeeId, pageSize: 50 });
  const items = data?.items ?? [];
  const totalNet = items.reduce((s, p) => s + Number(p.net ?? 0), 0);
  return (
    <Panel title="Payroll history" subtitle={items.length ? `${items.length} pay run${items.length === 1 ? "" : "s"} · ${money(totalNet)} net paid` : undefined}>
      <div className="overflow-x-auto">
        <table className="data-table min-w-[760px]">
          <thead>
            <tr>{["Payroll ID", "Pay period", "Total pay", "Net pay", "Method", "Status", "Paid on"].map((h) => <th key={h}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {isLoading ? <EmptyRow colSpan={7} message="Loading…" />
              : items.length === 0 ? <EmptyRow colSpan={7} message="No payroll has been run for this employee yet." />
              : items.map((p) => (
                <tr key={p.id}>
                  <td className="font-mono text-[12px]">{p.payrollCode}</td>
                  <td className="whitespace-nowrap text-[12.5px] text-muted">{formatDate(p.periodStart)} – {formatDate(p.periodEnd)}</td>
                  <td>{money(p.totalPay)}</td>
                  <td className="font-semibold">{money(p.net)}</td>
                  <td className="text-[12.5px]">{formatEnum(p.method)}</td>
                  <td><StatusPill status={p.status} /></td>
                  <td className="whitespace-nowrap text-[12.5px]">{formatDate(p.payrollDate)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

// ------------------------------------------------------------- documents

const DOC_TYPES = ["Resume", "Offer Letter", "ID Proof", "Contract", "Certification", "Other"];
const docStatusStyle: Record<string, string> = { VERIFIED: "status-positive", PENDING: "status-pending", REJECTED: "status-negative" };

function DocumentsTab({ employeeId }: { employeeId: string }) {
  const docs = useEmployeeDocuments(employeeId);
  const [addOpen, setAddOpen] = useState(false);
  const items = docs.list.data ?? [];

  return (
    <>
      <Panel
        title="Documents"
        subtitle={items.length ? `${items.length} file${items.length === 1 ? "" : "s"}` : "Offer letters, IDs, contracts and certifications."}
        action={<button onClick={() => setAddOpen(true)} className="btn-secondary"><IconPlus /> Add document</button>}
      >
        <div className="px-5 pb-5">
          {docs.list.isLoading ? (
            <p className="py-8 text-center text-muted">Loading…</p>
          ) : items.length === 0 ? (
            <div className="grid justify-items-center py-10 text-center">
              <p className="m-0 text-[13px] text-muted">No documents yet.</p>
              <button onClick={() => setAddOpen(true)} className="btn-link mt-2 text-[13px]">Upload the first one</button>
            </div>
          ) : (
            <ul className="m-0 grid list-none gap-2 p-0">
              {items.map((d: EmployeeDocument) => (
                <li key={d.id} className="flex flex-wrap items-center gap-3 rounded-[10px] border border-line px-3.5 py-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[9px] bg-blue-soft text-blue"><IconFileText size={17} /></span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13.5px] font-semibold">{d.fileName}</div>
                    <div className="text-[12px] text-muted">{d.docType} · uploaded {formatDate(d.createdAt)}</div>
                  </div>
                  <span className={docStatusStyle[d.status]}>{d.status.charAt(0) + d.status.slice(1).toLowerCase()}</span>
                  {d.status === "PENDING" && (
                    <button onClick={() => docs.setStatus.mutate({ docId: d.id, status: "VERIFIED" })} className="icon-btn">Verify</button>
                  )}
                  <button
                    onClick={() => downloadFile(`/api/employees/${employeeId}/documents/${d.id}/download`)}
                    className="icon-btn" aria-label={`Download ${d.fileName}`}
                  >
                    <IconDownload size={14} />
                  </button>
                  <button onClick={() => docs.remove.mutate(d.id)} className="icon-btn-danger">Remove</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Panel>

      {addOpen && (
        <AddDocumentDialog
          employeeId={employeeId}
          onCancel={() => setAddOpen(false)}
          onSave={(doc) => docs.add.mutate(doc, { onSuccess: () => setAddOpen(false) })}
          isPending={docs.add.isPending}
        />
      )}
    </>
  );
}

function AddDocumentDialog({ employeeId, onCancel, onSave, isPending }: {
  employeeId: string;
  onCancel: () => void;
  onSave: (d: { docType: string; fileName: string; s3Key: string; sizeBytes?: number }) => void;
  isPending?: boolean;
}) {
  const [docType, setDocType] = useState("Resume");
  const [uploaded, setUploaded] = useState<{ key: string; fileName: string; sizeBytes: number } | null>(null);

  return (
    <DialogShell
      title="Add document"
      onCancel={onCancel}
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button
            onClick={() => uploaded && onSave({ docType, fileName: uploaded.fileName, s3Key: uploaded.key, sizeBytes: uploaded.sizeBytes })}
            disabled={isPending || !uploaded} className="btn-primary"
          >
            {isPending ? "Saving…" : "Add document"}
          </button>
        </>
      }
    >
      <label className="field-label">
        Document type
        <select className="input h-10 w-full" value={docType} onChange={(ev) => setDocType(ev.target.value)}>
          {DOC_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </label>
      <div className="mt-4">
        <div className="mb-1.5 text-[12px] font-semibold text-[#526176]">File</div>
        {uploaded ? (
          <div className="flex items-center justify-between rounded-lg bg-good-bg px-3 py-2.5">
            <span className="font-semibold text-good">✓ {uploaded.fileName}</span>
            <button onClick={() => setUploaded(null)} className="btn-link">Replace</button>
          </div>
        ) : (
          <FileUpload
            presignPath={`/api/employees/${employeeId}/documents/presign`}
            accept=".pdf,.doc,.docx,.txt"
            label="Choose document"
            onUploaded={(r) => setUploaded({ key: r.key, fileName: r.fileName, sizeBytes: r.sizeBytes })}
          />
        )}
      </div>
    </DialogShell>
  );
}

// ------------------------------------------------------------- activity

function ActivityTab({ employeeId }: { employeeId: string }) {
  const { data, isLoading } = useEmployeeActivity(employeeId);
  const items = data ?? [];

  return (
    <Panel title="Activity" subtitle="Profile changes, documents and other events, newest first.">
      <div className="px-5 pb-5">
        {isLoading ? (
          <p className="py-8 text-center text-muted">Loading…</p>
        ) : items.length === 0 ? (
          <p className="py-8 text-center text-muted">No activity yet. Changes made from now on will appear here.</p>
        ) : (
          <ol className="relative m-0 list-none border-l-2 border-line py-1 pl-6">
            {items.map((a, i) => {
              // Profile updates list each changed field, separated by "; ".
              const lines = a.action === "Profile updated" && a.details ? a.details.split("; ") : null;
              return (
                <li key={a.id} className="relative pb-5 last:pb-0">
                  <span className={`absolute -left-[31px] top-1 h-3 w-3 rounded-full ${i === 0 ? "bg-blue" : "bg-[#c9d5e6]"}`} />
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <strong className="text-[13.5px]">{a.action}</strong>
                    <span className="text-[12px] text-muted">{when(a.createdAt)}</span>
                  </div>
                  {lines ? (
                    <ul className="m-0 mt-1 list-disc pl-4 text-[13px] text-[#3d4f69]">
                      {lines.map((l) => <li key={l}>{l}</li>)}
                    </ul>
                  ) : a.details ? <p className="m-0 mt-0.5 text-[13px] text-[#3d4f69]">{a.details}</p> : null}
                  {a.actorName && <p className="m-0 mt-0.5 text-[12px] text-muted">by {a.actorName}</p>}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </Panel>
  );
}

function ProfileSkeleton() {
  return (
    <div className="animate-pulse" aria-label="Loading employee">
      <div className="mb-6 flex items-center gap-5">
        <span className="h-16 w-16 rounded-full bg-surface" />
        <div className="grid gap-2">
          <span className="h-5 w-56 rounded bg-surface" />
          <span className="h-3 w-40 rounded bg-surface" />
        </div>
      </div>
      <div className="mb-5 h-9 border-b border-line" />
      <div className="h-64 rounded-[10px] bg-surface" />
    </div>
  );
}

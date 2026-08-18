"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  useEmployee, useDeleteEmployee, useRelatedCounts,
  useEmployeeDocuments, useEmployeeActivity,
  type EmployeeDocument,
} from "@/hooks/use-employees";
import { usePayrollList } from "@/hooks/use-payroll";
import { useTimesheetEntries, useCreateTimesheetEntry, useDeleteTimesheetEntry } from "@/hooks/use-timesheets";
import { useInvoiceHistoryByEmployee } from "@/hooks/use-invoices";
import { useCurrentPeriod } from "@/hooks/use-timesheet-periods";
import { LogHoursDialog, ImportTimesheetButton } from "@/components/timesheet-dialogs";
import { DeleteEmployeeDialog } from "@/components/employee-delete-dialog";
import { FileUpload } from "@/components/file-upload";
import { downloadFile } from "@/hooks/use-file-upload";
import { Panel, DialogShell, EmptyRow, StatusPill, formatEnum } from "@/components/ui";
import {
  IconArrowLeft, IconMore, IconDownload, IconPlus, IconUser, IconBriefcase,
  IconFileText, IconWallet, IconTrendingUp, IconChart, IconDollar, IconCalendar,
} from "@/components/icons";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);
const date = (v?: string | null) =>
  v ? new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";

const TABS = ["Overview", "Payroll", "Timesheets", "Documents", "History"] as const;
type Tab = (typeof TABS)[number];

const DOC_TYPES = ["Resume", "Offer Letter", "ID Proof", "Contract", "Certification", "Other"];

const docStatusStyle: Record<string, string> = {
  VERIFIED: "status-positive",
  PENDING: "status-pending",
  REJECTED: "status-negative",
};

export default function EmployeeProfilePage() {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState<Tab>("Overview");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);

  const { data: e, isLoading } = useEmployee(id);
  const { data: relatedCounts } = useRelatedCounts(deleteOpen ? id : undefined);
  const deleteEmployee = useDeleteEmployee();

  if (isLoading || !e) return <div className="py-12 text-center text-muted">Loading…</div>;

  const monthlySalary = Number(e.annualSalary ?? 0) / 12;

  return (
    <div>
      {/* Breadcrumb + actions */}
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-[14px]">
          <Link href="/employees" className="flex items-center gap-1.5 font-semibold text-ink no-underline hover:text-blue">
            <IconArrowLeft /> Employees
          </Link>
          <span className="text-muted">/</span>
          <span className="text-muted">Employee details</span>
        </div>

        <div className="relative flex flex-wrap gap-2.5">
          <button onClick={() => setActionsOpen((o) => !o)} className="btn-secondary">
            More actions <IconMore />
          </button>
          {actionsOpen && (
            <div className="absolute right-[150px] top-[46px] z-20 w-[190px] overflow-hidden rounded-[10px] border border-line bg-white py-1 shadow-[0_8px_28px_rgba(16,36,61,.14)]">
              <button
                onClick={() => { setActionsOpen(false); setDeleteOpen(true); }}
                className="block w-full cursor-pointer border-0 bg-transparent px-4 py-2.5 text-left text-[13px] text-bad hover:bg-bad-bg"
              >
                Delete employee
              </button>
            </div>
          )}
          <Link href={`/employees/${id}/edit`} className="btn-primary">✎ Edit employee</Link>
        </div>
      </header>

      {/* Hero */}
      <div className="panel mb-5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="flex items-center gap-5">
            <span className="grid h-[92px] w-[92px] shrink-0 place-items-center rounded-full bg-blue-soft text-[28px] font-bold text-blue">
              {e.initials}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="m-0 text-[26px] font-bold tracking-[-.7px]">{e.name}</h1>
                <span className={e.status === "ACTIVE" ? "status-positive" : "status-neutral"}>
                  {e.status === "ACTIVE" ? "● Active" : "Inactive"}
                </span>
              </div>
              <p className="mt-1 text-[14px] text-muted">
                {e.title || "—"} <span className="mx-1">•</span> {e.employeeCode}
              </p>
              <div className="mt-3 flex flex-wrap gap-4 text-[13px] text-muted">
                <span className="inline-flex items-center gap-1.5"><IconBriefcase size={15} /> {e.department}</span>
                <span className="inline-flex items-center gap-1.5"><IconUser size={15} /> {formatEnum(e.employment)}</span>
                <span className="inline-flex items-center gap-1.5"><IconCalendar size={15} /> Joined {date(e.startDate)}</span>
              </div>
            </div>
          </div>

          <div className="grid gap-2.5 text-[13.5px]">
            {e.email && <ContactRow icon={<IconFileText size={16} />} value={e.email} />}
            {e.phone && <ContactRow icon={<IconUser size={16} />} value={e.phone} />}
            {e.address && <ContactRow icon={<IconBriefcase size={16} />} value={e.address} />}
          </div>
        </div>
      </div>

      {/* Headline figures */}
      <section className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Payroll cost" value={money(e.payrollCost)} trend={e.trends?.payroll} invert
          icon={<IconDollar size={20} />} tone="blue" />
        <StatCard label="Revenue" value={money(e.revenue)} trend={e.trends?.revenue}
          icon={<IconChart size={20} />} tone="green" />
        <StatCard label="Profit" value={money(e.profit)} trend={e.trends?.profit}
          icon={<IconTrendingUp size={20} />} tone="purple" />
        <StatCard label="Other expenses" value={money(e.expenseCost)}
          icon={<IconWallet size={20} />} tone="amber" />
      </section>

      {/* Tabs */}
      <div className="mb-5 flex flex-wrap gap-1 border-b border-line">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`cursor-pointer border-0 border-b-2 bg-transparent px-4 py-3 text-[14px] transition-colors ${
              tab === t ? "border-blue font-semibold text-blue" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "Overview" && <OverviewTab employee={e} monthlySalary={monthlySalary} />}
      {tab === "Payroll" && <PayrollTab employeeId={id} monthlySalary={monthlySalary} employee={e} />}
      {tab === "Timesheets" && <TimesheetsTab employeeId={id} employee={e} />}
      {tab === "Documents" && <DocumentsTab employeeId={id} />}
      {tab === "History" && <HistoryTab employeeId={id} />}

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

function ContactRow({ icon, value }: { icon: React.ReactNode; value: string }) {
  return (
    <span className="flex items-center gap-2.5 text-[#334966]">
      <span className="text-muted">{icon}</span>
      {value}
    </span>
  );
}

/** Metric card with an optional period-over-period delta.
 *  `invert` marks metrics where a rise is unwelcome (costs), so the arrow
 *  colour reflects whether the movement is good, not merely which way it went. */
function StatCard({ label, value, trend, icon, tone, invert }: {
  label: string; value: string; trend?: number | null;
  icon: React.ReactNode; tone: "blue" | "green" | "purple" | "amber"; invert?: boolean;
}) {
  const tones = {
    blue: "bg-blue-soft text-blue",
    green: "bg-good-bg text-good",
    purple: "bg-[#f3e8ff] text-[#7c3aed]",
    amber: "bg-warn-bg text-warn",
  };
  const up = (trend ?? 0) >= 0;
  const favourable = invert ? !up : up;

  return (
    <div className="panel p-5">
      <div className="flex items-start gap-3.5">
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-[12px] ${tones[tone]}`}>{icon}</span>
        <div className="min-w-0">
          <div className="text-[13px] font-semibold text-muted">{label}</div>
          <div className="mt-1 text-[24px] font-bold leading-none tracking-[-.6px]">{value}</div>
          {trend !== null && trend !== undefined ? (
            <div className={`mt-2 text-[12px] font-semibold ${favourable ? "text-good" : "text-bad"}`}>
              {up ? "↑" : "↓"} {Math.abs(trend).toFixed(0)}% vs last month
            </div>
          ) : (
            <div className="mt-2 text-[12px] text-muted">No prior period to compare</div>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[130px_1fr] gap-3 py-[7px] text-[13.5px]">
      <span className="text-muted">{label}</span>
      <span className="font-medium text-ink">{value || "—"}</span>
    </div>
  );
}

function SectionTitle({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center gap-2.5">
      <span className="grid h-8 w-8 place-items-center rounded-[9px] bg-blue-soft text-blue">{icon}</span>
      <h2 className="m-0 text-[15px] font-semibold">{children}</h2>
    </div>
  );
}

function OverviewTab({ employee: e, monthlySalary }: { employee: any; monthlySalary: number }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="panel p-5">
        <SectionTitle icon={<IconUser size={17} />}>Personal information</SectionTitle>
        <Row label="Email" value={e.email} />
        <Row label="Phone" value={e.phone} />
        <Row label="Date of birth" value={date(e.dob)} />
        <Row label="Gender" value={e.gender} />
        <Row label="Address" value={e.address} />
        <Row label="Emergency contact" value={e.emergencyContact} />
        <Row label="SSN" value={e.ssnMasked ? <span className="font-mono">{e.ssnMasked}</span> : null} />
      </div>

      <div className="panel p-5">
        <SectionTitle icon={<IconBriefcase size={17} />}>Employment information</SectionTitle>
        <Row label="Department" value={e.department} />
        <Row label="Designation" value={e.title} />
        <Row label="Employment type" value={formatEnum(e.employment)} />
        <Row label="Joining date" value={date(e.startDate)} />
        <Row label="Work location" value={e.workLocation} />
        <Row label="Work mode" value={formatEnum(e.workMode)} />
        <Row label="Visa / status" value={e.visa} />
        <Row
          label="Status"
          value={<span className={e.status === "ACTIVE" ? "status-positive" : "status-neutral"}>
            {e.status === "ACTIVE" ? "Active" : "Inactive"}
          </span>}
        />
      </div>

      <div className="panel p-5 lg:col-span-2">
        <SectionTitle icon={<IconDollar size={17} />}>Compensation</SectionTitle>
        <div className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
          <Row label="Annual salary" value={money(Number(e.annualSalary ?? 0))} />
          <Row label="Monthly salary" value={money(monthlySalary)} />
          <Row label="Payroll cost" value={money(e.payrollCost)} />
          <Row label="Currency" value="USD" />
          <Row label="Hourly rate (vendor billing)" value={e.hourlyRate ? money(Number(e.hourlyRate)) : null} />
        </div>
        <p className="mt-2 text-[12px] text-muted">
          Payroll cost is the total of processed pay runs including employer liability, not the contracted salary.
          Hourly rate is used only for billing vendors on the Timesheets tab.
        </p>
      </div>
    </div>
  );
}

function PayrollTab({ employeeId, monthlySalary, employee }: {
  employeeId: string; monthlySalary: number; employee: any;
}) {
  const { data, isLoading } = usePayrollList({ employeeId, pageSize: 50 });
  const items = data?.items ?? [];

  return (
    <div className="grid gap-4">
      <div className="panel p-5">
        <SectionTitle icon={<IconDollar size={17} />}>Compensation summary</SectionTitle>
        <div className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
          <Row label="Annual salary" value={money(Number(employee.annualSalary ?? 0))} />
          <Row label="Monthly salary" value={money(monthlySalary)} />
          <Row label="Pay runs" value={String(items.length)} />
          <Row label="Total paid" value={money(items.reduce((s, p) => s + Number(p.net ?? 0), 0))} />
        </div>
      </div>

      <Panel title="Payroll history" subtitle={`${items.length} record(s)`}>
        <div className="overflow-x-auto">
          <table className="data-table min-w-[820px]">
            <thead>
              <tr>
                {["Payroll ID", "Pay period", "Gross", "Net", "Expense", "Method", "Status", "Date"]
                  .map((h) => <th key={h}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={8} message="Loading…" />
                : items.length === 0 ? <EmptyRow colSpan={8} message="No payroll records for this employee yet." />
                : items.map((p) => (
                  <tr key={p.id}>
                    <td className="font-mono text-[12px]">{p.payrollCode}</td>
                    <td className="text-[12px] text-muted">
                      {date(p.periodStart)} – {date(p.periodEnd)}
                    </td>
                    <td>{money(p.gross)}</td>
                    <td className="font-bold">{money(p.net)}</td>
                    <td>{money(p.expense)}</td>
                    <td className="text-[12px]">{formatEnum(p.method)}</td>
                    <td><StatusPill status={p.status} /></td>
                    <td className="text-[12px]">{date(p.payrollDate)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

function TimesheetsTab({ employeeId, employee }: { employeeId: string; employee: any }) {
  const [logOpen, setLogOpen] = useState(false);
  const { data, isLoading } = useTimesheetEntries({ employeeId, pageSize: 100 });
  const { data: invoiceHistory } = useInvoiceHistoryByEmployee(employeeId);
  const { data: currentPeriod } = useCurrentPeriod();
  const createEntry = useCreateTimesheetEntry();
  const deleteEntry = useDeleteTimesheetEntry();
  const items = data?.items ?? [];

  const hoursThisPeriod = items
    .filter((t) => t.period.id === currentPeriod?.id)
    .reduce((s, t) => s + Number(t.hours), 0);
  const totalInvoiced = (invoiceHistory ?? []).reduce((s, r) => s + Number(r.subtotal), 0);

  return (
    <div className="grid gap-4">
      <div className="panel p-5">
        <SectionTitle icon={<IconDollar size={17} />}>Vendor billing summary</SectionTitle>
        <div className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
          <Row label="Hourly rate" value={employee.hourlyRate ? money(Number(employee.hourlyRate)) : "Not set"} />
          <Row label="Current period" value={currentPeriod ? `${currentPeriod.label} (Open)` : "—"} />
          <Row label="Hours this period" value={hoursThisPeriod.toFixed(2)} />
          <Row label="Total invoiced to date" value={money(totalInvoiced)} />
        </div>
        {!employee.hourlyRate && (
          <p className="mt-2 text-[12px] text-warn">
            Set an hourly rate on this employee's profile before generating an invoice.
          </p>
        )}
      </div>

      <Panel
        title="Timesheet entries"
        subtitle={`${items.length} entr${items.length === 1 ? "y" : "ies"}`}
        action={
          <div className="flex items-center gap-2">
            <ImportTimesheetButton />
            <button onClick={() => setLogOpen(true)} className="btn-secondary"><IconPlus /> Log hours</button>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="data-table min-w-[720px]">
            <thead>
              <tr>{["Date", "Vendor", "Hours", "Source", "Period", "Status", ""].map((h) => <th key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={7} message="Loading…" />
                : items.length === 0 ? <EmptyRow colSpan={7} message="No timesheet entries logged yet." />
                : items.map((t) => {
                  const removable = t.period.status === "OPEN" && !t.invoiceLineItemId;
                  return (
                    <tr key={t.id}>
                      <td className="text-[12px]">{date(t.workDate)}</td>
                      <td>{t.vendor.name}</td>
                      <td className="font-semibold">{Number(t.hours).toFixed(2)}</td>
                      <td className="text-[12px] text-muted">{formatEnum(t.source)}</td>
                      <td className="text-[12px] text-muted">{t.period.label}</td>
                      <td>{t.period.status === "CLOSED"
                        ? <span className="status-neutral">Locked</span>
                        : t.invoiceLineItemId
                        ? <span className="status-positive">Billed</span>
                        : <span className="status-pending">Open</span>}</td>
                      <td className="text-right">
                        {removable && (
                          <button onClick={() => deleteEntry.mutate(t.id)} className="icon-btn-danger">Remove</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="Invoices" subtitle={`${(invoiceHistory ?? []).length} invoice line(s)`}>
        <div className="overflow-x-auto">
          <table className="data-table min-w-[680px]">
            <thead>
              <tr>{["Invoice", "Vendor", "Period", "Hours", "Subtotal", "Status"].map((h) => <th key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {(invoiceHistory ?? []).length === 0
                ? <EmptyRow colSpan={6} message="No invoices include this employee yet." />
                : (invoiceHistory ?? []).map((r) => (
                  <tr key={r.invoiceId}>
                    <td>
                      <Link href={`/employees/invoices/${r.invoiceId}`} className="font-mono text-[12px] font-semibold text-blue hover:underline">
                        {r.invoiceNumber}
                      </Link>
                    </td>
                    <td>{r.vendor.name}</td>
                    <td className="text-[12px] text-muted">{r.period.label}</td>
                    <td>{Number(r.hoursWorked).toFixed(2)}</td>
                    <td className="font-semibold">{money(Number(r.subtotal))}</td>
                    <td><StatusPill status={r.status} /></td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {logOpen && (
        <LogHoursDialog
          employeeName={employee.name}
          isPending={createEntry.isPending}
          error={(createEntry.error as any)?.message}
          onCancel={() => setLogOpen(false)}
          onSave={(v) => createEntry.mutate({ employeeId, ...v }, { onSuccess: () => setLogOpen(false) })}
        />
      )}
    </div>
  );
}

function DocumentsTab({ employeeId }: { employeeId: string }) {
  const docs = useEmployeeDocuments(employeeId);
  const [addOpen, setAddOpen] = useState(false);
  const items = docs.list.data ?? [];

  return (
    <>
      <Panel
        title="Documents"
        subtitle={`${items.length} file(s)`}
        action={<button onClick={() => setAddOpen(true)} className="btn-secondary"><IconPlus /> Add document</button>}
      >
        <div className="px-5 pb-5">
          {docs.list.isLoading ? (
            <p className="py-8 text-center text-muted">Loading…</p>
          ) : items.length === 0 ? (
            <p className="py-8 text-center text-muted">No documents uploaded for this employee.</p>
          ) : (
            <div className="grid gap-2">
              {items.map((d: EmployeeDocument) => (
                <div key={d.id} className="flex flex-wrap items-center gap-3 rounded-[10px] border border-line/70 px-3.5 py-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[9px] bg-blue-soft text-blue">
                    <IconFileText size={17} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13.5px] font-semibold">{d.fileName}</div>
                    <div className="text-[12px] text-muted">{d.docType} · uploaded {date(d.createdAt)}</div>
                  </div>
                  <span className={docStatusStyle[d.status]}>{d.status.charAt(0) + d.status.slice(1).toLowerCase()}</span>
                  {d.status === "PENDING" && (
                    <button
                      onClick={() => docs.setStatus.mutate({ docId: d.id, status: "VERIFIED" })}
                      className="icon-btn"
                    >
                      Verify
                    </button>
                  )}
                  <button
                    onClick={() => downloadFile(`/api/employees/${employeeId}/documents/${d.id}/download`)}
                    className="icon-btn"
                  >
                    <IconDownload size={14} />
                  </button>
                  <button onClick={() => docs.remove.mutate(d.id)} className="icon-btn-danger">Remove</button>
                </div>
              ))}
            </div>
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
  const inputClass = "mt-1 w-full rounded-[9px] border border-[#dde4ee] bg-white px-[11px] py-[9px] text-[#263449]";

  return (
    <DialogShell
      title="Add document"
      onCancel={onCancel}
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button
            onClick={() => uploaded && onSave({
              docType, fileName: uploaded.fileName, s3Key: uploaded.key, sizeBytes: uploaded.sizeBytes,
            })}
            disabled={isPending || !uploaded}
            className="btn-primary disabled:opacity-60"
          >
            {isPending ? "Saving…" : "Add document"}
          </button>
        </>
      }
    >
      <label className="text-[12px] font-semibold text-[#526176]">
        DOCUMENT TYPE
        <select className={inputClass} value={docType} onChange={(ev) => setDocType(ev.target.value)}>
          {DOC_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </label>

      <div className="mt-4">
        <div className="mb-1.5 text-[12px] font-semibold text-[#526176]">FILE</div>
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

function HistoryTab({ employeeId }: { employeeId: string }) {
  const { data, isLoading } = useEmployeeActivity(employeeId);
  const items = data ?? [];

  return (
    <Panel title="Activity history" subtitle={`${items.length} event(s)`}>
      <div className="px-5 pb-5">
        {isLoading ? (
          <p className="py-8 text-center text-muted">Loading…</p>
        ) : items.length === 0 ? (
          <p className="py-8 text-center text-muted">
            No activity recorded yet. Changes made from here on will appear in this timeline.
          </p>
        ) : (
          <div className="relative border-l-2 border-line pl-6">
            {items.map((a, i) => (
              <div key={a.id} className="relative pb-5 last:pb-0">
                <span className={`absolute -left-[31px] top-1 h-3 w-3 rounded-full ${i === 0 ? "bg-blue" : "bg-[#c9d5e6]"}`} />
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <strong className="text-[13.5px]">{a.action}</strong>
                  <span className="text-[12px] text-muted">
                    {new Date(a.createdAt).toLocaleString("en-US", {
                      month: "short", day: "numeric", year: "numeric",
                      hour: "numeric", minute: "2-digit",
                    })}
                  </span>
                </div>
                {a.details && <p className="mt-0.5 text-[13px] text-[#526176]">{a.details}</p>}
                {a.actorName && <p className="mt-0.5 text-[12px] text-muted">by {a.actorName}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </Panel>
  );
}

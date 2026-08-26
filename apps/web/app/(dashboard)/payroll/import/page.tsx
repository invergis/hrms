"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import {
  useUploadPayrollFile, useImport, useUpdateImportItem, useCommitImport,
  useCancelImport, useImportHistory, useMatchableEmployees,
  type ImportItem,
} from "@/hooks/use-payroll-import";
import { PageHeader, Metric, Panel, EmptyRow, ConfirmDialog, DialogShell } from "@/components/ui";
import {
  IconArrowLeft, IconUpload, IconDownload, IconFileText, IconDollar,
  IconUsers, IconTrendingUp, IconCalendar, IconRefresh,
} from "@/components/icons";

const money = (n: unknown) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 })
    .format(Number(n ?? 0));
// checkDate/periodStart/periodEnd are calendar dates stored as UTC midnight;
// format them in UTC so they don't shift a day back in timezones behind UTC.
const date = (v?: string | null) =>
  v ? new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) : "—";
// committedAt is a real point-in-time timestamp, not a calendar date — show it in the viewer's local time.
const dateLocal = (v?: string | null) =>
  v ? new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";
const kb = (bytes: number) => `${(bytes / 1024).toFixed(0)} KB`;

const statusStyle: Record<string, string> = {
  VALID: "status-positive",
  WARNING: "bg-warn-bg text-warn",
  ERROR: "status-negative",
  SKIPPED: "status-neutral",
  IMPORTED: "status-positive",
};

export default function PayrollImportPage() {
  const [importId, setImportId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "VALID" | "WARNING" | "ERROR" | "SKIPPED">("all");
  const [editing, setEditing] = useState<ImportItem | null>(null);
  const [confirmCommit, setConfirmCommit] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const upload = useUploadPayrollFile();
  const { data: current } = useImport(importId ?? undefined);
  const { data: history } = useImportHistory();
  const updateItem = useUpdateImportItem(importId ?? "");
  const commit = useCommitImport(importId ?? "");
  const cancelImport = useCancelImport();

  function handleFile(file: File) {
    upload.mutate(file, { onSuccess: (result) => setImportId(result.id) });
  }

  const items = current?.items ?? [];
  const visible = filter === "all" ? items : items.filter((i) => i.status === filter);
  const blocking = items.filter((i) => i.status === "ERROR").length;
  const importable = items.filter((i) => i.status === "VALID" || i.status === "WARNING").length;

  return (
    <div>
      <PageHeader
        title="Import payroll"
        subtitle="Upload a payroll spreadsheet instead of entering every employee by hand."
        actions={
          <>
            <Link href="/payroll" className="btn-secondary"><IconArrowLeft /> Payroll</Link>
            <a href="/api/proxy/api/payroll/imports/template" className="btn-secondary">
              <IconDownload /> Template
            </a>
          </>
        }
      />

      {/* ---------------- Upload ---------------- */}
      {!current && (
        <Panel title="Upload payroll file" subtitle="Excel (.xlsx, .xls) or CSV, up to 10 MB">
          <div className="px-5 pb-5">
            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handleFile(file);
              }}
              className={`grid place-items-center rounded-[14px] border-2 border-dashed px-6 py-14 text-center transition-colors ${
                dragging ? "border-blue bg-blue-soft" : "border-[#d5dce6] bg-[#fbfcfe]"
              }`}
            >
              <span className="mb-3 grid h-14 w-14 place-items-center rounded-full bg-blue-soft text-blue">
                <IconUpload size={24} />
              </span>
              <p className="mb-1 text-[15px] font-semibold">
                {upload.isPending ? "Reading the file…" : "Drag a payroll file here"}
              </p>
              <p className="mb-4 text-[13px] text-muted">
                The report header and totals rows are detected and skipped automatically.
              </p>
              <input
                ref={fileRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(file);
                  if (fileRef.current) fileRef.current.value = "";
                }}
              />
              <button onClick={() => fileRef.current?.click()} disabled={upload.isPending} className="btn-primary disabled:opacity-60">
                Browse files
              </button>
            </div>

            {upload.isError && (
              <div className="mt-4 rounded-lg bg-bad-bg px-4 py-3 text-[13px] font-semibold text-bad">
                {(upload.error as Error).message}
              </div>
            )}
          </div>
        </Panel>
      )}

      {/* ---------------- Review ---------------- */}
      {current && (
        <>
          <div className="panel mb-5 p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[12px] bg-blue-soft text-blue">
                  <IconFileText size={22} />
                </span>
                <div>
                  <div className="text-[15px] font-semibold">{current.fileName}</div>
                  <div className="mt-0.5 text-[12.5px] text-muted">
                    {kb(current.fileSizeBytes)} · {current.totalRows} row(s) · {current.payFrequency}
                    {" · most common check date "}{date(current.checkDate)}
                  </div>
                  <div className="mt-0.5 text-[12.5px] text-muted">
                    Most common period {date(current.periodStart)} – {date(current.periodEnd)}
                    {" — each row below can have its own check date and period."}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  onClick={() => { setImportId(null); setFilter("all"); }}
                  className="btn-secondary"
                >
                  <IconRefresh /> Upload another
                </button>
                {current.status === "REVIEW" && (
                  <>
                    <button onClick={() => setCancelTarget(current.id)} className="btn-secondary">Discard</button>
                    <button
                      onClick={() => setConfirmCommit(true)}
                      disabled={blocking > 0 || importable === 0 || commit.isPending}
                      className="btn-primary disabled:opacity-60"
                      title={blocking > 0 ? "Resolve the errors first" : undefined}
                    >
                      Import &amp; create payroll
                    </button>
                  </>
                )}
                {current.status === "COMMITTED" && (
                  <Link href="/payroll" className="btn-primary">View payroll records</Link>
                )}
              </div>
            </div>

            {current.parseWarnings && current.parseWarnings.length > 0 && (
              <div className="mt-4 rounded-lg bg-blue-soft px-4 py-3 text-[12.5px] text-[#0b5189]">
                {current.parseWarnings.map((w, i) => <div key={i}>{w}</div>)}
              </div>
            )}

            {current.status === "COMMITTED" && (
              <div className="mt-4 rounded-lg bg-good-bg px-4 py-3 text-[13px] font-semibold text-good">
                Imported {dateLocal(current.committedAt)} — payroll records were created with status Pending
                and still need approval.
              </div>
            )}
          </div>

          <section className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <Metric label="Employees" tone="blue" icon={<IconUsers size={20} />}
              value={current.totalRows} note={`${importable} ready to import`} />
            <Metric label="Gross pay" tone="blue" icon={<IconDollar size={20} />}
              value={money(current.totalGross)} note="Total paid" />
            <Metric label="Tax withheld" tone="purple" icon={<IconFileText size={20} />}
              value={money(current.totalTax)} note="Across all rows" />
            <Metric label="Net pay" tone="green" icon={<IconTrendingUp size={20} />}
              value={money(current.totalNet)} note="To employees" good />
            <Metric label="Employer liability" tone="amber" icon={<IconCalendar size={20} />}
              value={money(current.totalEmployerLiability)} note="Employer cost" />
            <Metric
              label="Issues"
              tone={blocking > 0 ? "red" : current.warningRows > 0 ? "amber" : "green"}
              icon={<IconFileText size={20} />}
              value={`${blocking} / ${current.warningRows}`}
              note="Errors / warnings"
            />
          </section>

          {blocking > 0 && (
            <div className="mb-5 rounded-[12px] border border-[#f3c6cb] bg-bad-bg px-4 py-3.5">
              <strong className="text-[13.5px] text-bad">
                {blocking} row{blocking === 1 ? "" : "s"} cannot be imported.
              </strong>
              <p className="mt-1 text-[13px] text-[#8c3a45]">
                Assign the missing employees or skip those rows. Nothing is created until every
                row is resolved — a partial pay run is worse than none.
              </p>
            </div>
          )}

          <Panel
            title="Employee rows"
            subtitle={`Showing ${visible.length} of ${items.length}`}
            action={
              <div className="flex flex-wrap gap-1.5">
                {(["all", "VALID", "WARNING", "ERROR", "SKIPPED"] as const).map((f) => {
                  const count = f === "all" ? items.length : items.filter((i) => i.status === f).length;
                  return (
                    <button
                      key={f}
                      onClick={() => setFilter(f)}
                      className={`rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                        filter === f ? "bg-blue text-white" : "bg-[#f0f4f9] text-[#526176] hover:bg-[#e4ecf5]"
                      }`}
                    >
                      {f === "all" ? "All" : f.charAt(0) + f.slice(1).toLowerCase()} ({count})
                    </button>
                  );
                })}
              </div>
            }
          >
            <div className="overflow-x-auto">
              <table className="data-table min-w-[1350px]">
                <thead>
                  <tr>
                    <th className="w-12">Row</th>
                    <th>Name in file</th>
                    <th>Matched employee</th>
                    <th>Check date</th>
                    <th>Period</th>
                    <th className="text-right">Hours</th>
                    <th className="text-right">Gross</th>
                    <th className="text-right">Tax</th>
                    <th className="text-right">Deductions</th>
                    <th className="text-right">Net</th>
                    <th className="text-right">Employer</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.length === 0 ? (
                    <EmptyRow colSpan={13} message="No rows match this filter." />
                  ) : visible.map((item) => (
                    <tr key={item.id} className={item.status === "ERROR" ? "bg-[#fffafa]" : undefined}>
                      <td className="text-[12px] text-muted">{item.rowNumber}</td>
                      <td>
                        <div className="font-semibold">{item.rawName}</div>
                        {item.wasEdited && <span className="text-[11px] text-blue">edited</span>}
                      </td>
                      <td>
                        {item.employee ? (
                          <div>
                            <div className="text-[13px] font-semibold">{item.employee.name}</div>
                            <div className="text-[11px] text-muted">
                              {item.employee.employeeCode}
                              {item.matchConfidence && item.matchConfidence !== "exact" &&
                                ` · ${item.matchConfidence} match`}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[13px] font-semibold text-bad">Not matched</span>
                        )}
                      </td>
                      <td className="text-[12px] whitespace-nowrap">{date(item.checkDate)}</td>
                      <td className="text-[12px] whitespace-nowrap">
                        {date(item.periodStart)} – {date(item.periodEnd)}
                      </td>
                      <td className="text-right">{Number(item.hours)}</td>
                      <td className="text-right">{money(item.grossPay)}</td>
                      <td className="text-right">{money(item.tax)}</td>
                      <td className="text-right">{money(item.deductions)}</td>
                      <td className="text-right font-bold">{money(item.netPay)}</td>
                      <td className="text-right">{money(item.employerLiability)}</td>
                      <td>
                        <span className={statusStyle[item.status]}>
                          {item.status.charAt(0) + item.status.slice(1).toLowerCase()}
                        </span>
                        {item.issues?.length > 0 && (
                          <div className="mt-1 max-w-[260px] space-y-0.5">
                            {item.issues.map((issue, i) => (
                              <div key={i} className={`text-[11px] ${issue.level === "error" ? "text-bad" : "text-warn"}`}>
                                {issue.message}
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                      <td>
                        {current.status === "REVIEW" && (
                          <div className="flex gap-1.5">
                            <button onClick={() => setEditing(item)} className="icon-btn">Edit</button>
                            {item.status !== "SKIPPED" ? (
                              <button
                                onClick={() => updateItem.mutate({ itemId: item.id, skip: true })}
                                className="icon-btn"
                              >Skip</button>
                            ) : (
                              <button
                                onClick={() => updateItem.mutate({ itemId: item.id, skip: false })}
                                className="icon-btn"
                              >Restore</button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}

      {/* ---------------- History ---------------- */}
      {!current && history && history.items.length > 0 && (
        <Panel title="Import history" subtitle={`${history.total} import(s)`} className="mt-5">
          <div className="overflow-x-auto">
            <table className="data-table min-w-[880px]">
              <thead>
                <tr>
                  {["File", "Period", "Check date", "Employees", "Gross", "Net", "Uploaded by", "Status", ""]
                    .map((h) => <th key={h}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {history.items.map((imp) => (
                  <tr key={imp.id}>
                    <td className="font-semibold">{imp.fileName}</td>
                    <td className="text-[12px]">{date(imp.periodStart)} – {date(imp.periodEnd)}</td>
                    <td className="text-[12px]">{date(imp.checkDate)}</td>
                    <td>{imp.totalRows}</td>
                    <td>{money(imp.totalGross)}</td>
                    <td>{money(imp.totalNet)}</td>
                    <td className="text-[12px]">{imp.uploadedByName ?? "—"}</td>
                    <td>
                      <span className={
                        imp.status === "COMMITTED" ? "status-positive"
                        : imp.status === "REVIEW" ? "bg-warn-bg text-warn status"
                        : "status-neutral"
                      }>
                        {imp.status.charAt(0) + imp.status.slice(1).toLowerCase()}
                      </span>
                    </td>
                    <td>
                      <button onClick={() => setImportId(imp.id)} className="icon-btn">Open</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {editing && importId && (
        <EditRowDialog
          item={editing}
          onCancel={() => setEditing(null)}
          onSave={(patch) => updateItem.mutate(
            { itemId: editing.id, ...patch },
            { onSuccess: () => setEditing(null) },
          )}
          isPending={updateItem.isPending}
        />
      )}

      {confirmCommit && current && (
        <ConfirmDialog
          title="Create payroll records"
          message={
            `${importable} payroll record(s) will be created for the period ` +
            `${date(current.periodStart)} – ${date(current.periodEnd)}, totalling ` +
            `${money(current.totalNet)} net. They will be created with status Pending and still ` +
            `need approval.`
          }
          confirmLabel="Import & create payroll"
          danger={false}
          onCancel={() => setConfirmCommit(false)}
          onConfirm={() => commit.mutate(undefined, { onSuccess: () => setConfirmCommit(false) })}
          isPending={commit.isPending}
        />
      )}

      {cancelTarget && (
        <ConfirmDialog
          title="Discard this import"
          message="The staged rows will be discarded. No payroll records have been created, so nothing is lost."
          confirmLabel="Discard"
          onCancel={() => setCancelTarget(null)}
          onConfirm={() => cancelImport.mutate(cancelTarget, {
            onSuccess: () => { setCancelTarget(null); setImportId(null); },
          })}
          isPending={cancelImport.isPending}
        />
      )}
    </div>
  );
}

function EditRowDialog({ item, onCancel, onSave, isPending }: {
  item: ImportItem;
  onCancel: () => void;
  onSave: (patch: Record<string, unknown>) => void;
  isPending?: boolean;
}) {
  const { data: employees } = useMatchableEmployees();
  // <input type="date"> wants YYYY-MM-DD; the API stores these as UTC
  // midnight, same as the date() display helper, so a plain slice is safe.
  const toDateInput = (iso: string) => iso.slice(0, 10);
  const [v, setV] = useState({
    employeeId: item.employeeId ?? "",
    hours: Number(item.hours),
    grossPay: Number(item.grossPay),
    tax: Number(item.tax),
    deductions: Number(item.deductions),
    netPay: Number(item.netPay),
    employerLiability: Number(item.employerLiability),
    checkDate: toDateInput(item.checkDate),
    periodStart: toDateInput(item.periodStart),
    periodEnd: toDateInput(item.periodEnd),
  });

  const inputClass = "mt-1 w-full rounded-[9px] border border-[#dde4ee] bg-white px-[11px] py-[9px] text-[#263449]";
  const labelClass = "text-[12px] font-semibold text-[#526176]";
  const num = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setV({ ...v, [k]: Number(e.target.value) });
  const str = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setV({ ...v, [k]: e.target.value });

  // Shown live so a correction can be checked before saving.
  const expectedNet = v.grossPay - v.tax - v.deductions;
  const netMismatch = Math.abs(expectedNet - v.netPay) > 0.02;

  return (
    <DialogShell
      title={`Row ${item.rowNumber} — ${item.rawName}`}
      onCancel={onCancel}
      wide
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button onClick={() => onSave(v)} disabled={isPending} className="btn-primary disabled:opacity-60">
            {isPending ? "Saving…" : "Save row"}
          </button>
        </>
      }
    >
      <label className={labelClass}>
        EMPLOYEE
        <select className={inputClass} value={v.employeeId} onChange={(e) => setV({ ...v, employeeId: e.target.value })}>
          <option value="">— select an employee —</option>
          {employees?.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name} ({e.employeeCode}){e.status !== "ACTIVE" ? " — inactive" : ""}
            </option>
          ))}
        </select>
      </label>

      <div className="mt-4 grid grid-cols-3 gap-4">
        <label className={labelClass}>CHECK DATE
          <input type="date" className={inputClass} value={v.checkDate} onChange={str("checkDate")} />
        </label>
        <label className={labelClass}>PERIOD START
          <input type="date" className={inputClass} value={v.periodStart} onChange={str("periodStart")} />
        </label>
        <label className={labelClass}>PERIOD END
          <input type="date" className={inputClass} value={v.periodEnd} onChange={str("periodEnd")} />
        </label>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3">
        <label className={labelClass}>HOURS
          <input type="number" step="0.01" className={inputClass} value={v.hours} onChange={num("hours")} />
        </label>
        <label className={labelClass}>GROSS PAY
          <input type="number" step="0.01" className={inputClass} value={v.grossPay} onChange={num("grossPay")} />
        </label>
        <label className={labelClass}>TAX WITHHELD
          <input type="number" step="0.01" className={inputClass} value={v.tax} onChange={num("tax")} />
        </label>
        <label className={labelClass}>DEDUCTIONS
          <input type="number" step="0.01" className={inputClass} value={v.deductions} onChange={num("deductions")} />
        </label>
        <label className={labelClass}>NET PAY
          <input type="number" step="0.01" className={inputClass} value={v.netPay} onChange={num("netPay")} />
        </label>
        <label className={labelClass}>EMPLOYER LIABILITY
          <input type="number" step="0.01" className={inputClass} value={v.employerLiability} onChange={num("employerLiability")} />
        </label>
      </div>

      <div className={`mt-4 rounded-lg px-3.5 py-3 text-[12.5px] ${netMismatch ? "bg-warn-bg text-warn" : "bg-good-bg text-good"}`}>
        Gross − tax − deductions = <b>{money(expectedNet)}</b>
        {netMismatch
          ? ` — this does not match the net pay of ${money(v.netPay)}.`
          : " — matches net pay."}
      </div>

      {item.issues?.length > 0 && (
        <div className="mt-3 space-y-1">
          {item.issues.map((issue, i) => (
            <div key={i} className={`text-[12px] ${issue.level === "error" ? "text-bad" : "text-warn"}`}>
              {issue.message}
            </div>
          ))}
        </div>
      )}
    </DialogShell>
  );
}

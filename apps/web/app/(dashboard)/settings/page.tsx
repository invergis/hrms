"use client";

import { PageHeader } from "@/components/ui";

import { useQuery } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

import { useState } from "react";
import {
  useCompanySettings, useUpdateCompanySettings,
  usePayrollSettings, useUpdatePayrollSettings,
  useExpenseSettings, useUpdateExpenseSettings,
  useRevenueSettings, useUpdateRevenueSettings,
  useEmailSettings, useUpdateEmailSettings,
  useSmsSettings, useUpdateSmsSettings,
  useSecuritySettings, useUpdateSecuritySettings,
  useNotifications, useToggleNotification,
  useRoles, useCreateRole, useDeleteRole, useUpdateRolePermissions,
  useBackups, useCreateBackup,
  useSystemLogs, useAuditLogs,
} from "@/hooks/use-settings";
import { Panel, SaveBar, useSettingsForm, inputClass, labelClass } from "@/components/settings-tabs";

const TABS = ["Company", "Payroll", "Expenses", "Revenue", "Email & SMS", "Notifications", "Roles", "Security", "Backups", "Logs"];
// Fallback only — the live list comes from the API so new modules appear
// automatically. BENCH_SALES was invisible for weeks because this was hardcoded.
const FALLBACK_MODULES = [
  "DASHBOARD", "EMPLOYEES", "RECRUITMENT", "BENCH_SALES",
  "PAYROLL", "EXPENSES", "REVENUE", "REPORTS", "SETTINGS",
];

const moduleLabel = (key: string) =>
  key.split("_").map((w) => w.charAt(0) + w.slice(1).toLowerCase()).join(" ");

export default function SettingsPage() {
  const [tab, setTab] = useState("Company");

  return (
    <div>
      <PageHeader
        title="Settings"
        subtitle="Configure your organization, modules, security, and integrations."
      />

      <div className="mb-[19px] flex flex-wrap gap-[7px] rounded-[11px] border border-line bg-white p-3.5">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-full border px-[13px] py-2 text-[12.5px] font-semibold transition-colors ${
              tab === t ? "border-blue bg-blue text-white" : "border-line bg-white text-[#526176] hover:bg-[#f3f6fb]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "Company" && <CompanyTab />}
      {tab === "Payroll" && <PayrollTab />}
      {tab === "Expenses" && <ExpensesTab />}
      {tab === "Revenue" && <RevenueTab />}
      {tab === "Email & SMS" && <EmailSmsTab />}
      {tab === "Notifications" && <NotificationsTab />}
      {tab === "Roles" && <RolesTab />}
      {tab === "Security" && <SecurityTab />}
      {tab === "Backups" && <BackupsTab />}
      {tab === "Logs" && <LogsTab />}
    </div>
  );
}

function CompanyTab() {
  const { data } = useCompanySettings();
  const update = useUpdateCompanySettings();
  const { draft, set } = useSettingsForm<any>(data);
  if (!draft) return <Loading />;
  return (
    <Panel title="Company information" description="Appears on reports, invoices, and outbound emails.">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className={labelClass}>COMPANY NAME<input className={inputClass} value={draft.name ?? ""} onChange={set("name")} /></label>
        <label className={labelClass}>EMAIL<input className={inputClass} value={draft.email ?? ""} onChange={set("email")} /></label>
        <label className={labelClass}>PHONE<input className={inputClass} value={draft.phone ?? ""} onChange={set("phone")} /></label>
        <label className={labelClass}>WEBSITE<input className={inputClass} value={draft.website ?? ""} onChange={set("website")} /></label>
        <label className={`${labelClass} md:col-span-2`}>ADDRESS<input className={inputClass} value={draft.address ?? ""} onChange={set("address")} /></label>
        <label className={labelClass}>CURRENCY<input className={inputClass} value={draft.currency ?? ""} onChange={set("currency")} /></label>
        <label className={labelClass}>LANGUAGE<input className={inputClass} value={draft.language ?? ""} onChange={set("language")} /></label>
        <label className={labelClass}>TIMEZONE<input className={inputClass} value={draft.timezone ?? ""} onChange={set("timezone")} /></label>
      </div>
      <SaveBar onSave={() => update.mutate(draft)} isPending={update.isPending} saved={update.isSuccess} />
    </Panel>
  );
}

function PayrollTab() {
  const { data } = usePayrollSettings();
  const update = useUpdatePayrollSettings();
  const { draft, set } = useSettingsForm<any>(data);
  if (!draft) return <Loading />;
  return (
    <Panel title="Payroll configuration" description="Defaults applied to new payroll runs.">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className={labelClass}>PAY FREQUENCY
          <select className={inputClass} value={draft.frequency ?? ""} onChange={set("frequency")}>
            {["Weekly", "Bi-weekly", "Semi-monthly", "Monthly"].map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </label>
        <label className={labelClass}>PAY DAY<input type="number" min={1} max={31} className={inputClass} value={draft.payDay ?? 1} onChange={set("payDay")} /></label>
        <label className={labelClass}>OVERTIME MULTIPLIER<input type="number" step="0.1" className={inputClass} value={draft.overtimeRate ?? 1.5} onChange={set("overtimeRate")} /></label>
        <label className={labelClass}>DEFAULT TAX RATE (%)<input type="number" step="0.1" className={inputClass} value={draft.taxRate ?? 0} onChange={set("taxRate")} /></label>
        <label className={labelClass}>CURRENCY<input className={inputClass} value={draft.currency ?? ""} onChange={set("currency")} /></label>
        <label className="mt-6 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={!!draft.autoApprove} onChange={set("autoApprove")} /> Auto-approve payroll runs
        </label>
      </div>
      <SaveBar onSave={() => update.mutate({ ...draft, overtimeRate: Number(draft.overtimeRate), taxRate: Number(draft.taxRate) })} isPending={update.isPending} saved={update.isSuccess} />
    </Panel>
  );
}

function ExpensesTab() {
  const { data } = useExpenseSettings();
  const update = useUpdateExpenseSettings();
  const { draft, set, setDraft } = useSettingsForm<any>(data);
  if (!draft) return <Loading />;
  return (
    <Panel title="Expense configuration" description="Approval thresholds and available categories.">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className={labelClass}>APPROVAL THRESHOLD<input type="number" step="0.01" className={inputClass} value={draft.threshold ?? 0} onChange={set("threshold")} /></label>
        <label className={labelClass}>CURRENCY<input className={inputClass} value={draft.currency ?? ""} onChange={set("currency")} /></label>
        <label className="mt-6 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={!!draft.receiptRequired} onChange={set("receiptRequired")} /> Receipt required
        </label>
        <label className={`${labelClass} md:col-span-2`}>CATEGORIES (comma-separated)
          <textarea
            className={inputClass}
            rows={3}
            value={(draft.categories ?? []).join(", ")}
            onChange={(e) => setDraft({ ...draft, categories: e.target.value.split(",").map((c) => c.trim()).filter(Boolean) })}
          />
        </label>
      </div>
      <SaveBar onSave={() => update.mutate({ ...draft, threshold: Number(draft.threshold) })} isPending={update.isPending} saved={update.isSuccess} />
    </Panel>
  );
}

function RevenueTab() {
  const { data } = useRevenueSettings();
  const update = useUpdateRevenueSettings();
  const { draft, set } = useSettingsForm<any>(data);
  if (!draft) return <Loading />;
  return (
    <Panel title="Revenue configuration" description="Invoice numbering and payment terms.">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className={labelClass}>INVOICE PREFIX<input className={inputClass} value={draft.invoicePrefix ?? ""} onChange={set("invoicePrefix")} /></label>
        <label className={labelClass}>PAYMENT TERMS<input className={inputClass} value={draft.paymentTerms ?? ""} onChange={set("paymentTerms")} /></label>
        <label className={labelClass}>TAX RATE (%)<input type="number" step="0.1" className={inputClass} value={draft.taxRate ?? 0} onChange={set("taxRate")} /></label>
        <label className={labelClass}>LATE FEE RATE (%)<input type="number" step="0.1" className={inputClass} value={draft.lateFeeRate ?? 0} onChange={set("lateFeeRate")} /></label>
      </div>
      <SaveBar onSave={() => update.mutate({ ...draft, taxRate: Number(draft.taxRate), lateFeeRate: Number(draft.lateFeeRate) })} isPending={update.isPending} saved={update.isSuccess} />
    </Panel>
  );
}

function EmailSmsTab() {
  const { data: email } = useEmailSettings();
  const { data: sms } = useSmsSettings();
  const updateEmail = useUpdateEmailSettings();
  const updateSms = useUpdateSmsSettings();
  const emailForm = useSettingsForm<any>(email);
  const smsForm = useSettingsForm<any>(sms);

  return (
    <div className="space-y-4">
      <Panel title="Email (SMTP)" description="Credentials are stored as a reference to your secrets manager, never as plaintext.">
        {!emailForm.draft ? <Loading /> : (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className={labelClass}>SMTP HOST<input className={inputClass} value={emailForm.draft.host ?? ""} onChange={emailForm.set("host")} /></label>
              <label className={labelClass}>PORT<input type="number" className={inputClass} value={emailForm.draft.port ?? 587} onChange={emailForm.set("port")} /></label>
              <label className={labelClass}>USERNAME<input className={inputClass} value={emailForm.draft.username ?? ""} onChange={emailForm.set("username")} /></label>
              <label className={labelClass}>PASSWORD SECRET REF<input className={inputClass} value={emailForm.draft.passwordSecretRef ?? ""} onChange={emailForm.set("passwordSecretRef")} /></label>
              <label className={labelClass}>FROM ADDRESS<input className={inputClass} value={emailForm.draft.fromAddress ?? ""} onChange={emailForm.set("fromAddress")} /></label>
              <label className={labelClass}>FROM NAME<input className={inputClass} value={emailForm.draft.fromName ?? ""} onChange={emailForm.set("fromName")} /></label>
              <label className="mt-6 flex items-center gap-2 text-sm">
                <input type="checkbox" checked={!!emailForm.draft.tls} onChange={emailForm.set("tls")} /> Use TLS
              </label>
            </div>
            <SaveBar onSave={() => updateEmail.mutate({ ...emailForm.draft, port: Number(emailForm.draft.port) })} isPending={updateEmail.isPending} saved={updateEmail.isSuccess} />
          </>
        )}
      </Panel>

      <Panel title="SMS">
        {!smsForm.draft ? <Loading /> : (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className={labelClass}>PROVIDER<input className={inputClass} value={smsForm.draft.provider ?? ""} onChange={smsForm.set("provider")} /></label>
              <label className={labelClass}>API KEY SECRET REF<input className={inputClass} value={smsForm.draft.apiKeySecretRef ?? ""} onChange={smsForm.set("apiKeySecretRef")} /></label>
              <label className={labelClass}>SENDER ID<input className={inputClass} value={smsForm.draft.senderId ?? ""} onChange={smsForm.set("senderId")} /></label>
              <label className="mt-6 flex items-center gap-2 text-sm">
                <input type="checkbox" checked={!!smsForm.draft.enabled} onChange={smsForm.set("enabled")} /> SMS enabled
              </label>
            </div>
            <SaveBar onSave={() => updateSms.mutate(smsForm.draft)} isPending={updateSms.isPending} saved={updateSms.isSuccess} />
          </>
        )}
      </Panel>
    </div>
  );
}

function NotificationsTab() {
  const { data } = useNotifications();
  const toggle = useToggleNotification();
  if (!data) return <Loading />;
  return (
    <Panel title="Notification preferences" description="Control which events trigger emails and alerts.">
      <div className="divide-y divide-border">
        {data.map((n) => (
          <div key={n.key} className="flex items-center justify-between py-3">
            <div>
              <div className="text-sm font-medium">{n.label}</div>
              {n.description && <div className="text-xs text-slate-500">{n.description}</div>}
            </div>
            <label className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" checked={n.enabled} onChange={(e) => toggle.mutate({ key: n.key, enabled: e.target.checked })} />
              <span className="text-xs text-slate-500">{n.enabled ? "On" : "Off"}</span>
            </label>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function RolesTab() {
  const { data: roles } = useRoles();
  const createRole = useCreateRole();
  const deleteRole = useDeleteRole();
  const updatePermissions = useUpdateRolePermissions();
  const [newRoleName, setNewRoleName] = useState("");
  const [matrix, setMatrix] = useState<Record<string, any[]>>({});
  const [error, setError] = useState<string | null>(null);

  // Must sit with the other hooks, above the early return — React requires
  // the same hooks to run in the same order on every render.
  const { data: moduleList } = useQuery({
    queryKey: ["settings", "role-modules"],
    queryFn: () => apiFetchClient.get<{ key: string; label: string }[]>("/api/settings/roles/modules"),
    staleTime: Infinity,
  });
  const modules = moduleList?.map((m) => m.key) ?? FALLBACK_MODULES;

  if (!roles) return <Loading />;

  const permsFor = (roleId: string) => matrix[roleId] ?? roles.find((r) => r.id === roleId)?.permissions ?? [];

  function togglePerm(roleId: string, module: string, field: "canView" | "canEdit" | "canDelete", value: boolean) {
    const current = permsFor(roleId);
    const existing = current.find((p: any) => p.module === module);
    const next = existing
      ? current.map((p: any) => (p.module === module ? { ...p, [field]: value } : p))
      : [...current, { module, canView: false, canEdit: false, canDelete: false, [field]: value }];
    setMatrix({ ...matrix, [roleId]: next });
  }

  return (
    <div className="space-y-4">
      <Panel title="Roles" description="Add roles and control what each can access.">
        <div className="flex gap-2">
          <input value={newRoleName} onChange={(e) => setNewRoleName(e.target.value)} placeholder="New role name" className="input flex-1" />
          <button
            onClick={() => { if (newRoleName.trim()) createRole.mutate({ name: newRoleName.trim() }, { onSuccess: () => setNewRoleName("") }); }}
            className="btn-primary"
          >
            Add role
          </button>
        </div>
        {error && <div className="mt-2 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}
      </Panel>

      {roles.map((role) => (
        <Panel key={role.id} title={role.name} description={`${role._count.users} user(s) assigned${role.description ? " · " + role.description : ""}`}>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th >Module</th>
                  <th className="text-center">View</th>
                  <th className="text-center">Edit</th>
                  <th className="text-center">Delete</th>
                </tr>
              </thead>
              <tbody>
                {modules.map((m) => {
                  const p = permsFor(role.id).find((x: any) => x.module === m) ?? { canView: false, canEdit: false, canDelete: false };
                  return (
                    <tr key={m}>
                      <td className="font-medium">{moduleLabel(m)}</td>
                      {(["canView", "canEdit", "canDelete"] as const).map((field) => (
                        <td key={field} className="text-center">
                          <input type="checkbox" checked={!!p[field]} onChange={(e) => togglePerm(role.id, m, field, e.target.checked)} />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <button
              onClick={() => {
                setError(null);
                deleteRole.mutate(role.id, { onError: (e: any) => setError(e.message) });
              }}
              className="icon-btn-danger"
            >
              Delete role
            </button>
            <button
              onClick={() => updatePermissions.mutate({ roleId: role.id, permissions: modules.map((m) => {
                const p = permsFor(role.id).find((x: any) => x.module === m) ?? { canView: false, canEdit: false, canDelete: false };
                return { module: m, canView: !!p.canView, canEdit: !!p.canEdit, canDelete: !!p.canDelete };
              }) })}
              disabled={updatePermissions.isPending}
              className="btn-primary disabled:opacity-60"
            >
              Save permissions
            </button>
          </div>
        </Panel>
      ))}
    </div>
  );
}

function SecurityTab() {
  const { data } = useSecuritySettings();
  const update = useUpdateSecuritySettings();
  const { draft, set, setDraft } = useSettingsForm<any>(data);
  if (!draft) return <Loading />;
  return (
    <Panel title="Security policy" description="Enforced at login and password reset.">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="mt-6 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={!!draft.twoFactorRequired} onChange={set("twoFactorRequired")} /> Require two-factor authentication
        </label>
        <label className={labelClass}>MIN PASSWORD LENGTH<input type="number" min={8} className={inputClass} value={draft.minPasswordLength ?? 10} onChange={set("minPasswordLength")} /></label>
        <label className={labelClass}>PASSWORD EXPIRY (DAYS)<input type="number" className={inputClass} value={draft.passwordExpiryDays ?? 90} onChange={set("passwordExpiryDays")} /></label>
        <label className={labelClass}>SESSION TIMEOUT (MIN)<input type="number" className={inputClass} value={draft.sessionTimeoutMinutes ?? 30} onChange={set("sessionTimeoutMinutes")} /></label>
        <label className={labelClass}>MAX LOGIN ATTEMPTS<input type="number" className={inputClass} value={draft.maxLoginAttempts ?? 5} onChange={set("maxLoginAttempts")} /></label>
        <label className={`${labelClass} md:col-span-2`}>IP ALLOW LIST (comma-separated, blank = allow all)
          <input
            className={inputClass}
            value={(draft.ipAllowList ?? []).join(", ")}
            onChange={(e) => setDraft({ ...draft, ipAllowList: e.target.value.split(",").map((v) => v.trim()).filter(Boolean) })}
          />
        </label>
      </div>
      <SaveBar
        onSave={() => update.mutate({
          ...draft,
          minPasswordLength: Number(draft.minPasswordLength),
          passwordExpiryDays: Number(draft.passwordExpiryDays),
          sessionTimeoutMinutes: Number(draft.sessionTimeoutMinutes),
          maxLoginAttempts: Number(draft.maxLoginAttempts),
        })}
        isPending={update.isPending}
        saved={update.isSuccess}
      />
    </Panel>
  );
}

function BackupsTab() {
  const { data } = useBackups();
  const createBackup = useCreateBackup();
  const fmtSize = (bytes: number) => bytes > 0 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : "Pending";
  return (
    <Panel title="Backups" description="Automatic nightly backups plus on-demand snapshots.">
      <button onClick={() => createBackup.mutate()} disabled={createBackup.isPending} className="btn-primary disabled:opacity-60">
        {createBackup.isPending ? "Requesting…" : "Create backup now"}
      </button>
      <div className="mt-4 divide-y divide-border">
        {!data ? <Loading /> : data.length === 0 ? (
          <p className="py-4 text-sm text-slate-400">No backups yet.</p>
        ) : data.map((b) => (
          <div key={b.id} className="flex items-center justify-between py-2 text-sm">
            <span className="font-mono text-xs">{b.backupCode}</span>
            <span className="text-slate-500">{b.type}</span>
            <span className="text-slate-500">{fmtSize(b.sizeBytes)}</span>
            <span className="text-slate-500">{new Date(b.createdAt).toLocaleString()}</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function LogsTab() {
  const [view, setView] = useState<"system" | "audit">("audit");
  const [page, setPage] = useState(1);
  const [level, setLevel] = useState("");
  const [module, setModule] = useState("");
  const systemLogs = useSystemLogs(level, page);
  const auditLogs = useAuditLogs(module, page);

  const levelStyle: Record<string, string> = { INFO: "text-slate-600", WARNING: "text-amber-600", ERROR: "text-red-600" };

  return (
    <Panel title="Logs">
      <div className="mb-3 flex items-center gap-2">
        <button onClick={() => { setView("audit"); setPage(1); }} className={`rounded-md px-3 py-1.5 text-sm ${view === "audit" ? "bg-slate-100 font-medium" : "text-slate-500"}`}>Audit log</button>
        <button onClick={() => { setView("system"); setPage(1); }} className={`rounded-md px-3 py-1.5 text-sm ${view === "system" ? "bg-slate-100 font-medium" : "text-slate-500"}`}>System log</button>
        {view === "system" ? (
          <select value={level} onChange={(e) => { setLevel(e.target.value); setPage(1); }} className="ml-auto rounded-md border border-border px-3 py-1.5 text-sm">
            <option value="">All levels</option>
            {["INFO", "WARNING", "ERROR"].map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        ) : (
          <select value={module} onChange={(e) => { setModule(e.target.value); setPage(1); }} className="ml-auto rounded-md border border-border px-3 py-1.5 text-sm">
            <option value="">All modules</option>
            {["Auth", "Employees", "Payroll", "Expenses", "Revenue", "Reports", "Settings"].map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        )}
      </div>

      <div className="divide-y divide-border">
        {view === "audit" ? (
          !auditLogs.data ? <Loading /> : auditLogs.data.items.length === 0 ? (
            <p className="py-4 text-sm text-slate-400">No audit entries yet.</p>
          ) : auditLogs.data.items.map((l: any) => (
            <div key={l.id} className="py-2 text-sm">
              <div className="flex justify-between">
                <span><b>{l.user?.name ?? "System"}</b> · {l.action} · <span className="text-slate-500">{l.module}</span></span>
                <span className="text-xs text-slate-400">{new Date(l.createdAt).toLocaleString()}</span>
              </div>
              <div className="text-xs text-slate-500">{l.details}</div>
            </div>
          ))
        ) : (
          !systemLogs.data ? <Loading /> : systemLogs.data.items.length === 0 ? (
            <p className="py-4 text-sm text-slate-400">No system log entries yet.</p>
          ) : systemLogs.data.items.map((l: any) => (
            <div key={l.id} className="py-2 text-sm">
              <div className="flex justify-between">
                <span className={levelStyle[l.level]}><b>{l.level}</b> · {l.source}</span>
                <span className="text-xs text-slate-400">{new Date(l.createdAt).toLocaleString()}</span>
              </div>
              <div className="text-xs text-slate-500">{l.message}</div>
            </div>
          ))
        )}
      </div>

      <div className="mt-3 flex items-center justify-end gap-2 text-sm text-slate-500">
        <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-md border border-border px-3 py-1 disabled:opacity-40">‹ Prev</button>
        <span>Page {page}</span>
        <button onClick={() => setPage((p) => p + 1)} className="rounded-md border border-border px-3 py-1">Next ›</button>
      </div>
    </Panel>
  );
}

function Loading() {
  return <div className="py-6 text-sm text-slate-400">Loading…</div>;
}

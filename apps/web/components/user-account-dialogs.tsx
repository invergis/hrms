"use client";

import { useState } from "react";
import { FormDialog, FormSection, Field, formInput } from "@/components/ui";
import { useRoles } from "@/hooks/use-settings";
import { useEmployees } from "@/hooks/use-employees";

// ---------------------------------------------------------------- Create user

export function CreateUserDialog({ onCancel, onSave, isPending, error }: {
  onCancel: () => void;
  onSave: (v: { name: string; email: string; password: string; roleId: string; employeeId?: string }) => void;
  isPending?: boolean;
  error?: string;
}) {
  const { data: roles } = useRoles();
  const { data: employeesData } = useEmployees({ pageSize: 200 });

  const [v, setV] = useState({ name: "", email: "", password: "", roleId: "", employeeId: "" });
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setV({ ...v, [k]: e.target.value });

  const missing = !v.name.trim() || !v.email.trim() || !v.password.trim() || !v.roleId;

  return (
    <FormDialog
      title="Add user"
      subtitle="Create a login for a staff member and assign their role."
      onCancel={onCancel}
      size="wide"
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button
            onClick={() => onSave({ ...v, employeeId: v.employeeId || undefined })}
            disabled={isPending || missing}
            className="btn-primary disabled:opacity-60"
          >
            {isPending ? "Creating…" : "Create user"}
          </button>
        </>
      }
    >
      {error && <div className="mb-5 rounded-lg bg-bad-bg px-4 py-3 text-[13px] font-semibold text-bad">{error}</div>}

      <FormSection title="Account" columns={2}>
        <Field label="Full name" required>
          <input className={formInput} value={v.name} onChange={set("name")} />
        </Field>
        <Field label="Email" required>
          <input type="email" className={formInput} value={v.email} onChange={set("email")} />
        </Field>
        <Field label="Initial password" required hint="The user can change this after logging in.">
          <input type="text" className={formInput} value={v.password} onChange={set("password")} />
        </Field>
        <Field label="Role" required>
          <select className={formInput} value={v.roleId} onChange={set("roleId")}>
            <option value="">Select a role…</option>
            {roles?.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </Field>
        <Field label="Linked employee" span={2} hint="Optional — connects this login to an existing employee record.">
          <select className={formInput} value={v.employeeId} onChange={set("employeeId")}>
            <option value="">Not linked</option>
            {employeesData?.items.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.employeeCode})</option>)}
          </select>
        </Field>
      </FormSection>
    </FormDialog>
  );
}

// ---------------------------------------------------------------- Reset password

export function ResetPasswordDialog({ userName, onCancel, onSave, isPending, error }: {
  userName: string;
  onCancel: () => void;
  onSave: (password: string) => void;
  isPending?: boolean;
  error?: string;
}) {
  const [password, setPassword] = useState("");

  return (
    <FormDialog
      title="Reset password"
      subtitle={`Set a new password for ${userName}. They'll need to sign in with it next time.`}
      onCancel={onCancel}
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button
            onClick={() => onSave(password)}
            disabled={isPending || !password.trim()}
            className="btn-primary disabled:opacity-60"
          >
            {isPending ? "Resetting…" : "Reset password"}
          </button>
        </>
      }
    >
      {error && <div className="mb-5 rounded-lg bg-bad-bg px-4 py-3 text-[13px] font-semibold text-bad">{error}</div>}
      <FormSection title="New password" columns={2}>
        <Field label="Password" required>
          <input type="text" className={formInput} value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
      </FormSection>
    </FormDialog>
  );
}

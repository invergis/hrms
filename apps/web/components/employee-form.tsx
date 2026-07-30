"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { employeeSchema, type EmployeeInput } from "@invergis/shared";

const DEPARTMENTS = ["Engineering", "Operations", "Finance", "Sales"];

interface Props {
  defaultValues?: Partial<EmployeeInput>;
  onSubmit: (values: EmployeeInput) => void;
  isPending?: boolean;
  submitLabel?: string;
}

export function EmployeeForm({ defaultValues, onSubmit, isPending, submitLabel = "Save" }: Props) {
  const form = useForm<EmployeeInput>({
    resolver: zodResolver(employeeSchema),
    defaultValues: { employment: "FULL_TIME", status: "ACTIVE", ...defaultValues },
  });

  const err = (field: keyof EmployeeInput) => form.formState.errors[field]?.message as string | undefined;
  const inputClass = "mt-1 w-full rounded-md border border-border px-3 py-2 text-sm";
  const labelClass = "text-xs font-medium text-slate-500";

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <label className={labelClass}>EMPLOYEE ID
        <input className={inputClass} {...form.register("employeeCode")} />
        {err("employeeCode") && <p className="mt-1 text-xs text-red-600">{err("employeeCode")}</p>}
      </label>
      <label className={labelClass}>FULL NAME
        <input className={inputClass} {...form.register("name")} />
        {err("name") && <p className="mt-1 text-xs text-red-600">{err("name")}</p>}
      </label>
      <label className={labelClass}>GENDER
        <input className={inputClass} {...form.register("gender")} />
      </label>
      <label className={labelClass}>DATE OF BIRTH
        <input type="date" className={inputClass} {...form.register("dob")} />
      </label>
      <label className={labelClass}>TITLE
        <input className={inputClass} {...form.register("title")} />
      </label>
      <label className={labelClass}>DEPARTMENT
        <select className={inputClass} {...form.register("department")}>
          <option value="">Select…</option>
          {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        {err("department") && <p className="mt-1 text-xs text-red-600">{err("department")}</p>}
      </label>
      <label className={labelClass}>EMPLOYMENT TYPE
        <select className={inputClass} {...form.register("employment")}>
          <option value="FULL_TIME">Full-time</option>
          <option value="PART_TIME">Part-time</option>
          <option value="CONTRACT">Contract</option>
          <option value="INTERN">Intern</option>
        </select>
      </label>
      <label className={labelClass}>EMAIL
        <input type="email" className={inputClass} {...form.register("email")} />
        {err("email") && <p className="mt-1 text-xs text-red-600">{err("email")}</p>}
      </label>
      <label className={labelClass}>PHONE
        <input className={inputClass} {...form.register("phone")} />
      </label>
      <label className={labelClass}>ADDRESS
        <input className={inputClass} {...form.register("address")} />
      </label>
      <label className={labelClass}>DATE OF JOINING
        <input type="date" className={inputClass} {...form.register("startDate")} />
        {err("startDate") && <p className="mt-1 text-xs text-red-600">{err("startDate")}</p>}
      </label>
      <label className={labelClass}>STATUS
        <select className={inputClass} {...form.register("status")}>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </label>
      <label className={labelClass}>ANNUAL SALARY
        <input type="number" step="0.01" className={inputClass} {...form.register("annualSalary")} />
        {err("annualSalary") && <p className="mt-1 text-xs text-red-600">{err("annualSalary")}</p>}
      </label>
      <label className={labelClass}>VISA STATUS
        <input className={inputClass} {...form.register("visa")} />
      </label>
      <label className={`${labelClass} md:col-span-2`}>EMERGENCY CONTACT
        <input className={inputClass} {...form.register("emergencyContact")} />
      </label>

      <div className="md:col-span-2 flex justify-end gap-2 pt-2">
        <button type="submit" disabled={isPending} className="rounded-md bg-primary px-5 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60">
          {isPending ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}

"use client";

import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { c2cConsultantSchema, type C2CConsultantInput } from "@invergis/shared";
import { useC2CVendors } from "@/hooks/use-c2c-vendors";

interface Props {
  defaultValues?: Partial<C2CConsultantInput>;
  onSubmit: (values: C2CConsultantInput) => void;
  isPending?: boolean;
  submitLabel?: string;
}

export function C2CConsultantForm({ defaultValues, onSubmit, isPending, submitLabel = "Save" }: Props) {
  const form = useForm<C2CConsultantInput>({
    resolver: zodResolver(c2cConsultantSchema),
    defaultValues: { status: "ACTIVE", paymentTerms: "Net 30", ...defaultValues },
  });

  const { data: clients } = useC2CVendors({ status: "ACTIVE", pageSize: 200 });

  const err = (field: keyof C2CConsultantInput) => form.formState.errors[field]?.message as string | undefined;
  const inputClass = "mt-1 w-full rounded-[7px] border border-[#DCE5F0] bg-white px-[9px] py-2 text-[#263449]";
  const labelClass = "text-[12px] font-semibold text-[#526176]";

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <label className={labelClass}>CONSULTANT ID
        <input className={inputClass} {...form.register("consultantCode")} />
        {err("consultantCode") && <p className="mt-1 text-[12px] font-semibold text-bad">{err("consultantCode")}</p>}
      </label>
      <label className={labelClass}>CONSULTANT NAME
        <input className={inputClass} {...form.register("name")} />
        {err("name") && <p className="mt-1 text-[12px] font-semibold text-bad">{err("name")}</p>}
      </label>
      <label className={labelClass}>EMAIL
        <input type="email" className={inputClass} {...form.register("email")} />
        {err("email") && <p className="mt-1 text-[12px] font-semibold text-bad">{err("email")}</p>}
      </label>
      <label className={labelClass}>PHONE
        <input className={inputClass} {...form.register("phone")} />
      </label>

      <label className={labelClass}>EMPLOYER / W2 COMPANY
        <input className={inputClass} placeholder="Name of the company that employs and pays this consultant" {...form.register("employerName")} />
        {err("employerName") && <p className="mt-1 text-[12px] font-semibold text-bad">{err("employerName")}</p>}
      </label>
      <label className={labelClass}>CLIENT
        <select className={inputClass} {...form.register("clientId")}>
          <option value="">Select…</option>
          {clients?.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        {err("clientId") && <p className="mt-1 text-[12px] font-semibold text-bad">{err("clientId")}</p>}
        <Link href="/employees/c2c/vendors" className="mt-1 block text-[11px] font-normal text-blue hover:underline">
          Manage C2C clients
        </Link>
      </label>
      <label className={`${labelClass} md:col-span-2`}>PROJECT
        <input className={inputClass} {...form.register("project")} />
      </label>

      <label className={labelClass}>START DATE
        <input type="date" className={inputClass} {...form.register("startDate")} />
        {err("startDate") && <p className="mt-1 text-[12px] font-semibold text-bad">{err("startDate")}</p>}
      </label>
      <label className={labelClass}>END DATE
        <input type="date" className={inputClass} {...form.register("endDate")} />
      </label>

      <label className={labelClass}>BILLING RATE (TO CLIENT)
        <input type="number" step="0.01" className={inputClass} {...form.register("billingRate")} />
        {err("billingRate") && <p className="mt-1 text-[12px] font-semibold text-bad">{err("billingRate")}</p>}
      </label>
      <label className={labelClass}>PAY RATE (TO EMPLOYER)
        <input type="number" step="0.01" className={inputClass} {...form.register("payRate")} />
        {err("payRate") && <p className="mt-1 text-[12px] font-semibold text-bad">{err("payRate")}</p>}
      </label>

      <label className={labelClass}>PAYMENT TERMS
        <input className={inputClass} placeholder="e.g. Net 30" {...form.register("paymentTerms")} />
      </label>
      <label className={labelClass}>STATUS
        <select className={inputClass} {...form.register("status")}>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
          <option value="COMPLETED">Completed</option>
        </select>
      </label>

      <label className={`${labelClass} md:col-span-2`}>NOTES
        <input className={inputClass} {...form.register("notes")} />
      </label>

      <div className="md:col-span-2 flex justify-end gap-2 pt-2">
        <button type="submit" disabled={isPending} className="btn-primary disabled:opacity-60">
          {isPending ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}

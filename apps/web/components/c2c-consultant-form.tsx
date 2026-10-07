"use client";

import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { c2cConsultantSchema, type C2CConsultantInput } from "@invergis/shared";
import { useC2CVendors } from "@/hooks/use-c2c-vendors";
import { FormField, fieldInputLg } from "@/components/employee-ui";

interface Props {
  defaultValues?: Partial<C2CConsultantInput>;
  onSubmit: (values: C2CConsultantInput) => void;
  isPending?: boolean;
  submitLabel?: string;
  /** Where Cancel goes. */
  cancelHref: string;
}

const LABELS: Partial<Record<keyof C2CConsultantInput, string>> = {
  consultantCode: "Consultant ID", name: "Consultant name", email: "Email", employerName: "Employer / W2 company",
  clientId: "Client", startDate: "Start date", billingRate: "Billing rate", payRate: "Pay rate",
};

const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

/** The C2C consultant form, laid out like Add employee: one surface with
 *  divided sections and a sticky action bar. Used to add and to edit. */
export function C2CConsultantForm({ defaultValues, onSubmit, isPending, submitLabel = "Save", cancelHref }: Props) {
  const form = useForm<C2CConsultantInput>({
    resolver: zodResolver(c2cConsultantSchema),
    defaultValues: { status: "ACTIVE", paymentTerms: "Net 30", ...defaultValues },
  });

  const { data: clients } = useC2CVendors({ status: "ACTIVE", pageSize: 200 });

  const errors = form.formState.errors;
  const err = (field: keyof C2CConsultantInput) => errors[field]?.message as string | undefined;
  const errorKeys = Object.keys(errors) as (keyof C2CConsultantInput)[];
  const bill = Number(form.watch("billingRate") || 0);
  const pay = Number(form.watch("payRate") || 0);
  const spread = bill - pay;

  const section = "m-0 min-w-0 border-0 border-b border-[#EDF1F6] px-5 py-7 last:border-b-0 sm:px-8 lg:px-9 lg:py-8";
  const legend = "float-left mb-5 w-full p-0";
  const grid = "clear-both grid grid-cols-1 gap-6 sm:grid-cols-2";

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <div className="rounded-[12px] border border-[#E2E8F0] bg-white">
        {form.formState.submitCount > 0 && errorKeys.length > 0 && (
          <div className="px-5 pt-6 sm:px-8 lg:px-9">
            <div role="alert" className="rounded-[10px] border border-[#F5C6CC] bg-bad-bg px-4 py-3 text-[13.5px] text-[#8E1D2B]">
              <span className="font-semibold">Fix {errorKeys.length === 1 ? "this field" : `these ${errorKeys.length} fields`} to continue:</span>{" "}
              {errorKeys.map((k) => LABELS[k] ?? k).join(", ")}
            </div>
          </div>
        )}

        <fieldset className={section}>
          <legend className={legend}>
            <span className="block text-[15px] font-semibold text-ink">Consultant</span>
            <span className="mt-1 block text-[13px] text-muted">Who they are and how to reach them.</span>
          </legend>
          <div className={grid}>
            <FormField label="Consultant ID" required error={err("consultantCode")}>
              {(a) => <input {...a} {...form.register("consultantCode")} className={fieldInputLg} placeholder="e.g. C2C-1024" />}
            </FormField>
            <FormField label="Consultant name" required error={err("name")}>
              {(a) => <input {...a} {...form.register("name")} className={fieldInputLg} autoComplete="off" placeholder="e.g. Priya Sharma" />}
            </FormField>
            <FormField label="Email" error={err("email")}>
              {(a) => <input {...a} type="email" {...form.register("email")} className={fieldInputLg} placeholder="name@company.com" />}
            </FormField>
            <FormField label="Phone" error={err("phone")}>
              {(a) => <input {...a} type="tel" {...form.register("phone")} className={fieldInputLg} placeholder="(555) 123-4567" />}
            </FormField>
          </div>
        </fieldset>

        <fieldset className={section}>
          <legend className={legend}>
            <span className="block text-[15px] font-semibold text-ink">Employer and client</span>
            <span className="mt-1 block text-[13px] text-muted">Who employs and pays them, and where they're placed.</span>
          </legend>
          <div className={grid}>
            <FormField label="Employer / W2 company" required error={err("employerName")} hint="The company that employs and pays this consultant.">
              {(a) => <input {...a} {...form.register("employerName")} className={fieldInputLg} placeholder="e.g. Acme Staffing LLC" />}
            </FormField>
            <div className="grid content-start">
              <FormField label="Client" required error={err("clientId")}>
                {(a) => (
                  <select {...a} {...form.register("clientId")} className={fieldInputLg}>
                    <option value="">Select a client…</option>
                    {clients?.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                )}
              </FormField>
              <Link href="/employees/c2c/vendors" className="mt-1.5 text-[12.5px] font-medium text-blue no-underline hover:underline">
                Manage C2C clients
              </Link>
            </div>
            <FormField label="Project" wide error={err("project")}>
              {(a) => <input {...a} {...form.register("project")} className={fieldInputLg} placeholder="e.g. Data platform migration" />}
            </FormField>
          </div>
        </fieldset>

        <fieldset className={section}>
          <legend className={legend}>
            <span className="block text-[15px] font-semibold text-ink">Engagement</span>
            <span className="mt-1 block text-[13px] text-muted">When the assignment runs and where it stands.</span>
          </legend>
          <div className="clear-both grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <FormField label="Start date" required error={err("startDate")}>
              {(a) => <input {...a} type="date" {...form.register("startDate")} className={fieldInputLg} />}
            </FormField>
            <FormField label="End date" error={err("endDate")}>
              {(a) => <input {...a} type="date" {...form.register("endDate")} className={fieldInputLg} />}
            </FormField>
            <FormField label="Status" required error={err("status")}>
              {(a) => (
                <select {...a} {...form.register("status")} className={fieldInputLg}>
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                  <option value="COMPLETED">Completed</option>
                </select>
              )}
            </FormField>
          </div>
        </fieldset>

        <fieldset className={section}>
          <legend className={legend}>
            <span className="block text-[15px] font-semibold text-ink">Rates and terms</span>
            <span className="mt-1 block text-[13px] text-muted">Both rates are per hour. The spread is what the company keeps.</span>
          </legend>
          <div className="clear-both grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <FormField label="Billing rate" error={err("billingRate")} hint="Charged to the client.">
              {(a) => <input {...a} type="number" inputMode="decimal" step="0.01" min={0} {...form.register("billingRate")} className={fieldInputLg} placeholder="0.00" />}
            </FormField>
            <FormField label="Pay rate" error={err("payRate")} hint="Paid to their employer.">
              {(a) => <input {...a} type="number" inputMode="decimal" step="0.01" min={0} {...form.register("payRate")} className={fieldInputLg} placeholder="0.00" />}
            </FormField>
            <FormField label="Payment terms" error={err("paymentTerms")}>
              {(a) => <input {...a} {...form.register("paymentTerms")} className={fieldInputLg} placeholder="e.g. Net 30" />}
            </FormField>
          </div>
          {(bill > 0 || pay > 0) && (
            <p className={`mb-0 mt-4 text-[13px] ${spread < 0 ? "font-medium text-[#B42335]" : "text-[#526176]"}`} aria-live="polite">
              Spread: <span className="font-semibold tabular-nums">{money(spread)}/hr</span>
              {bill > 0 && <> · {((spread / bill) * 100).toFixed(1)}% of the billing rate</>}
              {spread < 0 && " — the pay rate is higher than the billing rate."}
            </p>
          )}
        </fieldset>

        <fieldset className={section}>
          <legend className={legend}>
            <span className="block text-[15px] font-semibold text-ink">Notes</span>
          </legend>
          <div className="clear-both">
            <FormField label="Notes" error={err("notes")}>
              {(a) => <input {...a} {...form.register("notes")} className={fieldInputLg} placeholder="Anything the team should know" />}
            </FormField>
          </div>
        </fieldset>
      </div>

      {/* Sits in the page flow, so it never covers the last fields. */}
      <div className="sticky bottom-0 z-30 mt-6 border-t border-[#E2E8F0] bg-white/95 backdrop-blur-sm">
        <div className="flex flex-wrap items-center justify-end gap-2 py-3.5 sm:py-4">
          <Link href={cancelHref} className="btn-secondary h-10 px-4">Cancel</Link>
          <button type="submit" disabled={isPending} className="btn-primary h-10 px-5 disabled:opacity-60">
            {isPending ? "Saving…" : submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}

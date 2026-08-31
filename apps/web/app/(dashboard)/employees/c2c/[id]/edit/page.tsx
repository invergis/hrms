"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useC2CConsultant, useUpdateC2CConsultant } from "@/hooks/use-c2c-consultants";
import { C2CConsultantForm } from "@/components/c2c-consultant-form";
import { EmployeesTabs } from "@/components/employees-tabs";
import { PageHeader, Panel } from "@/components/ui";
import { IconArrowLeft } from "@/components/icons";
import type { C2CConsultantInput } from "@invergis/shared";

export default function EditC2CConsultantPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: consultant, isLoading } = useC2CConsultant(id);
  const updateConsultant = useUpdateC2CConsultant(id);

  function handleSubmit(values: C2CConsultantInput) {
    updateConsultant.mutate(values, {
      onSuccess: () => router.push(`/employees/c2c/${id}`),
    });
  }

  if (isLoading || !consultant) {
    return <div className="py-12 text-center text-muted">Loading…</div>;
  }

  const defaults = {
    consultantCode: consultant.consultantCode,
    name: consultant.name,
    email: consultant.email ?? "",
    phone: consultant.phone ?? "",
    employerVendorId: consultant.employerVendorId,
    clientId: consultant.clientId,
    project: consultant.project ?? "",
    startDate: consultant.startDate.slice(0, 10),
    endDate: consultant.endDate ? consultant.endDate.slice(0, 10) : "",
    billingRate: Number(consultant.billingRate),
    payRate: Number(consultant.payRate),
    paymentTerms: consultant.paymentTerms ?? "",
    status: consultant.status,
    notes: consultant.notes ?? "",
  } as Partial<C2CConsultantInput>;

  return (
    <div className="max-w-4xl">
      <EmployeesTabs />
      <PageHeader
        title="Edit C2C consultant"
        subtitle={`${consultant.name} · ${consultant.consultantCode}`}
        actions={
          <Link href={`/employees/c2c/${id}`} className="btn-secondary">
            <IconArrowLeft /> Back to profile
          </Link>
        }
      />

      {updateConsultant.isError && (
        <div className="mb-4 rounded-lg bg-bad-bg px-4 py-3 text-[13px] font-semibold text-bad">
          {(updateConsultant.error as Error).message}
        </div>
      )}

      <Panel title="Consultant details">
        <div className="px-5 pb-5">
          <C2CConsultantForm
            defaultValues={defaults}
            onSubmit={handleSubmit}
            isPending={updateConsultant.isPending}
            submitLabel="Save changes"
          />
        </div>
      </Panel>
    </div>
  );
}

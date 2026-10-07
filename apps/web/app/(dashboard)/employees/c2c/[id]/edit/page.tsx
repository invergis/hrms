"use client";

import { useParams, useRouter } from "next/navigation";
import { useC2CConsultant, useUpdateC2CConsultant } from "@/hooks/use-c2c-consultants";
import { C2CConsultantForm } from "@/components/c2c-consultant-form";
import { FormPageHeader } from "@/components/ui";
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
    employerName: consultant.employerName,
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
    <div className="mx-auto w-full max-w-[1240px] lg:px-4 xl:px-6">
      <FormPageHeader
        backHref={`/employees/c2c/${id}`} backLabel="Back to profile" title="Edit C2C consultant"
        description={`${consultant.name} · ${consultant.consultantCode}`}
      />

      {updateConsultant.isError && (
        <div role="alert" className="mt-6 rounded-[10px] border border-[#F5C6CC] bg-bad-bg px-4 py-3 text-[13.5px] font-semibold text-[#8E1D2B]">
          {(updateConsultant.error as Error).message}
        </div>
      )}

      <div className="mt-8">
        <C2CConsultantForm
          defaultValues={defaults}
          onSubmit={handleSubmit}
          isPending={updateConsultant.isPending}
          submitLabel="Save changes"
          cancelHref={`/employees/c2c/${id}`}
        />
      </div>
    </div>
  );
}

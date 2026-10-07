"use client";

import { useRouter } from "next/navigation";
import { useCreateC2CConsultant } from "@/hooks/use-c2c-consultants";
import { C2CConsultantForm } from "@/components/c2c-consultant-form";
import { FormPageHeader } from "@/components/ui";
import type { C2CConsultantInput } from "@invergis/shared";

export default function NewC2CConsultantPage() {
  const router = useRouter();
  const createConsultant = useCreateC2CConsultant();

  function handleSubmit(values: C2CConsultantInput) {
    createConsultant.mutate(values, {
      onSuccess: (created: any) => router.push(created?.id ? `/employees/c2c/${created.id}` : "/employees/c2c"),
    });
  }

  return (
    <div className="mx-auto w-full max-w-[1240px] lg:px-4 xl:px-6">
      <FormPageHeader
        backHref="/employees/c2c" backLabel="C2C Employees" title="Add C2C consultant"
        description="Create a C2C consultant record: who they are, who employs them, and the client they're placed with."
      />

      {createConsultant.isError && (
        <div role="alert" className="mt-6 rounded-[10px] border border-[#F5C6CC] bg-bad-bg px-4 py-3 text-[13.5px] font-semibold text-[#8E1D2B]">
          {(createConsultant.error as Error).message}
        </div>
      )}

      <div className="mt-8">
        <C2CConsultantForm
          onSubmit={handleSubmit}
          isPending={createConsultant.isPending}
          submitLabel="Add consultant"
          cancelHref="/employees/c2c"
        />
      </div>
    </div>
  );
}

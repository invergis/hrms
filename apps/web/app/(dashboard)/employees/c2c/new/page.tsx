"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCreateC2CConsultant } from "@/hooks/use-c2c-consultants";
import { C2CConsultantForm } from "@/components/c2c-consultant-form";
import { EmployeesTabs } from "@/components/employees-tabs";
import { PageHeader, Panel } from "@/components/ui";
import { IconArrowLeft } from "@/components/icons";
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
    <div className="max-w-4xl">
      <EmployeesTabs />
      <PageHeader
        title="Add C2C consultant"
        subtitle="Create a new C2C consultant record."
        actions={
          <Link href="/employees/c2c" className="btn-secondary">
            <IconArrowLeft /> C2C Employees
          </Link>
        }
      />

      {createConsultant.isError && (
        <div className="mb-4 rounded-lg bg-bad-bg px-4 py-3 text-[13px] font-semibold text-bad">
          {(createConsultant.error as Error).message}
        </div>
      )}

      <Panel title="Consultant details">
        <div className="px-5 pb-5">
          <C2CConsultantForm
            onSubmit={handleSubmit}
            isPending={createConsultant.isPending}
            submitLabel="Add consultant"
          />
        </div>
      </Panel>
    </div>
  );
}

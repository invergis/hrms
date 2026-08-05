"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCreateEmployee } from "@/hooks/use-employees";
import { EmployeeForm } from "@/components/employee-form";
import { PageHeader, Panel } from "@/components/ui";
import { IconArrowLeft } from "@/components/icons";
import type { EmployeeInput } from "@invergis/shared";

export default function NewEmployeePage() {
  const router = useRouter();
  const createEmployee = useCreateEmployee();

  function handleSubmit(values: EmployeeInput) {
    createEmployee.mutate(values, {
      onSuccess: (created: any) => router.push(created?.id ? `/employees/${created.id}` : "/employees"),
    });
  }

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Add employee"
        subtitle="Create a new employee record."
        actions={
          <Link href="/employees" className="btn-secondary">
            <IconArrowLeft /> Employees
          </Link>
        }
      />

      {createEmployee.isError && (
        <div className="mb-4 rounded-lg bg-bad-bg px-4 py-3 text-[13px] font-semibold text-bad">
          {(createEmployee.error as Error).message}
        </div>
      )}

      <Panel title="Employee details">
        <div className="px-5 pb-5">
          <EmployeeForm
            onSubmit={handleSubmit}
            isPending={createEmployee.isPending}
            submitLabel="Add employee"
          />
        </div>
      </Panel>
    </div>
  );
}

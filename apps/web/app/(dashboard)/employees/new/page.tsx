"use client";

import { useRouter } from "next/navigation";
import { useCreateEmployee } from "@/hooks/use-employees";
import { EmployeeForm } from "@/components/employee-form";
import type { EmployeeInput } from "@invergis/shared";

export default function NewEmployeePage() {
  const router = useRouter();
  const createEmployee = useCreateEmployee();

  function handleSubmit(values: EmployeeInput) {
    createEmployee.mutate(values, {
      onSuccess: () => router.push("/employees"),
    });
  }

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-lg font-semibold">Add Employee</h1>
      {createEmployee.isError && (
        <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{(createEmployee.error as Error).message}</div>
      )}
      <div className="rounded-xl border border-border bg-white p-6">
        <EmployeeForm onSubmit={handleSubmit} isPending={createEmployee.isPending} submitLabel="Add Employee" />
      </div>
    </div>
  );
}

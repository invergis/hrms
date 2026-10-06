"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useEmployee, useUpdateEmployee } from "@/hooks/use-employees";
import { EmployeeForm } from "@/components/employee-form";
import { PageHeader, Panel } from "@/components/ui";
import { IconArrowLeft } from "@/components/icons";
import type { EmployeeInput } from "@invergis/shared";

export default function EditEmployeePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: employee, isLoading } = useEmployee(id);
  const updateEmployee = useUpdateEmployee(id);

  function handleSubmit(values: EmployeeInput) {
    updateEmployee.mutate(values, {
      onSuccess: () => router.push(`/employees/${id}`),
    });
  }

  if (isLoading || !employee) {
    return <div className="py-12 text-center text-muted">Loading…</div>;
  }

  // The API returns dates as ISO strings and salary as a Decimal; the form
  // expects yyyy-mm-dd and a number. SSN is deliberately omitted — it comes
  // back masked, so submitting it would overwrite the real value with dots.
  const defaults = {
    employeeCode: employee.employeeCode,
    name: employee.name,
    title: employee.title ?? "",
    department: employee.department,
    employment: employee.employment,
    email: employee.email ?? "",
    phone: employee.phone ?? "",
    address: employee.address ?? "",
    workLocation: employee.workLocation ?? "",
    workMode: employee.workMode ?? "ONSITE",
    startDate: employee.startDate ? employee.startDate.slice(0, 10) : "",
    dob: employee.dob ? employee.dob.slice(0, 10) : "",
    gender: employee.gender ?? "",
    status: employee.status,
    visa: employee.visa ?? "",
    emergencyContact: employee.emergencyContact ?? "",
    hourlyRate: employee.hourlyRate ? Number(employee.hourlyRate) : undefined,
    vendorRate: employee.vendorRate ? Number(employee.vendorRate) : undefined,
  } as Partial<EmployeeInput>;

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Edit employee"
        subtitle={`${employee.name} · ${employee.employeeCode}`}
        actions={
          <Link href={`/employees/${id}`} className="btn-secondary">
            <IconArrowLeft /> Back to profile
          </Link>
        }
      />

      {updateEmployee.isError && (
        <div className="mb-4 rounded-lg bg-bad-bg px-4 py-3 text-[13px] font-semibold text-bad">
          {(updateEmployee.error as Error).message}
        </div>
      )}

      <Panel title="Employee details">
        <div className="px-5 pb-5">
          <EmployeeForm
            defaultValues={defaults}
            onSubmit={handleSubmit}
            isPending={updateEmployee.isPending}
            submitLabel="Save changes"
          />
          <p className="mt-3 text-[12px] text-muted">
            SSN is not editable here. It is stored encrypted and only ever
            displayed masked; changing it requires a separate, audited action.
          </p>
        </div>
      </Panel>
    </div>
  );
}

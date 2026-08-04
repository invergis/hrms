"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  useEmployee,
  useUpdateEmployee,
  useDeleteEmployee,
  useRelatedCounts,
} from "@/hooks/use-employees";
import { EmployeeForm } from "@/components/employee-form";
import { DeleteEmployeeDialog } from "@/components/employee-delete-dialog";
import type { EmployeeInput } from "@invergis/shared";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

export default function EmployeeProfilePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const { data: employee, isLoading } = useEmployee(id);
  const { data: relatedCounts } = useRelatedCounts(id);
  const updateEmployee = useUpdateEmployee(id);
  const deleteEmployee = useDeleteEmployee();

  if (isLoading || !employee) return <div className="text-sm text-slate-400">Loading…</div>;

  const e = employee as any;

  function handleSave(values: EmployeeInput) {
    updateEmployee.mutate(values, { onSuccess: () => setEditing(false) });
  }

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-[#e7f1f9] text-[16px] font-bold text-[#0E65A7]">
            {e.initials}
          </span>
          <div>
            <h1 className="page-title">{e.name}</h1>
            <p className="subtitle">{e.title || e.department} · {e.employeeCode}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {!editing && (
            <>
              <button onClick={() => setEditing(true)} className="btn-secondary">Edit</button>
              {e.deleted === "NONE" && (
                <button onClick={() => setDeleteOpen(true)} className="btn bg-bad text-white">Delete</button>
              )}
            </>
          )}
        </div>
      </div>

      {editing ? (
        <div className="panel p-6">
          <EmployeeForm
            defaultValues={{
              ...e,
              dob: e.dob ? e.dob.slice(0, 10) : undefined,
              startDate: e.startDate ? e.startDate.slice(0, 10) : undefined,
              annualSalary: Number(e.annualSalary),
            }}
            onSubmit={handleSave}
            isPending={updateEmployee.isPending}
            submitLabel="Save Changes"
          />
          <button onClick={() => setEditing(false)} className="mt-2 text-sm text-slate-500 hover:underline">Cancel</button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-border bg-white p-4">
              <div className="text-xs text-slate-500">Payroll cost</div>
              <div className="mt-1 text-xl font-semibold">{money(e.payrollCost)}</div>
            </div>
            <div className="rounded-xl border border-border bg-white p-4">
              <div className="text-xs text-slate-500">Revenue</div>
              <div className="mt-1 text-xl font-semibold">{money(e.revenue)}</div>
            </div>
            <div className="rounded-xl border border-border bg-white p-4">
              <div className="text-xs text-slate-500">Other expenses</div>
              <div className="mt-1 text-xl font-semibold">{money(e.expenseCost)}</div>
            </div>
            <div className="rounded-xl border border-border bg-white p-4">
              <div className="text-xs text-slate-500">Profit</div>
              <div className={`mt-1 text-xl font-semibold ${e.profit < 0 ? "text-red-600" : ""}`}>{money(e.profit)}</div>
            </div>
          </div>

          <div className="panel p-6">
            <h2 className="mb-3 text-sm font-medium">Profile details</h2>
            <div className="grid grid-cols-2 gap-y-2 text-sm">
              <span className="text-slate-500">Department</span><span>{e.department}</span>
              <span className="text-slate-500">Employment type</span><span>{e.employment.replace("_", " ")}</span>
              <span className="text-slate-500">Email</span><span>{e.email || "—"}</span>
              <span className="text-slate-500">Phone</span><span>{e.phone || "—"}</span>
              <span className="text-slate-500">Address</span><span>{e.address || "—"}</span>
              <span className="text-slate-500">Date of joining</span><span>{e.startDate ? new Date(e.startDate).toLocaleDateString() : "—"}</span>
              <span className="text-slate-500">Status</span><span>{e.status}</span>
              <span className="text-slate-500">Annual salary</span><span>{money(Number(e.annualSalary))}</span>
              <span className="text-slate-500">Visa status</span><span>{e.visa || "—"}</span>
              <span className="text-slate-500">Emergency contact</span><span>{e.emergencyContact || "—"}</span>
            </div>
          </div>
        </>
      )}

      {deleteOpen && (
        <DeleteEmployeeDialog
          title="Delete Employee"
          targetLabel={e.name}
          relatedCounts={relatedCounts}
          isPending={deleteEmployee.isPending}
          onCancel={() => setDeleteOpen(false)}
          onConfirm={(data) => {
            deleteEmployee.mutate({ id, ...data }, { onSuccess: () => router.push("/employees") });
          }}
        />
      )}
    </div>
  );
}

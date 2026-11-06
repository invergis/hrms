"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  useC2CTimesheet, useUpdateC2CTimesheet, useDeleteC2CTimesheet, useSubmitC2CTimesheet, useApproveC2CTimesheet, useRejectC2CTimesheet,
  useAddC2CTimesheetEntry, useUpdateC2CTimesheetEntry, useDeleteC2CTimesheetEntry, type C2CTimesheetEntry,
} from "@/hooks/use-c2c-timesheets";
import { useCan } from "@/hooks/use-permissions";
import { UnavailableBadge } from "@/components/joining-override";
import { beforeJoining, OVERRIDE_ROLE } from "@/lib/joining-date";
import { EmployeesTabs } from "@/components/employees-tabs";
import { PageHeader, Panel, StatusPill, EmptyRow, ConfirmDialog } from "@/components/ui";
import { IconArrowLeft, IconPlus } from "@/components/icons";
import { C2CTimesheetDialog, C2CDailyEntryDialog } from "@/components/c2c-timesheet-dialogs";

const date = (v?: string | null) => (v ? new Date(v).toLocaleDateString() : "—");

export default function C2CTimesheetDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: timesheet, isLoading } = useC2CTimesheet(id);
  const { user, isLoading: userLoading } = useCan();
  const updateTimesheet = useUpdateC2CTimesheet(id);
  const deleteTimesheet = useDeleteC2CTimesheet();
  const submitTimesheet = useSubmitC2CTimesheet();
  const approveTimesheet = useApproveC2CTimesheet();
  const rejectTimesheet = useRejectC2CTimesheet();
  const addEntry = useAddC2CTimesheetEntry(id);
  const updateEntry = useUpdateC2CTimesheetEntry(id);
  const deleteEntry = useDeleteC2CTimesheetEntry(id);

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [entryDialog, setEntryDialog] = useState<{ mode: "add" } | { mode: "edit"; entry: C2CTimesheetEntry } | null>(null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  if (isLoading || userLoading || !timesheet) {
    return (
      <div>
        <EmployeesTabs />
        <PageHeader title="Timesheet" actions={<Link href="/employees/c2c/timesheets" className="btn-secondary"><IconArrowLeft /> Timesheets</Link>} />
        <p className="py-12 text-center text-muted">Loading…</p>
      </div>
    );
  }

  // A link to a locked period opens nothing, for anyone but an Administrator.
  const locked = beforeJoining(timesheet.consultant.startDate, timesheet.periodEnd);
  if (locked && user?.role !== OVERRIDE_ROLE) {
    return (
      <div>
        <EmployeesTabs />
        <PageHeader title="Timesheet" actions={<Link href="/employees/c2c/timesheets" className="btn-secondary"><IconArrowLeft /> Timesheets</Link>} />
        <div className="grid justify-items-center gap-2 py-12 text-center text-muted">
          <UnavailableBadge />
          <p className="m-0 text-[13px]">{timesheet.label} is before {timesheet.consultant.name}'s joining date.</p>
        </div>
      </div>
    );
  }

  const editable = timesheet.status === "DRAFT";

  return (
    <div>
      <EmployeesTabs />
      <PageHeader
        title={`${timesheet.consultant.name} · ${timesheet.client.name}`}
        subtitle={timesheet.label}
        actions={
          <>
            <Link href="/employees/c2c/timesheets" className="btn-secondary"><IconArrowLeft /> Timesheets</Link>
            {editable && (
              <>
                <button onClick={() => setEditOpen(true)} className="btn-secondary">Edit</button>
                <button onClick={() => setDeleteOpen(true)} className="btn-danger">Delete</button>
                <button
                  onClick={() => submitTimesheet.mutate(id)}
                  disabled={submitTimesheet.isPending || Number(timesheet.totalHours) <= 0}
                  className="btn-primary disabled:opacity-60"
                >
                  {submitTimesheet.isPending ? "Submitting…" : "Submit"}
                </button>
              </>
            )}
            {timesheet.status === "SUBMITTED" && (
              <>
                <button onClick={() => setRejectOpen(true)} className="btn-secondary">Return to draft</button>
                <button onClick={() => approveTimesheet.mutate(id)} disabled={approveTimesheet.isPending} className="btn-primary disabled:opacity-60">
                  {approveTimesheet.isPending ? "Approving…" : "Approve"}
                </button>
              </>
            )}
            {timesheet.status === "APPROVED" && (
              <button onClick={() => setRejectOpen(true)} className="btn-secondary">Return to draft</button>
            )}
          </>
        }
      />

      {locked && <div className="mb-4"><UnavailableBadge /></div>}

      <section className="mb-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-[14px] border border-line bg-white p-[15px]">
          <div className="text-[11px] font-bold uppercase text-muted">Status</div>
          <div className="mt-1.5"><StatusPill status={timesheet.status} /></div>
        </div>
        <div className="rounded-[14px] border border-line bg-white p-[15px]">
          <div className="text-[11px] font-bold uppercase text-muted">Total hours</div>
          <div className="mt-1.5 font-bold">{Number(timesheet.totalHours).toFixed(2)}</div>
        </div>
        <div className="rounded-[14px] border border-line bg-white p-[15px]">
          <div className="text-[11px] font-bold uppercase text-muted">Submitted</div>
          <div className="mt-1.5 font-bold">{date(timesheet.submittedAt)}</div>
        </div>
        <div className="rounded-[14px] border border-line bg-white p-[15px]">
          <div className="text-[11px] font-bold uppercase text-muted">Approved</div>
          <div className="mt-1.5 font-bold">{date(timesheet.approvedAt)}</div>
        </div>
      </section>

      {timesheet.notes && (
        <Panel title="Notes" className="mb-5">
          <p className="whitespace-pre-line px-5 pb-5 text-[13px] text-muted">{timesheet.notes}</p>
        </Panel>
      )}

      <Panel
        title="Daily breakdown"
        subtitle={`${timesheet.entries.length} entr${timesheet.entries.length === 1 ? "y" : "ies"} (optional)`}
        action={editable ? <button onClick={() => setEntryDialog({ mode: "add" })} className="btn-secondary"><IconPlus /> Add entry</button> : undefined}
      >
        <div className="overflow-x-auto">
          <table className="data-table min-w-[560px]">
            <thead><tr>{["Date", "Hours", "Notes", ""].map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>
              {timesheet.entries.length === 0
                ? <EmptyRow colSpan={4} message="No daily entries — total hours were entered directly." />
                : timesheet.entries.map((entry) => (
                  <EntryRow key={entry.id} entry={entry} editable={editable}
                    onEdit={() => setEntryDialog({ mode: "edit", entry })}
                    onDelete={() => deleteEntry.mutate(entry.id)}
                  />
                ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {editOpen && (
        <C2CTimesheetDialog
          timesheet={timesheet}
          isPending={updateTimesheet.isPending}
          error={updateTimesheet.error as any}
          onCancel={() => setEditOpen(false)}
          onSave={(v) => updateTimesheet.mutate({ totalHours: v.totalHours, notes: v.notes }, { onSuccess: () => setEditOpen(false) })}
        />
      )}

      {entryDialog && (
        <C2CDailyEntryDialog
          joinDate={timesheet.consultant.startDate}
          personName={timesheet.consultant.name}
          periodStart={timesheet.periodStart}
          periodEnd={timesheet.periodEnd}
          initial={entryDialog.mode === "edit" ? entryDialog.entry : undefined}
          isPending={entryDialog.mode === "add" ? addEntry.isPending : updateEntry.isPending}
          error={((entryDialog.mode === "add" ? addEntry.error : updateEntry.error) as any)?.message}
          onCancel={() => setEntryDialog(null)}
          onSave={(v) => {
            if (entryDialog.mode === "add") {
              addEntry.mutate(v, { onSuccess: () => setEntryDialog(null) });
            } else {
              updateEntry.mutate({ entryId: entryDialog.entry.id, ...v }, { onSuccess: () => setEntryDialog(null) });
            }
          }}
        />
      )}

      {deleteOpen && (
        <ConfirmDialog
          title="Delete timesheet"
          message={`Delete this draft timesheet for ${timesheet.consultant.name} @ ${timesheet.client.name} (${timesheet.label})?`}
          onCancel={() => setDeleteOpen(false)}
          onConfirm={() => deleteTimesheet.mutate(id, { onSuccess: () => router.push("/employees/c2c/timesheets") })}
          isPending={deleteTimesheet.isPending}
        />
      )}

      {rejectOpen && (
        <ConfirmDialog
          title="Return to draft"
          message="Send this timesheet back to Draft so it can be edited again?"
          confirmLabel="Return to draft"
          danger={false}
          onCancel={() => setRejectOpen(false)}
          onConfirm={() => rejectTimesheet.mutate({ id, reason: rejectReason || undefined }, { onSuccess: () => setRejectOpen(false) })}
          isPending={rejectTimesheet.isPending}
        />
      )}
    </div>
  );
}

function EntryRow({
  entry, editable, onEdit, onDelete,
}: { entry: C2CTimesheetEntry; editable: boolean; onEdit: () => void; onDelete: () => void }) {
  return (
    <tr>
      <td className="text-[12px]">{date(entry.workDate)}</td>
      <td className="font-semibold">{Number(entry.hours).toFixed(2)}</td>
      <td className="text-[12px] text-muted">{entry.notes ?? "—"}</td>
      <td className="text-right">
        {editable && (
          <div className="flex justify-end gap-1.5">
            <button onClick={onEdit} className="icon-btn">Edit</button>
            <button onClick={onDelete} className="icon-btn-danger">Remove</button>
          </div>
        )}
      </td>
    </tr>
  );
}

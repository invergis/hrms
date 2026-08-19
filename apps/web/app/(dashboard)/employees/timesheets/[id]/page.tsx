"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  useTimesheet, useUpdateTimesheet, useDeleteTimesheet, useSubmitTimesheet, useApproveTimesheet, useRejectTimesheet,
  useAddTimesheetEntry, useUpdateTimesheetEntry, useDeleteTimesheetEntry, type TimesheetEntry,
} from "@/hooks/use-timesheets";
import { useGenerateInvoice } from "@/hooks/use-invoices";
import { PageHeader, Panel, StatusPill, EmptyRow, ConfirmDialog } from "@/components/ui";
import { IconArrowLeft, IconPlus } from "@/components/icons";
import { TimesheetDialog, DailyEntryDialog } from "@/components/timesheet-dialogs";

const date = (v?: string | null) => (v ? new Date(v).toLocaleDateString() : "—");

export default function TimesheetDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: timesheet, isLoading } = useTimesheet(id);
  const updateTimesheet = useUpdateTimesheet(id);
  const deleteTimesheet = useDeleteTimesheet();
  const submitTimesheet = useSubmitTimesheet();
  const approveTimesheet = useApproveTimesheet();
  const rejectTimesheet = useRejectTimesheet();
  const addEntry = useAddTimesheetEntry(id);
  const updateEntry = useUpdateTimesheetEntry(id);
  const deleteEntry = useDeleteTimesheetEntry(id);
  const generateInvoice = useGenerateInvoice();

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [entryDialog, setEntryDialog] = useState<{ mode: "add" } | { mode: "edit"; entry: TimesheetEntry } | null>(null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  if (isLoading || !timesheet) {
    return (
      <div>
        <PageHeader title="Timesheet" actions={<Link href="/employees/timesheets" className="btn-secondary"><IconArrowLeft /> Timesheets</Link>} />
        <p className="py-12 text-center text-muted">Loading…</p>
      </div>
    );
  }

  const editable = timesheet.status === "DRAFT";

  return (
    <div>
      <PageHeader
        title={`${timesheet.employee.name} · ${timesheet.vendor.name}`}
        subtitle={timesheet.label}
        actions={
          <>
            <Link href="/employees/timesheets" className="btn-secondary"><IconArrowLeft /> Timesheets</Link>
            {editable && (
              <>
                <button onClick={() => setEditOpen(true)} className="btn-secondary">Edit</button>
                <button onClick={() => setDeleteOpen(true)} className="btn bg-bad text-white">Delete</button>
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
              <>
                <button onClick={() => setRejectOpen(true)} className="btn-secondary">Return to draft</button>
                <button
                  onClick={() => generateInvoice.mutate({ vendorId: timesheet.vendorId, periodStart: timesheet.periodStart })}
                  disabled={generateInvoice.isPending}
                  className="btn-primary disabled:opacity-60"
                >
                  {generateInvoice.isPending ? "Generating…" : "Generate invoice"}
                </button>
              </>
            )}
          </>
        }
      />

      {generateInvoice.isError && (
        <div className="mb-5 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">
          {(generateInvoice.error as any)?.message ?? "Could not generate the invoice."}
        </div>
      )}
      {generateInvoice.isSuccess && generateInvoice.data && (
        <div className="mb-5 rounded-lg bg-good-bg px-3 py-2.5 text-[13px] font-semibold text-good">
          Invoice {generateInvoice.data.invoiceNumber} generated.{" "}
          <Link href={`/employees/invoices/${generateInvoice.data.id}`} className="underline">View invoice</Link>
        </div>
      )}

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
        <TimesheetDialog
          timesheet={timesheet}
          isPending={updateTimesheet.isPending}
          error={updateTimesheet.error as any}
          onCancel={() => setEditOpen(false)}
          onSave={(v) => updateTimesheet.mutate({ totalHours: v.totalHours, notes: v.notes }, { onSuccess: () => setEditOpen(false) })}
        />
      )}

      {entryDialog && (
        <DailyEntryDialog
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
          message={`Delete this draft timesheet for ${timesheet.employee.name} @ ${timesheet.vendor.name} (${timesheet.label})?`}
          onCancel={() => setDeleteOpen(false)}
          onConfirm={() => deleteTimesheet.mutate(id, { onSuccess: () => router.push("/employees/timesheets") })}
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
}: { entry: TimesheetEntry; editable: boolean; onEdit: () => void; onDelete: () => void }) {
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

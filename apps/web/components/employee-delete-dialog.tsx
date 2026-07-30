"use client";

import { useState } from "react";
import { DELETE_REASONS } from "@invergis/shared";

interface RelatedCounts {
  payroll: number;
  expenses: number;
  revenue: number;
  reports: number;
  hasRelated: boolean;
}

interface Props {
  title: string;
  targetLabel: string; // e.g. employee name, or "3 selected employees"
  relatedCounts?: RelatedCounts; // omit for bulk delete (original app doesn't show this there either)
  onCancel: () => void;
  onConfirm: (data: { type: "soft" | "permanent"; reason: string; reasonOther?: string; relatedMode?: "cascade" | "keep" }) => void;
  isPending?: boolean;
}

export function DeleteEmployeeDialog({ title, targetLabel, relatedCounts, onCancel, onConfirm, isPending }: Props) {
  const [type, setType] = useState<"soft" | "permanent">("soft");
  const [reason, setReason] = useState("");
  const [reasonOther, setReasonOther] = useState("");
  const [relatedMode, setRelatedMode] = useState<"cascade" | "keep">("cascade");
  const [error, setError] = useState<string | null>(null);

  const showRelatedChoice = type === "permanent" && relatedCounts?.hasRelated;

  function handleConfirm() {
    if (!reason) return setError("Please select a reason for deletion.");
    if (reason === "Other" && !reasonOther.trim()) return setError("Please describe the reason for deletion.");
    setError(null);
    onConfirm({ type, reason, reasonOther: reason === "Other" ? reasonOther : undefined, relatedMode: showRelatedChoice ? relatedMode : undefined });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold">{title}</h2>
          <button onClick={onCancel} className="text-slate-400 hover:text-slate-600">×</button>
        </div>

        <p className="text-sm text-slate-600">
          Are you sure you want to delete <b>{targetLabel}</b>?
        </p>

        {relatedCounts?.hasRelated && (
          <div className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
            This employee has related records — Payroll: {relatedCounts.payroll}, Expenses: {relatedCounts.expenses}, Revenue:{" "}
            {relatedCounts.revenue}, Reports: {relatedCounts.reports}.
          </div>
        )}

        {showRelatedChoice && (
          <div className="mt-3 space-y-2 text-sm">
            <label className="flex items-start gap-2">
              <input type="radio" checked={relatedMode === "cascade"} onChange={() => setRelatedMode("cascade")} className="mt-1" />
              Delete employee and all related records
            </label>
            <label className="flex items-start gap-2">
              <input type="radio" checked={relatedMode === "keep"} onChange={() => setRelatedMode("keep")} className="mt-1" />
              Keep related records but mark employee as Deleted
            </label>
          </div>
        )}

        <label className="mt-4 block text-xs font-medium text-slate-500">DELETE TYPE</label>
        <select value={type} onChange={(e) => setType(e.target.value as "soft" | "permanent")} className="mt-1 w-full rounded-md border border-border px-3 py-2 text-sm">
          <option value="soft">Soft Delete (mark as Deleted, keep all data)</option>
          <option value="permanent">Permanent Delete (remove all data)</option>
        </select>

        <label className="mt-3 block text-xs font-medium text-slate-500">REASON FOR DELETION</label>
        <select value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 w-full rounded-md border border-border px-3 py-2 text-sm">
          <option value="">Select a reason…</option>
          {DELETE_REASONS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>

        {reason === "Other" && (
          <textarea
            value={reasonOther}
            onChange={(e) => setReasonOther(e.target.value)}
            placeholder="Enter reason"
            className="mt-3 w-full rounded-md border border-border px-3 py-2 text-sm"
          />
        )}

        {error && <p className="mt-2 text-xs text-red-600">{error}</p>}

        <div className="mt-3 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">⚠ This action cannot be undone.</div>

        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onCancel} className="rounded-md border border-border px-4 py-2 text-sm">Cancel</button>
          <button
            onClick={handleConfirm}
            disabled={isPending}
            className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
          >
            {isPending ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

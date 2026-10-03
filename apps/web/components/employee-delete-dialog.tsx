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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#F8FAFD]/80 backdrop-blur-[2px] px-4">
      <div className="w-full max-w-md rounded-[10px] bg-white p-6 border border-line shadow-[0_12px_40px_rgba(22,35,58,.10)]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="m-0 text-[16px] font-semibold">{title}</h2>
          <button onClick={onCancel} className="cursor-pointer border-0 bg-transparent px-1 text-[21px] text-muted hover:text-ink">×</button>
        </div>

        <p className="text-[#526176]">
          Are you sure you want to delete <b>{targetLabel}</b>?
        </p>

        {relatedCounts?.hasRelated && (
          <div className="mt-3 rounded-lg bg-warn-bg px-3 py-2.5 text-[12px] font-semibold text-warn">
            This employee has related records — Payroll: {relatedCounts.payroll}, Expenses: {relatedCounts.expenses}, Revenue:{" "}
            {relatedCounts.revenue}, Reports: {relatedCounts.reports}.
          </div>
        )}

        {showRelatedChoice && (
          <div className="mt-3 space-y-2">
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

        <label className="mt-4 block text-[12px] font-semibold text-[#526176]">DELETE TYPE</label>
        <select value={type} onChange={(e) => setType(e.target.value as "soft" | "permanent")} className="mt-1 w-full rounded-[7px] border border-[#DCE5F0] bg-white px-[9px] py-2 text-[#263449]">
          <option value="soft">Soft Delete (mark as Deleted, keep all data)</option>
          <option value="permanent">Permanent Delete (remove all data)</option>
        </select>

        <label className="mt-3 block text-[12px] font-semibold text-[#526176]">REASON FOR DELETION</label>
        <select value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 w-full rounded-[7px] border border-[#DCE5F0] bg-white px-[9px] py-2 text-[#263449]">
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
            className="mt-3 w-full rounded-[7px] border border-[#DCE5F0] bg-white px-[9px] py-2 text-[#263449]"
          />
        )}

        {error && <p className="mt-2 text-[12px] font-semibold text-bad">{error}</p>}

        <div className="mt-3.5 rounded-lg bg-bad-bg px-3 py-2.5 text-[12px] font-semibold text-bad">⚠ This action cannot be undone.</div>

        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button
            onClick={handleConfirm}
            disabled={isPending}
            className="btn bg-bad text-white disabled:opacity-60"
          >
            {isPending ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

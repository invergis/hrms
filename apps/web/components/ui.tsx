"use client";


import Link from "next/link";

/**
 * Turns a database enum into readable text: FULL_TIME → "Full time",
 * PARTIALLY_PAID → "Partially paid". Only the first word is capitalised, so
 * labels read as prose rather than shouting.
 */
export function formatEnum(value?: string | null): string {
  if (!value) return "—";
  const words = value.replace(/_/g, " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Shared presentational building blocks matching the original app's design. */

export function PageHeader({
  title, subtitle, extra, actions,
}: { title: string; subtitle?: string; extra?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <header className="mb-[25px] flex flex-wrap items-center justify-between gap-[18px]">
      <div>
        <h1 className="page-title">{title}</h1>
        {subtitle && <div className="subtitle">{subtitle}</div>}
        {extra}
      </div>
      {actions && <div className="flex flex-wrap gap-[9px]">{actions}</div>}
    </header>
  );
}

/** Accent palettes for metric cards — icon badge tint plus the matching bar. */
export const METRIC_TONES = {
  blue:   { bg: "bg-blue-soft",      fg: "text-blue",        bar: "bg-blue" },
  green:  { bg: "bg-good-bg",        fg: "text-good",        bar: "bg-good" },
  purple: { bg: "bg-[#f3e8ff]",      fg: "text-[#7c3aed]",   bar: "bg-[#7c3aed]" },
  amber:  { bg: "bg-warn-bg",        fg: "text-warn",        bar: "bg-expense" },
  red:    { bg: "bg-bad-bg",         fg: "text-bad",         bar: "bg-bad" },
  slate:  { bg: "bg-[#eef2f7]",      fg: "text-muted",       bar: "bg-[#93a3b8]" },
} as const;

export type MetricTone = keyof typeof METRIC_TONES;

export function Metric({
  label, value, note, good, icon, tone = "blue",
}: {
  label: string;
  value: string | number;
  note?: string;
  good?: boolean;
  icon?: React.ReactNode;
  tone?: MetricTone;
}) {
  const t = METRIC_TONES[tone];
  return (
    <div className="metric">
      {icon && <span className={`metric-icon ${t.bg} ${t.fg}`}>{icon}</span>}
      <div className="min-w-0">
        <div className="metric-label">{label}</div>
        <div className="metric-value">{value}</div>
        {note && <div className={good ? "metric-note" : "metric-note-neutral"}>{note}</div>}
      </div>
      <span className={`metric-bar ${t.bar}`} />
    </div>
  );
}

export function Panel({
  title, subtitle, action, children, className = "",
}: { title?: string; subtitle?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`panel ${className}`}>
      {(title || action) && (
        <div className="panel-head">
          <div>
            {title && <h2 className="panel-title">{title}</h2>}
            {subtitle && <div className="subtitle">{subtitle}</div>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function TableFoot({
  showing, total, page, totalPages, onPrev, onNext, label = "records",
}: { showing: number; total: number; page: number; totalPages: number; onPrev: () => void; onNext: () => void; label?: string }) {
  return (
    <div className="table-foot">
      <span>Showing {showing} of {total} {label}</span>
      <span className="flex items-center gap-1.5">
        <button disabled={page <= 1} onClick={onPrev} className="rounded-md border border-line bg-white px-2.5 py-[5px] font-semibold text-[#526176] disabled:opacity-40">‹ Previous</button>
        <strong>{page}</strong> / {totalPages}
        <button disabled={page >= totalPages} onClick={onNext} className="rounded-md border border-line bg-white px-2.5 py-[5px] font-semibold text-[#526176] disabled:opacity-40">Next ›</button>
      </span>
    </div>
  );
}

export function Avatar({ initials, size = "sm" }: { initials: string; size?: "sm" | "md" | "lg" }) {
  const cls = size === "lg"
    ? "h-12 w-12 text-[13px]"
    : size === "md" ? "h-[33px] w-[33px] text-[11px]" : "h-[27px] w-[27px] text-[10px]";
  return <span className={`grid place-items-center rounded-full bg-[#e7f1f9] font-bold text-[#0E65A7] ${cls}`}>{initials}</span>;
}

/** Maps a status string to the right pill styling. */
export function StatusPill({ status }: { status: string }) {
  const s = status.toUpperCase();
  const cls =
    ["PAID", "APPROVED", "ACTIVE", "HIRED", "GENERATED", "OPEN"].includes(s) ? "status-positive"
    : ["PENDING", "PARTIALLY_PAID", "DRAFT", "ON_HOLD", "SCREENING", "INTERVIEW", "OFFER"].includes(s) ? "status-pending"
    : ["REJECTED", "OVERDUE", "CANCELLED"].includes(s) ? "status-negative"
    : "status-neutral";
  return <span className={cls}>{formatEnum(status)}</span>;
}

export function EmptyRow({ colSpan, message }: { colSpan: number; message: string }) {
  return <tr><td colSpan={colSpan} className="py-8 text-center text-muted">{message}</td></tr>;
}

export function DialogShell({
  title, onCancel, children, footer, wide,
}: { title: string; onCancel: () => void; children: React.ReactNode; footer: React.ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#0d2f4acc] px-4 py-8">
      <div className={`w-full rounded-[13px] bg-white shadow-[0_24px_70px_#0d2f4a55] ${wide ? "max-w-[720px]" : "max-w-[600px]"}`}>
        <div className="flex items-center justify-between border-b border-line px-[21px] py-[18px]">
          <h2 className="m-0 text-[16px] font-semibold">{title}</h2>
          <button onClick={onCancel} className="cursor-pointer border-0 bg-transparent px-1 text-[21px] text-muted hover:text-ink">×</button>
        </div>
        <div className="px-[21px] py-5">{children}</div>
        <div className="flex justify-end gap-[9px] border-t border-line px-[21px] py-4">{footer}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  title, message, confirmLabel = "Delete", onCancel, onConfirm, isPending, danger = true,
}: { title: string; message: string; confirmLabel?: string; onCancel: () => void; onConfirm: () => void; isPending?: boolean; danger?: boolean }) {
  return (
    <DialogShell
      title={title}
      onCancel={onCancel}
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button
            onClick={onConfirm}
            disabled={isPending}
            className={danger ? "btn bg-bad text-white disabled:opacity-60" : "btn-primary"}
          >
            {isPending ? "Working…" : confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-[#526176]">{message}</p>
      {danger && <div className="mt-3.5 rounded-lg bg-bad-bg px-3 py-2.5 text-[12px] font-semibold text-bad">⚠ This action cannot be undone.</div>}
    </DialogShell>
  );
}

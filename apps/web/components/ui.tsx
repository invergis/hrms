"use client";

import { createContext, useContext } from "react";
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
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="page-title">{title}</h1>
        {subtitle && <div className="subtitle">{subtitle}</div>}
        {extra}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/** Accent palettes for metric cards — icon badge tint plus the matching bar. */
export const METRIC_TONES = {
  blue:   { bg: "bg-blue-soft",      fg: "text-blue",        bar: "bg-blue" },
  green:  { bg: "bg-good-bg",        fg: "text-good",        bar: "bg-good" },
  // Muted rather than saturated violet, per the quieter theme.
  purple: { bg: "bg-surface",        fg: "text-[#4f6a8f]",   bar: "bg-[#8aa0bd]" },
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
  return <span className={`grid place-items-center rounded-full bg-[#E6F1FE] font-bold text-[#176FB1] ${cls}`}>{initials}</span>;
}

/** Maps a status string to the right pill styling. */
export function StatusPill({ status }: { status: string }) {
  const s = status.toUpperCase();
  const cls =
    ["PAID", "APPROVED", "ACTIVE", "HIRED", "GENERATED", "OPEN", "INVOICED"].includes(s) ? "status-positive"
    : ["PENDING", "PARTIALLY_PAID", "DRAFT", "ON_HOLD", "SCREENING", "INTERVIEW", "OFFER", "SUBMITTED"].includes(s) ? "status-pending"
    : ["REJECTED", "OVERDUE", "CANCELLED"].includes(s) ? "status-negative"
    : "status-neutral";
  return <span className={cls}>{formatEnum(status)}</span>;
}

/** Small "i" with an explanation. Focusable, so keyboard and touch users can
 *  reach it, and the text is its accessible name. */
export function InfoTip({ text }: { text: string }) {
  return (
    <span
      tabIndex={0}
      role="img"
      title={text}
      aria-label={text}
      className="ml-1 inline-grid h-3.5 w-3.5 cursor-help place-items-center rounded-full border border-line align-[-1px] text-[9px] font-bold not-italic text-muted"
    >
      i
    </span>
  );
}

export function EmptyRow({ colSpan, message }: { colSpan: number; message: string }) {
  return <tr><td colSpan={colSpan} className="py-10 text-center text-[13px] text-muted">{message}</td></tr>;
}

export function DialogShell({
  title, onCancel, children, footer, wide,
}: { title: string; onCancel: () => void; children: React.ReactNode; footer: React.ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#F8FAFD]/80 backdrop-blur-[2px] px-3 py-6 sm:px-4 sm:py-8">
      <div className={`w-full rounded-[10px] bg-white border border-line shadow-[0_12px_40px_rgba(22,35,58,.10)] ${wide ? "max-w-[720px]" : "max-w-[600px]"}`}>
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-5">
          <h2 className="m-0 text-[16px] font-semibold">{title}</h2>
          <button onClick={onCancel} className="cursor-pointer border-0 bg-transparent px-1 text-[21px] text-muted hover:text-ink">×</button>
        </div>
        <div className="px-4 py-5 sm:px-5">{children}</div>
        <div className="flex flex-wrap justify-end gap-2 border-t border-line px-4 py-3.5 sm:px-5">{footer}</div>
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


// ---------------------------------------------------------------------------
// Form layout
//
// Every add/edit dialog previously stacked fields into two narrow columns,
// which meant long forms scrolled for several screens while most of the
// viewport went unused. These give a wide shell, grouped sections and a
// responsive grid so a form of twenty fields fits on one screen.
// ---------------------------------------------------------------------------

/** Header for full-page forms (Add employee, Add C2C consultant): a quiet
 *  back link, a large title and one line of description. */
export function FormPageHeader({ backHref, backLabel, title, description }: {
  backHref: string; backLabel: string; title: string; description: string;
}) {
  return (
    <header>
      <Link href={backHref} className="inline-flex items-center gap-1.5 rounded-[6px] text-[13px] font-medium text-muted no-underline hover:text-ink">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
        {backLabel}
      </Link>
      <h1 className="m-0 mt-5 text-[26px] font-semibold leading-tight tracking-[-.5px] text-ink sm:text-[30px]">{title}</h1>
      <p className="mb-0 mt-2 text-[14.5px] text-muted">{description}</p>
    </header>
  );
}

/** "compact" packs long forms onto one screen; "spacious" matches the Add
 *  employee page (sentence-case labels, taller inputs, divided sections). */
type FormVariant = "compact" | "spacious";
const FormVariantContext = createContext<FormVariant>("compact");

/** Wider than DialogShell, and scrolls the body rather than the whole dialog. */
export function FormDialog({
  title, subtitle, onCancel, footer, children, size = "wide", variant = "compact",
}: {
  title: string;
  subtitle?: string;
  onCancel: () => void;
  footer: React.ReactNode;
  children: React.ReactNode;
  size?: "wide" | "full";
  variant?: FormVariant;
}) {
  if (variant === "spacious") {
    return (
      <FormVariantContext.Provider value="spacious">
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#16233A]/25 backdrop-blur-[2px] p-2 sm:p-6"
          onClick={onCancel}
        >
          <div
            role="dialog" aria-modal="true" aria-labelledby="form-dialog-title"
            className="form-spacious flex max-h-[calc(100dvh-16px)] w-full max-w-[1240px] flex-col overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white shadow-[0_20px_50px_rgba(22,35,58,.14)] sm:max-h-[calc(100dvh-48px)]"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] px-5 py-5 sm:px-8 sm:py-6">
              <div className="min-w-0">
                <h2 id="form-dialog-title" className="m-0 text-[22px] font-semibold tracking-[-.4px] text-ink">{title}</h2>
                {subtitle && <p className="mb-0 mt-1 text-[14px] text-muted">{subtitle}</p>}
              </div>
              <button
                onClick={onCancel}
                aria-label="Close"
                className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-[8px] border-0 bg-transparent text-[22px] leading-none text-muted transition-colors hover:bg-surface hover:text-ink"
              >
                ×
              </button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 sm:px-8 [&>[role=alert]]:mb-0 [&>[role=alert]]:mt-6">{children}</div>

            <footer className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#E2E8F0] bg-white px-5 py-4 sm:px-8 [&_.btn-primary]:h-10 [&_.btn-primary]:px-5 [&_.btn-secondary]:h-10 [&_.btn-secondary]:px-4">
              {footer}
            </footer>
          </div>
        </div>
      </FormVariantContext.Provider>
    );
  }

  const width = size === "full" ? "max-w-[1600px]" : "max-w-[1440px]";

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#F8FAFD]/80 backdrop-blur-[2px] p-3 sm:p-4"
      onClick={onCancel}
    >
      <div
        className={`w-full ${width} overflow-hidden rounded-[10px] bg-white border border-line shadow-[0_12px_40px_rgba(22,35,58,.10)]`}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-4 border-b border-line px-4 py-3 sm:px-6">
          <div>
            <h2 className="m-0 text-[17px] font-semibold tracking-[-.2px]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[13px] text-muted">{subtitle}</p>}
          </div>
          <button
            onClick={onCancel}
            aria-label="Close"
            className="cursor-pointer border-0 bg-transparent p-1 text-[20px] leading-none text-muted transition-colors hover:text-ink"
          >
            ×
          </button>
        </header>

        {/* Capped so the footer stays reachable without scrolling the page. */}
        <div className="max-h-[calc(100dvh-150px)] overflow-y-auto px-4 py-4 sm:px-6">
          {children}
        </div>

        <footer className="flex flex-wrap justify-end gap-2.5 border-t border-line bg-[#fbfcfe] px-4 py-3 sm:px-6">
          {footer}
        </footer>
      </div>
    </div>
  );
}

/** A titled group of related fields. */
export function FormSection({
  title, description, children, columns = 3,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  columns?: 2 | 3 | 4;
}) {
  if (useContext(FormVariantContext) === "spacious") {
    // Divided sections rather than cards; two columns, three on wide screens
    // for the longer groups.
    return (
      <section className="border-b border-[#EDF1F6] py-7 last:border-b-0">
        <h3 className="m-0 text-[15px] font-semibold text-ink">{title}</h3>
        {description && <p className="mb-0 mt-1 text-[13px] text-muted">{description}</p>}
        <div className={`mt-5 grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 ${columns >= 3 ? "lg:grid-cols-3" : ""}`}>{children}</div>
      </section>
    );
  }

  const grid = {
    2: "sm:grid-cols-2",
    3: "sm:grid-cols-2 lg:grid-cols-3",
    // Four across is what removes the scrolling on long forms; it only kicks
    // in on wide screens, so narrow windows still get a readable two columns.
    4: "sm:grid-cols-2 lg:grid-cols-4",
  }[columns];

  return (
    <section className="mb-3 last:mb-0">
      <div className="mb-2 flex items-center gap-3">
        <h3 className="m-0 shrink-0 text-[11px] font-bold uppercase tracking-[.5px] text-blue">{title}</h3>
        <span className="h-px flex-1 bg-line" />
      </div>
      <div className={`grid grid-cols-1 gap-x-4 gap-y-2.5 ${grid}`}>{children}</div>
    </section>
  );
}

/** One labelled field. `span` widens it across the grid for long inputs. */
export function Field({
  label, hint, error, required, span = 1, children,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  span?: 1 | 2 | 3 | 4;
  children: React.ReactNode;
}) {
  const spacious = useContext(FormVariantContext) === "spacious";
  const spanClass = spacious
    ? { 1: "", 2: "sm:col-span-2", 3: "sm:col-span-2 lg:col-span-3", 4: "sm:col-span-2 lg:col-span-3" }[span]
    : {
        1: "",
        2: "sm:col-span-2",
        3: "sm:col-span-2 lg:col-span-3",
        4: "sm:col-span-2 lg:col-span-4",
      }[span];

  if (spacious) {
    return (
      <label className={`block min-w-0 ${spanClass}`}>
        <span className="mb-2 flex items-center gap-1 text-[13px] font-semibold text-[#2b3a52]">
          {label}
          {required && <><span aria-hidden className="text-bad">*</span><span className="sr-only">(required)</span></>}
        </span>
        {children}
        {error ? (
          <span className="mt-1.5 flex items-start gap-1.5 text-[12.5px] font-medium text-[#B42335]">
            <span aria-hidden className="mt-px grid h-[15px] w-[15px] shrink-0 place-items-center rounded-full bg-bad text-[10px] font-bold text-white">!</span>
            {error}
          </span>
        ) : hint ? <span className="mt-1.5 block text-[12.5px] text-muted">{hint}</span> : null}
      </label>
    );
  }

  return (
    <label className={`block ${spanClass}`}>
      <span className="mb-[3px] block text-[10.5px] font-bold uppercase tracking-[.3px] text-[#526176]">
        {label}
        {required && <span className="ml-0.5 text-bad">*</span>}
      </span>
      {children}
      {/* Hints are folded into the placeholder where possible; showing them
          under every field added a row each and defeated the compact layout. */}
      {error && <span className="mt-[3px] block text-[11px] font-semibold text-bad">{error}</span>}
    </label>
  );
}

/** Shared control classes, so every dialog's inputs match without repetition. */
export const formInput =
  "w-full rounded-[8px] border border-[#DCE5F0] bg-white px-[10px] py-[6px] text-[12.5px] text-[#263449] " +
  "transition-colors focus:border-blue focus:outline-none focus:ring-[3px] focus:ring-[#176FB11f]";

export const formCheckboxRow =
  "flex items-center gap-2.5 rounded-[8px] border border-[#DCE5F0] bg-[#fbfcfe] px-[10px] py-[6px] text-[12.5px]";

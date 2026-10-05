"use client";

// Small pieces shared by the Vendor invoices pages.

export const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);
export const money2 = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n || 0);
export const hrs = (n: number) => (Math.round(n * 100) / 100).toLocaleString("en-US");

/** Formats a date-only "YYYY-MM-DD" without shifting it by the viewer's time zone. */
export const date = (v: string | null | undefined) =>
  v ? new Date(`${v.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) : "—";

/** Vendor names are free text, so they're URL-encoded into the path. */
export const vendorHref = (name: string) => `/vendor-invoices/vendors/${encodeURIComponent(name)}`;

export function Figure({ label, value, note, tone }: { label: string; value: string; note?: string; tone?: "bad" | "warn" | "good" }) {
  return (
    <div className="metric">
      <div className="min-w-0">
        <div className="metric-label">{label}</div>
        <div className={`metric-value ${tone === "bad" ? "text-bad" : tone === "warn" ? "text-warn" : tone === "good" ? "text-good" : ""}`}>{value}</div>
        {note && <div className="metric-note-neutral">{note}</div>}
      </div>
    </div>
  );
}

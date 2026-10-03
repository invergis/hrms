"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import type { MonthlyPerformance } from "@/hooks/use-dashboard";
import { performanceInsight } from "@/lib/dashboard-insights";
import { IconArrowRight } from "@/components/icons";

// Categorical slots 1–3 in fixed order (validated: CVD ΔE ≥ 9 on white).
// Profit's aqua is under 3:1 against white, so the tooltip and the table
// view carry its values rather than colour alone.
const SERIES = [
  { key: "revenue", label: "Revenue", color: "#2a78d6", fill: true },
  { key: "payroll", label: "Payroll", color: "#eb6834", fill: false },
  { key: "profit", label: "Profit", color: "#1baf7a", fill: false },
] as const;

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);

const compact = (n: number) => {
  const abs = Math.abs(n);
  const s = abs >= 1_000_000 ? `${(abs / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`
    : abs >= 1000 ? `${Math.round(abs / 1000)}K` : String(Math.round(abs));
  return n < 0 ? `-${s}` : s;
};

export function PerformanceChart({ series }: { series: MonthlyPerformance[] }) {
  const [asTable, setAsTable] = useState(false);
  const insight = performanceInsight(series);

  return (
    <section aria-labelledby="perf-title" className="min-w-0">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 id="perf-title" className="m-0 text-[16px] font-semibold tracking-[-.2px] text-ink">Monthly performance</h2>
        <div className="flex items-center gap-4 text-[12px]">
          <ul className="flex items-center gap-3.5 text-muted" aria-label="Legend">
            {SERIES.map((s) => (
              <li key={s.key} className="inline-flex items-center gap-1.5">
                <span className="h-[2px] w-3.5 rounded-full" style={{ background: s.color }} aria-hidden />
                {s.label}
              </li>
            ))}
          </ul>
          <button onClick={() => setAsTable((v) => !v)} className="btn-link text-[12px]">
            {asTable ? "Chart" : "Table"}
          </button>
          <Link href="/reports" className="btn-link inline-flex items-center gap-1 text-[12px]">
            Report <IconArrowRight size={13} />
          </Link>
        </div>
      </div>

      {series.length === 0 ? (
        <div className="flex h-[260px] items-center justify-center text-muted">No performance history yet</div>
      ) : asTable ? (
        <table className="w-full text-[13px] tabular-nums">
          <thead>
            <tr className="border-b border-line text-left text-[12px] text-muted">
              <th className="py-2 font-medium">Month</th>
              {SERIES.map((s) => <th key={s.key} className="py-2 text-right font-medium">{s.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {series.map((m) => (
              <tr key={m.month} className="border-b border-line">
                <td className="py-2">{m.month}</td>
                <td className="py-2 text-right">{money(m.revenue)}</td>
                <td className="py-2 text-right">{money(m.payroll)}</td>
                <td className={`py-2 text-right font-semibold ${m.profit < 0 ? "text-bad" : "text-good"}`}>{money(m.profit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="h-[260px]" role="img" aria-label={`Monthly revenue, payroll and profit. ${insight ?? ""}`}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={series} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={SERIES[0].color} stopOpacity={0.14} />
                  <stop offset="100%" stopColor={SERIES[0].color} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="#DCE5F0" />
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11.5, fill: "#718198" }} dy={6} padding={{ left: 16, right: 16 }} />
              <YAxis axisLine={false} tickLine={false} width={44} tick={{ fontSize: 11, fill: "#718198" }} tickFormatter={compact} />
              <Tooltip content={<ChartTooltip />} cursor={{ stroke: "#c4cddb", strokeWidth: 1 }} />
              {SERIES.map((s) => (
                <Area
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.label}
                  stroke={s.color}
                  strokeWidth={2}
                  fill={s.fill ? "url(#revFill)" : "transparent"}
                  dot={series.length <= 2 ? { r: 4, fill: s.color, stroke: "#fff", strokeWidth: 2 } : false}
                  activeDot={{ r: 5, fill: s.color, stroke: "#fff", strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {insight && (
        <p className="mt-4 border-l-2 border-blue pl-3 text-[13px] leading-relaxed text-muted">{insight}</p>
      )}
    </section>
  );
}

function ChartTooltip({ active, payload, label }: {
  active?: boolean; label?: string;
  payload?: { dataKey: string; value: number; color: string; name: string }[];
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-[8px] border border-line bg-white px-3 py-2 text-[12px] shadow-[0_4px_16px_rgba(16,36,61,.08)]">
      <div className="mb-1 font-semibold text-ink">{label}</div>
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center justify-between gap-5">
          <span className="inline-flex items-center gap-1.5 text-muted">
            <span className="h-[2px] w-3 rounded-full" style={{ background: p.color }} />{p.name}
          </span>
          <span className="font-semibold tabular-nums text-ink">{money(p.value)}</span>
        </div>
      ))}
    </div>
  );
}

"use client";

import { buildPayload, INTERVIEW_PAYLOAD } from "@/lib/build-payload";

import { useState } from "react";
import Link from "next/link";
import {
  useInterviews, useInterviewSummary, useInterviewCalendar,
  useCreateInterview, useUpdateInterview, useRecordInterviewResult, useDeleteInterview,
  type Interview,
} from "@/hooks/use-interviews";
import { InterviewDialog, InterviewResultDialog, INTERVIEW_TYPES, INTERVIEW_RESULTS } from "@/components/submission-dialogs";
import { useConsultants } from "@/hooks/use-consultants";
import { useClients } from "@/hooks/use-bench-partners";
import { PageHeader, Metric, Panel, TableFoot, Avatar, EmptyRow, ConfirmDialog, formatEnum } from "@/components/ui";
import { IconArrowLeft, IconDownload, IconPlus, IconSearch, IconRefresh, IconUsers, IconDollar, IconWallet, IconReceipt, IconTrendingUp, IconChart, IconCalendar, IconBriefcase, IconTarget, IconFileText, IconUser } from "@/components/icons";

const PAGE_SIZE = 15;
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const resultStyle: Record<string, string> = {
  PENDING: "status-neutral",
  SELECTED: "bg-good-bg text-good",
  NEXT_ROUND: "bg-blue-soft text-[#125B92]",
  HOLD: "bg-warn-bg text-warn",
  REJECTED: "bg-bad-bg text-bad",
};

export default function InterviewsPage() {
  const [view, setView] = useState<"list" | "calendar">("list");

  const { data: summary } = useInterviewSummary();

  return (
    <div>
      <PageHeader
        title="Interviews"
        subtitle="Schedule rounds, record feedback, and track outcomes."
        actions={<Link href="/bench-sales" className="btn-secondary"><IconArrowLeft /> Bench Sales</Link>}
      />

      <section className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
        <Metric label="Total interviews" tone="purple" icon={<IconTarget size={20} />} value={summary?.total ?? "…"} note="All time" />
        <Metric label="Today" tone="blue" icon={<IconChart size={20} />} value={summary?.today ?? "…"} note="Scheduled today" />
        <Metric label="This week" tone="blue" icon={<IconChart size={20} />} value={summary?.thisWeek ?? "…"} note="Next 7 days" />
        <Metric label="Awaiting result" tone="amber" icon={<IconCalendar size={20} />} value={summary?.pending ?? "…"} note="Feedback pending" />
        <Metric label="Selected" tone="green" icon={<IconTrendingUp size={20} />} value={summary?.selected ?? "…"} note="Cleared interview" good />
        <Metric label="Conversion" tone="blue" icon={<IconChart size={20} />}
          value={summary ? `${summary.conversionRate.toFixed(0)}%` : "…"}
          note={summary ? `${summary.selected} of ${summary.completed} completed` : ""}
          good
        />
      </section>

      <div className="mb-[19px] flex flex-wrap gap-[7px] rounded-[11px] border border-line bg-white p-3.5">
        {(["list", "calendar"] as const).map((v) => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={`rounded-full border px-[13px] py-2 text-[12.5px] font-semibold capitalize transition-colors ${
              view === v ? "border-blue bg-blue text-white" : "border-line bg-white text-[#526176] hover:bg-[#f3f6fb]"
            }`}
          >
            {v === "list" ? "▤ List view" : "▦ Calendar view"}
          </button>
        ))}
      </div>

      {view === "list" ? <ListView /> : <CalendarView />}
    </div>
  );
}

function ListView() {
  const [search, setSearch] = useState("");
  const [consultantId, setConsultantId] = useState("");
  const [clientId, setClientId] = useState("");
  const [result, setResult] = useState("");
  const [interviewType, setInterviewType] = useState("");
  const [upcoming, setUpcoming] = useState(false);
  const [page, setPage] = useState(1);

  const [dialogMode, setDialogMode] = useState<"add" | "edit" | null>(null);
  const [active, setActive] = useState<Interview | null>(null);
  const [resultTarget, setResultTarget] = useState<Interview | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Interview | null>(null);

  const { data, isLoading } = useInterviews({ search, consultantId, clientId, result, interviewType, upcoming, page, pageSize: PAGE_SIZE });
  const { data: consultants } = useConsultants({ pageSize: 300 });
  const { data: clients } = useClients({ pageSize: 200 });

  const createInterview = useCreateInterview();
  const updateInterview = useUpdateInterview(active?.id ?? "");
  const recordResult = useRecordInterviewResult();
  const deleteInterview = useDeleteInterview();

  const items = data?.items ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  function exportCsv() {
    const header = ["Interview ID", "Consultant", "Round", "Type", "Scheduled", "Time zone", "Client", "Vendor", "Interviewer", "Result"];
    const lines = items.map((i) => [
      i.interviewCode, `${i.consultant.firstName} ${i.consultant.lastName}`, i.round,
      i.interviewType, new Date(i.scheduledAt).toLocaleString(), i.timeZone,
      i.clientName ?? i.client?.name ?? "", i.vendorName ?? i.vendor?.name ?? "", i.interviewerName ?? "", i.result,
    ].map((f) => (typeof f === "string" && f.includes(",") ? `"${f}"` : f)).join(","));
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "interviews.csv"; link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-3">
      <section className="filters">
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search ID, consultant, or interviewer" className="input min-w-[230px] flex-1" />
        <label className="filter-label">CONSULTANT
          <select value={consultantId} onChange={(e) => { setConsultantId(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[150px]">
            <option value="">All consultants</option>
            {consultants?.items.map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}
          </select>
        </label>
        <label className="filter-label">CLIENT
          <select value={clientId} onChange={(e) => { setClientId(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[140px]">
            <option value="">All clients</option>
            {clients?.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="filter-label">TYPE
          <select value={interviewType} onChange={(e) => { setInterviewType(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[140px]">
            <option value="">All types</option>
            {INTERVIEW_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </label>
        <label className="filter-label">RESULT
          <select value={result} onChange={(e) => { setResult(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[130px]">
            <option value="">All results</option>
            {INTERVIEW_RESULTS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 text-[12px] font-semibold text-muted">
          <input type="checkbox" checked={upcoming} onChange={(e) => { setUpcoming(e.target.checked); setPage(1); }} />
          Upcoming only
        </label>
        <span className="flex-1" />
        <button onClick={exportCsv} className="btn-secondary"><IconDownload /> Export CSV</button>
        <button onClick={() => setDialogMode("add")} className="btn-primary"><IconPlus /> Schedule interview</button>
      </section>

      <Panel title="Interview records" subtitle={data ? `${data.total} total` : "Loading…"}>
        <div className="overflow-auto">
          <table className="data-table min-w-[1100px]">
            <thead>
              <tr>
                {["Interview ID", "Consultant", "Round", "Type", "Scheduled", "Client", "Vendor", "Interviewer", "Result", "Actions"].map((h) => <th key={h}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={10} message="Loading…" />
                : items.length === 0 ? <EmptyRow colSpan={10} message="No interviews match your filters." />
                : items.map((i) => {
                  const isPast = new Date(i.scheduledAt) < new Date();
                  const needsResult = isPast && i.result === "PENDING";
                  return (
                    <tr key={i.id}>
                      <td className="font-mono text-[12px]">{i.interviewCode}</td>
                      <td>
                        <Link href={`/bench-sales/consultants/${i.consultant.id}`} className="flex items-center gap-[9px] font-bold text-ink hover:text-blue">
                          <Avatar initials={i.consultant.initials} />
                          {i.consultant.firstName} {i.consultant.lastName}
                        </Link>
                      </td>
                      <td>R{i.round}</td>
                      <td className="text-[12px]">{INTERVIEW_TYPES.find((t) => t.value === i.interviewType)?.label ?? i.interviewType}</td>
                      <td className="text-[12px]">
                        {new Date(i.scheduledAt).toLocaleString()}
                        <span className="block text-[11px] text-muted">{formatEnum(i.timeZone)}</span>
                      </td>
                      <td className="text-[12px]">{i.clientName ?? i.client?.name ?? "—"}</td>
                      <td className="text-[12px]">{i.vendorName ?? i.vendor?.name ?? "—"}</td>
                      <td className="text-[12px]">{i.interviewerName ?? "—"}</td>
                      <td>
                        <span className={`status ${resultStyle[i.result]}`}>{formatEnum(i.result)}</span>
                        {needsResult && <span className="ml-1 text-[11px] font-bold text-warn">⚠</span>}
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-1.5">
                          <button onClick={() => setResultTarget(i)} className="icon-btn">Result</button>
                          <button onClick={() => { setActive(i); setDialogMode("edit"); }} className="icon-btn">Edit</button>
                          {i.meetingLink && <a href={i.meetingLink} target="_blank" rel="noreferrer" className="icon-btn">Join ↗</a>}
                          <button onClick={() => setDeleteTarget(i)} className="icon-btn-danger">Delete</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
        <TableFoot showing={items.length} total={data?.total ?? 0} page={page} totalPages={totalPages}
          label="interviews" onPrev={() => setPage((p) => p - 1)} onNext={() => setPage((p) => p + 1)} />
      </Panel>

      {dialogMode && (
        <InterviewDialog
          title={dialogMode === "edit" ? "Edit interview" : "Schedule interview"}
          initial={dialogMode === "edit" && active ? {
            ...active,
            consultantId: active.consultant.id,
            clientId: active.client?.id ?? "",
            clientName: active.clientName ?? active.client?.name ?? "",
            vendorId: active.vendor?.id ?? "",
            vendorName: active.vendorName ?? active.vendor?.name ?? "",
            requirementId: active.requirement?.id ?? "",
            submissionId: active.submission?.id ?? "",
            scheduledAt: active.scheduledAt ? new Date(active.scheduledAt).toISOString().slice(0, 16) : "",
            nextRoundDate: active.nextRoundDate?.slice(0, 10) ?? "",
          } : undefined}
          onCancel={() => { setDialogMode(null); setActive(null); }}
          onSave={(v) => {
            if (dialogMode === "edit" && active) updateInterview.mutate(buildPayload(v, INTERVIEW_PAYLOAD) as any, { onSuccess: () => { setDialogMode(null); setActive(null); } });
            else createInterview.mutate(buildPayload(v, INTERVIEW_PAYLOAD) as any, { onSuccess: () => setDialogMode(null) });
          }}
          isPending={createInterview.isPending || updateInterview.isPending}
          error={(createInterview.error as Error)?.message || (updateInterview.error as Error)?.message}
        />
      )}

      {resultTarget && (
        <InterviewResultDialog
          interviewCode={resultTarget.interviewCode}
          current={resultTarget.result}
          onCancel={() => setResultTarget(null)}
          onConfirm={(body) => recordResult.mutate({ id: resultTarget.id, ...body }, { onSuccess: () => setResultTarget(null) })}
          isPending={recordResult.isPending}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete interview"
          message={`Delete ${deleteTarget.interviewCode}?`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => deleteInterview.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) })}
          isPending={deleteInterview.isPending}
        />
      )}
    </div>
  );
}

function CalendarView() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const { data, isLoading } = useInterviewCalendar(year, month);

  // Leading blanks so the 1st lands on the correct weekday.
  const firstWeekday = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  const cells: (number | null)[] = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const keyFor = (day: number) => `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const isToday = (day: number) =>
    today.getFullYear() === year && today.getMonth() + 1 === month && today.getDate() === day;

  function shift(delta: number) {
    const d = new Date(year, month - 1 + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth() + 1);
    setSelectedDay(null);
  }

  const selectedInterviews = selectedDay ? data?.byDay[selectedDay] ?? [] : [];

  return (
    <div className="space-y-3">
      <Panel
        title={new Date(year, month - 1).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
        subtitle={data ? `${data.total} interview(s) this month` : "Loading…"}
        action={
          <div className="flex gap-1.5">
            <button onClick={() => shift(-1)} className="icon-btn">‹ Prev</button>
            <button onClick={() => { setYear(today.getFullYear()); setMonth(today.getMonth() + 1); setSelectedDay(null); }} className="icon-btn">Today</button>
            <button onClick={() => shift(1)} className="icon-btn">Next ›</button>
          </div>
        }
      >
        <div className="px-[18px] pb-[18px]">
          <div className="grid grid-cols-7 gap-1.5">
            {DAY_NAMES.map((d) => (
              <div key={d} className="py-1.5 text-center text-[11px] font-bold uppercase text-muted">{d}</div>
            ))}
            {cells.map((day, idx) => {
              if (day === null) return <div key={`blank-${idx}`} />;
              const key = keyFor(day);
              const dayInterviews = data?.byDay[key] ?? [];
              const selected = selectedDay === key;
              return (
                <button
                  key={key}
                  onClick={() => setSelectedDay(selected ? null : key)}
                  className={`min-h-[86px] rounded-[9px] border p-1.5 text-left transition-colors ${
                    selected ? "border-blue bg-blue-soft"
                    : isToday(day) ? "border-blue-bright bg-white"
                    : "border-line bg-white hover:border-blue-bright"
                  }`}
                >
                  <span className={`text-[12px] font-bold ${isToday(day) ? "text-blue" : ""}`}>{day}</span>
                  <div className="mt-1 grid gap-0.5">
                    {dayInterviews.slice(0, 2).map((i) => (
                      <span key={i.id} className="truncate rounded bg-[#f3e8ff] px-1 py-0.5 text-[10px] font-semibold text-[#7c3aed]">
                        {new Date(i.scheduledAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} {i.consultant.initials}
                      </span>
                    ))}
                    {dayInterviews.length > 2 && (
                      <span className="px-1 text-[10px] font-semibold text-muted">+{dayInterviews.length - 2} more</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
          {isLoading && <p className="mt-3 text-center text-muted">Loading…</p>}
        </div>
      </Panel>

      {selectedDay && (
        <Panel
          title={new Date(selectedDay + "T00:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
          subtitle={`${selectedInterviews.length} interview(s)`}
        >
          <div className="px-[18px] pb-[18px]">
            {selectedInterviews.length === 0 ? (
              <p className="text-[12px] text-muted">No interviews scheduled.</p>
            ) : selectedInterviews.map((i) => (
              <div key={i.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-[#edf0f4] py-2.5 last:border-0">
                <div className="flex items-center gap-[9px]">
                  <Avatar initials={i.consultant.initials} />
                  <div>
                    <Link href={`/bench-sales/consultants/${i.consultant.id}`} className="font-bold text-ink hover:text-blue">
                      {i.consultant.firstName} {i.consultant.lastName}
                    </Link>
                    <div className="text-[12px] text-muted">
                      Round {i.round} · {i.clientName ?? i.client?.name ?? i.vendorName ?? i.vendor?.name ?? "No client"}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-[12px]">
                  <span className="font-semibold">
                    {new Date(i.scheduledAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                    <span className="ml-1 font-normal text-muted">{i.timeZone.split("/")[1]?.replace(/_/g, " ")}</span>
                  </span>
                  <span className={`status ${resultStyle[i.result]}`}>{formatEnum(i.result)}</span>
                  {i.meetingLink && <a href={i.meetingLink} target="_blank" rel="noreferrer" className="icon-btn">Join ↗</a>}
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}

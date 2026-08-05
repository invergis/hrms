"use client";

import { useState } from "react";
import Link from "next/link";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { useEmployees } from "@/hooks/use-employees";
import { Metric, Panel, Avatar, DialogShell } from "@/components/ui";
import { IconChart, IconTrendingUp, IconFileText, IconDollar, IconCalendar } from "@/components/icons";
import {
  useTasks, useTaskSummary, useCreateTask, useCompleteTask, useDeleteTask,
  useCandidates, useRecruitmentAnalytics,
} from "@/hooks/use-recruitment";

const TASK_TYPES = [
  { value: "FOLLOW_UP", label: "Follow-up" },
  { value: "CALL", label: "Candidate call" },
  { value: "EMAIL", label: "Email" },
  { value: "INTERVIEW_REMINDER", label: "Interview reminder" },
  { value: "REMINDER", label: "Reminder" },
  { value: "OTHER", label: "Other" },
];
const PRIORITIES = ["LOW", "MEDIUM", "HIGH"];

const priorityStyle: Record<string, string> = {
  LOW: "status-neutral",
  MEDIUM: "status-pending",
  HIGH: "status-negative",
};

// ============================ TASKS ============================

export function TasksView() {
  const [due, setDue] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("OPEN");
  const [addOpen, setAddOpen] = useState(false);

  const { data, isLoading } = useTasks({ due, type, status });
  const { data: summary } = useTaskSummary();
  const createTask = useCreateTask();
  const completeTask = useCompleteTask();
  const deleteTask = useDeleteTask();

  const isOverdue = (t: any) => t.status === "OPEN" && t.dueDate && new Date(t.dueDate) < new Date();

  return (
    <div className="space-y-3">
      <section className="grid grid-cols-2 gap-3.5 md:grid-cols-4">
        <Metric label="Open tasks" tone="blue" icon={<IconFileText size={20} />}
          value={summary?.open ?? "…"} note="Not yet completed" />
        <Metric label="Overdue" tone="red" icon={<IconCalendar size={20} />}
          value={summary?.overdue ?? "…"} note="Past due date" />
        <Metric label="Due today" tone="amber" icon={<IconCalendar size={20} />}
          value={summary?.dueToday ?? "…"} note="Needs attention" />
        <Metric label="Completed" tone="green" icon={<IconTrendingUp size={20} />}
          value={summary?.completed ?? "…"} note="Done" good />
      </section>

      <section className="filters">
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input min-w-[150px]">
          <option value="">All statuses</option>
          <option value="OPEN">Open</option>
          <option value="DONE">Done</option>
        </select>
        <select value={due} onChange={(e) => setDue(e.target.value)} className="input min-w-[150px]">
          <option value="">Any due date</option>
          <option value="overdue">Overdue</option>
          <option value="today">Due today</option>
          <option value="week">Next 7 days</option>
        </select>
        <select value={type} onChange={(e) => setType(e.target.value)} className="input min-w-[150px]">
          <option value="">All types</option>
          {TASK_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        <button onClick={() => setAddOpen(true)} className="btn-primary ml-auto">＋ Add Task</button>
      </section>

      <div className="panel">
        {isLoading ? (
          <div className="p-8 text-center text-muted">Loading…</div>
        ) : !data?.items.length ? (
          <div className="p-8 text-center text-muted">No tasks match your filters.</div>
        ) : (
          <div className="divide-y divide-[#edf0f4]">
            {data.items.map((t) => (
              <div key={t.id} className="flex items-center gap-3 p-3">
                <input
                  type="checkbox"
                  checked={t.status === "DONE"}
                  disabled={t.status === "DONE"}
                  onChange={() => completeTask.mutate(t.id)}
                />
                <div className="flex-1">
                  <div className={`${t.status === "DONE" ? "text-muted line-through" : "font-bold"}`}>{t.title}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-muted">
                    <span className={priorityStyle[t.priority]}>{t.priority}</span>
                    <span>{TASK_TYPES.find((x) => x.value === t.type)?.label ?? t.type}</span>
                    {t.candidate && (
                      <Link href={`/recruitment/candidates/${t.candidate.id}`} className="text-primary hover:underline">
                        {t.candidate.name}
                      </Link>
                    )}
                    {t.assignee && <span>· {t.assignee.name}</span>}
                    {t.dueDate && (
                      <span className={isOverdue(t) ? "font-medium text-red-600" : ""}>
                        Due {new Date(t.dueDate).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  {t.notes && <p className="mt-1 text-[12px] text-muted">{t.notes}</p>}
                </div>
                <button onClick={() => deleteTask.mutate(t.id)} className="icon-btn-danger">Delete</button>
              </div>
            ))}
          </div>
        )}
      </div>

      {addOpen && <TaskDialog onCancel={() => setAddOpen(false)} onSave={(v) => createTask.mutate(v, { onSuccess: () => setAddOpen(false) })} isPending={createTask.isPending} />}
    </div>
  );
}

function TaskDialog({ onCancel, onSave, isPending }: { onCancel: () => void; onSave: (v: any) => void; isPending?: boolean }) {
  const [v, setV] = useState<any>({ title: "", type: "FOLLOW_UP", priority: "MEDIUM", dueDate: "", notes: "", candidateId: "", assigneeId: "" });
  const { data: candidates } = useCandidates({ pageSize: 200 });
  const { data: employees } = useEmployees({ pageSize: 200 });
  const inputClass = "mt-1 w-full rounded-[7px] border border-[#d5dce6] bg-white px-[9px] py-2 text-[#263449]";
  const labelClass = "text-[12px] font-semibold text-[#526176]";

  return (
    <DialogShell
      title="Add task"
      onCancel={onCancel}
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button onClick={() => onSave(v)} disabled={isPending || !v.title.trim()} className="btn-primary disabled:opacity-60">
            {isPending ? "Saving…" : "Add task"}
          </button>
        </>
      }
    >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className={`${labelClass} md:col-span-2`}>TASK
            <input className={inputClass} value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} placeholder="e.g. Follow up with candidate on offer" />
          </label>
          <label className={labelClass}>TYPE
            <select className={inputClass} value={v.type} onChange={(e) => setV({ ...v, type: e.target.value })}>
              {TASK_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </label>
          <label className={labelClass}>PRIORITY
            <select className={inputClass} value={v.priority} onChange={(e) => setV({ ...v, priority: e.target.value })}>
              {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>
          <label className={labelClass}>DUE DATE
            <input type="date" className={inputClass} value={v.dueDate} onChange={(e) => setV({ ...v, dueDate: e.target.value })} />
          </label>
          <label className={labelClass}>ASSIGNEE
            <select className={inputClass} value={v.assigneeId} onChange={(e) => setV({ ...v, assigneeId: e.target.value })}>
              <option value="">Unassigned</option>
              {employees?.items.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </label>
          <label className={`${labelClass} md:col-span-2`}>RELATED CANDIDATE
            <select className={inputClass} value={v.candidateId} onChange={(e) => setV({ ...v, candidateId: e.target.value })}>
              <option value="">None</option>
              {candidates?.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className={`${labelClass} md:col-span-2`}>NOTES
            <textarea rows={2} className={inputClass} value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} />
          </label>
        </div>
    </DialogShell>
  );
}

// ============================ ANALYTICS ============================

export function AnalyticsView() {
  const { data, isLoading } = useRecruitmentAnalytics();

  if (isLoading || !data) return <div className="py-8 text-center text-muted">Loading analytics…</div>;

  const pct = (n: number | null) => n === null ? "—" : `${n.toFixed(0)}%`;
  const days = (n: number | null) => n === null ? "—" : `${n.toFixed(0)} days`;

  return (
    <div className="space-y-4">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label="Median time to hire" tone="blue" icon={<IconChart size={20} />}
          value={days(data.timeToHire.medianDays)} note={`Based on ${data.timeToHire.sampleSize} hire(s)`} />
        <Metric label="Offer acceptance" tone="green" icon={<IconTrendingUp size={20} />}
          value={pct(data.offerAcceptance.acceptanceRate)}
          note={`${data.offerAcceptance.accepted} of ${data.offerAcceptance.offersMade} offers`} good />
        <Metric label="Requirements closed" tone="slate" icon={<IconFileText size={20} />}
          value={data.positions.closed} note="Filled or cancelled" />
        <Metric label="Cost per hire" tone="slate" icon={<IconDollar size={20} />}
          value="—" note="Recruitment spend not tracked" />
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="Candidates by stage">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.candidatesByStage}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="stage" tickLine={false} axisLine={false} fontSize={11} />
              <YAxis tickLine={false} axisLine={false} fontSize={11} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="count" name="Candidates" fill="#0E65A7" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Hiring funnel">
          {data.funnel.every((f) => f.count === 0) ? (
            <p className="py-8 text-center text-muted">No pipeline data yet.</p>
          ) : (
            <div className="space-y-2 py-2">
              {data.funnel.map((f) => {
                const max = Math.max(...data.funnel.map((x) => x.count), 1);
                return (
                  <div key={f.stage}>
                    <div className="flex justify-between text-xs">
                      <span>{f.stage}</span>
                      <span className="text-slate-500">
                        {f.count}{f.conversionFromPrevious !== null && ` · ${f.conversionFromPrevious.toFixed(0)}% from previous`}
                      </span>
                    </div>
                    <div className="mt-1 h-5 rounded bg-slate-100">
                      <div className="h-5 rounded bg-blue" style={{ width: `${(f.count / max) * 100}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card title="Monthly hiring trend">
          {data.monthlyTrend.length === 0 ? (
            <p className="py-8 text-center text-muted">No trend data yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={data.monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} />
                <YAxis tickLine={false} axisLine={false} fontSize={11} allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="applications" name="Applications" stroke="#0E65A7" strokeWidth={2} />
                <Line type="monotone" dataKey="hires" name="Hires" stroke="#26a774" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card title="Source performance">
          {data.sourcePerformance.length === 0 ? (
            <p className="py-8 text-center text-muted">No source data yet.</p>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th className="text-left">Source</th>
                  <th className="text-right">Total</th>
                  <th className="text-right">Hired</th>
                  <th className="text-right">Hire rate</th>
                </tr>
              </thead>
              <tbody>
                {data.sourcePerformance.map((s) => (
                  <tr key={s.source} >
                    <td >{s.source}</td>
                    <td className="text-right">{s.total}</td>
                    <td className="text-right">{s.hired}</td>
                    <td className="text-right">{s.hireRate.toFixed(0)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <Card title="Recruiter performance">
          {data.recruiterPerformance.length === 0 ? (
            <p className="py-6 text-center text-muted">
              No recruiters assigned yet — set "Recruiter assigned" on candidates to populate this.
            </p>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th className="text-left">Recruiter</th>
                  <th className="text-right">Assigned</th>
                  <th className="text-right">In pipeline</th>
                  <th className="text-right">Hired</th>
                  <th className="text-right">Hire rate</th>
                </tr>
              </thead>
              <tbody>
                {data.recruiterPerformance.map((r) => (
                  <tr key={r.recruiterId} >
                    <td >{r.name}</td>
                    <td className="text-right">{r.assigned}</td>
                    <td className="text-right">{r.inPipeline}</td>
                    <td className="text-right">{r.hired}</td>
                    <td className="text-right">{r.hireRate.toFixed(0)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <Card title="Offer outcomes">
          <div className="grid grid-cols-3 gap-3 py-4 text-center">
            <div>
              <div className="text-2xl font-bold">{data.offerAcceptance.offersMade}</div>
              <div className="text-[12px] text-muted">Offers made</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-good">{data.offerAcceptance.accepted}</div>
              <div className="text-[12px] text-muted">Accepted</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-bad">{data.offerAcceptance.declined}</div>
              <div className="text-[12px] text-muted">Declined</div>
            </div>
          </div>
          <div className="border-t border-line pt-3 text-center">
            Average time to hire: <b>{days(data.timeToHire.averageDays)}</b>
          </div>
        </Card>
      </div>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="panel p-[18px]">
      <h2 className="panel-title mb-3">{title}</h2>
      {children}
    </div>
  );
}

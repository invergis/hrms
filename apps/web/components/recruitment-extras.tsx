"use client";

import { useState } from "react";
import Link from "next/link";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { useEmployees } from "@/hooks/use-employees";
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
  LOW: "bg-slate-100 text-slate-600",
  MEDIUM: "bg-blue-100 text-blue-700",
  HIGH: "bg-red-100 text-red-700",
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
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: "Open tasks", value: summary?.open },
          { label: "Overdue", value: summary?.overdue },
          { label: "Due today", value: summary?.dueToday },
          { label: "Completed", value: summary?.completed },
        ].map((c) => (
          <div key={c.label} className="rounded-xl border border-border bg-white p-3">
            <div className="text-xs text-slate-500">{c.label}</div>
            <div className="mt-1 text-lg font-semibold">{c.value ?? "…"}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-md border border-border px-3 py-2 text-sm">
          <option value="">All statuses</option>
          <option value="OPEN">Open</option>
          <option value="DONE">Done</option>
        </select>
        <select value={due} onChange={(e) => setDue(e.target.value)} className="rounded-md border border-border px-3 py-2 text-sm">
          <option value="">Any due date</option>
          <option value="overdue">Overdue</option>
          <option value="today">Due today</option>
          <option value="week">Next 7 days</option>
        </select>
        <select value={type} onChange={(e) => setType(e.target.value)} className="rounded-md border border-border px-3 py-2 text-sm">
          <option value="">All types</option>
          {TASK_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        <button onClick={() => setAddOpen(true)} className="ml-auto rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">+ Add Task</button>
      </div>

      <div className="rounded-xl border border-border bg-white">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-slate-400">Loading…</div>
        ) : !data?.items.length ? (
          <div className="p-8 text-center text-sm text-slate-400">No tasks match your filters.</div>
        ) : (
          <div className="divide-y divide-border">
            {data.items.map((t) => (
              <div key={t.id} className="flex items-center gap-3 p-3">
                <input
                  type="checkbox"
                  checked={t.status === "DONE"}
                  disabled={t.status === "DONE"}
                  onChange={() => completeTask.mutate(t.id)}
                />
                <div className="flex-1">
                  <div className={`text-sm ${t.status === "DONE" ? "text-slate-400 line-through" : "font-medium"}`}>{t.title}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className={`rounded-full px-2 py-0.5 ${priorityStyle[t.priority]}`}>{t.priority}</span>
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
                  {t.notes && <p className="mt-1 text-xs text-slate-500">{t.notes}</p>}
                </div>
                <button onClick={() => deleteTask.mutate(t.id)} className="text-xs text-red-600 hover:underline">Delete</button>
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
  const inputClass = "mt-1 w-full rounded-md border border-border px-3 py-2 text-sm";
  const labelClass = "text-xs font-medium text-slate-500";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-lg">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold">Add task</h2>
          <button onClick={onCancel} className="text-slate-400 hover:text-slate-600">×</button>
        </div>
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
        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onCancel} className="rounded-md border border-border px-4 py-2 text-sm">Cancel</button>
          <button onClick={() => onSave(v)} disabled={isPending || !v.title.trim()} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60">
            {isPending ? "Saving…" : "Add task"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================ ANALYTICS ============================

export function AnalyticsView() {
  const { data, isLoading } = useRecruitmentAnalytics();

  if (isLoading || !data) return <div className="py-8 text-center text-sm text-slate-400">Loading analytics…</div>;

  const pct = (n: number | null) => n === null ? "—" : `${n.toFixed(0)}%`;
  const days = (n: number | null) => n === null ? "—" : `${n.toFixed(0)} days`;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Metric label="Open positions" value={data.positions.open} />
        <Metric label="Closed positions" value={data.positions.closed} />
        <Metric label="Median time to hire" value={days(data.timeToHire.medianDays)} sub={`${data.timeToHire.sampleSize} hires`} />
        <Metric label="Offer acceptance" value={pct(data.offerAcceptance.acceptanceRate)} sub={`${data.offerAcceptance.accepted}/${data.offerAcceptance.offersMade} offers`} />
        <Metric label="Cost per hire" value="—" sub="Not yet tracked" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="Candidates by stage">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.candidatesByStage}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="stage" tickLine={false} axisLine={false} fontSize={11} />
              <YAxis tickLine={false} axisLine={false} fontSize={11} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="count" name="Candidates" fill="#2563eb" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Hiring funnel">
          {data.funnel.every((f) => f.count === 0) ? (
            <p className="py-8 text-center text-sm text-slate-400">No pipeline data yet.</p>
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
                      <div className="h-5 rounded bg-primary" style={{ width: `${(f.count / max) * 100}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card title="Monthly hiring trend">
          {data.monthlyTrend.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">No trend data yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={data.monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} />
                <YAxis tickLine={false} axisLine={false} fontSize={11} allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="applications" name="Applications" stroke="#2563eb" strokeWidth={2} />
                <Line type="monotone" dataKey="hires" name="Hires" stroke="#16a34a" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card title="Source performance">
          {data.sourcePerformance.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">No source data yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-slate-500">
                  <th className="py-1 text-left">Source</th>
                  <th className="py-1 text-right">Total</th>
                  <th className="py-1 text-right">Hired</th>
                  <th className="py-1 text-right">Hire rate</th>
                </tr>
              </thead>
              <tbody>
                {data.sourcePerformance.map((s) => (
                  <tr key={s.source} className="border-b border-border last:border-0">
                    <td className="py-1.5">{s.source}</td>
                    <td className="py-1.5 text-right">{s.total}</td>
                    <td className="py-1.5 text-right">{s.hired}</td>
                    <td className="py-1.5 text-right">{s.hireRate.toFixed(0)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <Card title="Recruiter performance">
          {data.recruiterPerformance.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              No recruiters assigned yet — set "Recruiter assigned" on candidates to populate this.
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-slate-500">
                  <th className="py-1 text-left">Recruiter</th>
                  <th className="py-1 text-right">Assigned</th>
                  <th className="py-1 text-right">In pipeline</th>
                  <th className="py-1 text-right">Hired</th>
                  <th className="py-1 text-right">Hire rate</th>
                </tr>
              </thead>
              <tbody>
                {data.recruiterPerformance.map((r) => (
                  <tr key={r.recruiterId} className="border-b border-border last:border-0">
                    <td className="py-1.5">{r.name}</td>
                    <td className="py-1.5 text-right">{r.assigned}</td>
                    <td className="py-1.5 text-right">{r.inPipeline}</td>
                    <td className="py-1.5 text-right">{r.hired}</td>
                    <td className="py-1.5 text-right">{r.hireRate.toFixed(0)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <Card title="Offer outcomes">
          <div className="grid grid-cols-3 gap-3 py-4 text-center">
            <div>
              <div className="text-2xl font-semibold">{data.offerAcceptance.offersMade}</div>
              <div className="text-xs text-slate-500">Offers made</div>
            </div>
            <div>
              <div className="text-2xl font-semibold text-green-600">{data.offerAcceptance.accepted}</div>
              <div className="text-xs text-slate-500">Accepted</div>
            </div>
            <div>
              <div className="text-2xl font-semibold text-red-600">{data.offerAcceptance.declined}</div>
              <div className="text-xs text-slate-500">Declined</div>
            </div>
          </div>
          <div className="border-t border-border pt-3 text-center text-sm">
            Average time to hire: <b>{days(data.timeToHire.averageDays)}</b>
          </div>
        </Card>
      </div>
    </div>
  );
}

function Metric({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="rounded-xl border border-border bg-white p-3">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-1 text-lg font-semibold">{value}</div>
      {sub && <div className="mt-0.5 text-[11px] text-slate-400">{sub}</div>}
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-white p-4">
      <h2 className="mb-3 text-sm font-medium">{title}</h2>
      {children}
    </div>
  );
}

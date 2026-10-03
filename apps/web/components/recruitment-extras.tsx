"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, LabelList,
} from "recharts";
import { useEmployees } from "@/hooks/use-employees";
import { Metric, Avatar, DialogShell } from "@/components/ui";
import { IconTrendingUp, IconFileText, IconCalendar } from "@/components/icons";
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
                      <Link href={`/recruitment/candidates/${t.candidate.id}`} className="btn-link">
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
  const inputClass = "mt-1 w-full rounded-[7px] border border-[#DCE5F0] bg-white px-[9px] py-2 text-[#263449]";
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

// Fixed categorical order, matching the app's existing brand tokens — never
// cycled or generated, so a source's color stays stable across renders.
const SOURCE_COLORS = ["#176FB1", "#3d92d4", "#26a774", "#C67A0D", "#93a3b8"];

function AnalyticsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="panel h-[290px] animate-pulse p-[18px]">
            <div className="mb-4 h-4 w-40 rounded bg-[#eef2f7]" />
            <div className="h-[220px] rounded bg-[#F6F8FC]" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="panel h-[260px] animate-pulse p-[18px]">
            <div className="mb-4 h-4 w-32 rounded bg-[#eef2f7]" />
            <div className="h-[190px] rounded bg-[#F6F8FC]" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AnalyticsView({ days }: { days?: number }) {
  const { data, isLoading, isError, refetch, isRefetching } = useRecruitmentAnalytics(days);

  if (isLoading) return <AnalyticsSkeleton />;

  if (isError || !data) {
    return (
      <div className="panel flex flex-col items-center gap-3 p-10 text-center">
        <h2 className="panel-title">Unable to load recruitment dashboard</h2>
        <p className="text-muted">Please try again.</p>
        <button onClick={() => refetch()} disabled={isRefetching} className="btn-primary disabled:opacity-60">
          {isRefetching ? "Retrying…" : "Retry"}
        </button>
      </div>
    );
  }

  const totalSourced = data.sourcePerformance.reduce((s, r) => s + r.total, 0);
  const topSources = data.sourcePerformance.slice(0, 4);
  const otherTotal = data.sourcePerformance.slice(4).reduce((s, r) => s + r.total, 0);
  const donutData = otherTotal > 0 ? [...topSources, { source: "Others", total: otherTotal }] : topSources;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card title="Candidates by stage">
          {data.candidatesByStage.every((s) => s.count === 0) ? (
            <p className="py-16 text-center text-muted">No candidate data available.</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={data.candidatesByStage} margin={{ top: 20, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef1f6" />
                <XAxis dataKey="stage" tickLine={false} axisLine={false} fontSize={11} stroke="#718198" />
                <YAxis tickLine={false} axisLine={false} fontSize={11} allowDecimals={false} stroke="#718198" />
                <Tooltip cursor={{ fill: "#F6F8FC" }} contentStyle={{ borderRadius: 8, borderColor: "#DCE5F0", fontSize: 12.5 }} />
                <Bar dataKey="count" name="Candidates" fill="#176FB1" radius={[4, 4, 0, 0]} maxBarSize={48}>
                  <LabelList dataKey="count" position="top" fontSize={12} fontWeight={600} fill="#172033" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card title="Monthly hiring trend">
          {data.monthlyHiringTrend.every((m) => m.hires === 0) ? (
            <p className="py-16 text-center text-muted">No pipeline data yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={data.monthlyHiringTrend} margin={{ top: 20, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef1f6" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={11} stroke="#718198" />
                <YAxis tickLine={false} axisLine={false} fontSize={11} allowDecimals={false} stroke="#718198" />
                <Tooltip contentStyle={{ borderRadius: 8, borderColor: "#DCE5F0", fontSize: 12.5 }} />
                <Line type="monotone" dataKey="hires" name="Hires" stroke="#176FB1" strokeWidth={2.5} dot={{ r: 4, fill: "#176FB1" }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="Source performance">
          {donutData.length === 0 ? (
            <p className="py-14 text-center text-muted">No source data yet.</p>
          ) : (
            <div className="flex flex-wrap items-center gap-4">
              <div className="relative h-[160px] w-[160px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={donutData} dataKey="total" nameKey="source" innerRadius={52} outerRadius={76} strokeWidth={2} stroke="#fff">
                      {donutData.map((d, i) => <Cell key={d.source} fill={SOURCE_COLORS[i % SOURCE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip
                      formatter={(value: number, name: string) => [`${value} (${((value / totalSourced) * 100).toFixed(0)}%)`, name]}
                      contentStyle={{ borderRadius: 8, borderColor: "#DCE5F0", fontSize: 12.5 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[20px] font-bold leading-none">{totalSourced}</span>
                  <span className="mt-1 text-[10px] font-semibold uppercase tracking-[.3px] text-muted">Candidates</span>
                </div>
              </div>
              <ul className="min-w-[140px] flex-1 space-y-2">
                {donutData.map((d, i) => (
                  <li key={d.source} className="flex items-center justify-between gap-2 text-[12.5px]">
                    <span className="flex items-center gap-2 truncate">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: SOURCE_COLORS[i % SOURCE_COLORS.length] }} />
                      <span className="truncate">{d.source}</span>
                    </span>
                    <span className="shrink-0 font-semibold text-[#334966]">
                      {((d.total / totalSourced) * 100).toFixed(0)}% <span className="font-normal text-muted">({d.total})</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>

        <Card
          title="Recruiter performance"
          action={<Link href="/recruitment/candidates" className="btn-link text-[12.5px]">Manage recruiters</Link>}
        >
          {data.recruiterPerformance.length === 0 ? (
            <div className="py-8 text-center">
              <p className="font-semibold">No recruiters assigned yet</p>
              <p className="mt-1 text-[12.5px] text-muted">Assign recruiters to candidates to populate performance data.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table text-[12.5px]">
                <thead>
                  <tr>
                    <th className="text-left">Recruiter</th>
                    <th className="text-right">Candidates</th>
                    <th className="text-right">Interviews</th>
                    <th className="text-right">Placements</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recruiterPerformance.map((r) => (
                    <tr key={r.recruiterId}>
                      <td className="font-medium">{r.name}</td>
                      <td className="text-right">{r.candidates}</td>
                      <td className="text-right">{r.interviewed}</td>
                      <td className="text-right">{r.placements}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card title="Offer outcomes">
          <div className="grid grid-cols-3 gap-3 py-3 text-center">
            <div>
              <div className="text-[26px] font-bold leading-none text-blue">{data.offerOutcomes.offersMade}</div>
              <div className="mt-1.5 text-[12px] text-muted">Offers made</div>
            </div>
            <div>
              <div className="text-[26px] font-bold leading-none text-good">{data.offerOutcomes.accepted}</div>
              <div className="mt-1.5 text-[12px] text-muted">Accepted</div>
            </div>
            <div>
              <div className="text-[26px] font-bold leading-none text-bad">{data.offerOutcomes.declined}</div>
              <div className="mt-1.5 text-[12px] text-muted">Declined</div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

function Card({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="panel p-[18px]">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="panel-title">{title}</h2>
        {action}
      </div>
      {children}
    </div>
  );
}

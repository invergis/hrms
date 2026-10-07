"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCreateEmployee, useEmployeeSummary } from "@/hooks/use-employees";
import { IconArrowLeft, IconCheck } from "@/components/icons";
import {
  EMPTY_VALUES, FIELDS, FieldGrid, departmentOptions, employmentLabel, formatDate, payloadFromValues, validate,
  workModeLabel, type FieldKey, type FormValues,
} from "@/components/employee-ui";

// A guided four-step flow in place of one long form. Each step validates its
// own fields before moving on; the draft can be saved and resumed later in
// this browser. The SSN is never written to the draft.

const STEPS: { title: string; short: string; intro: string; groups: { title: string; hint: string; keys: FieldKey[] }[] }[] = [
  {
    title: "Personal information", short: "Personal",
    intro: "Who they are and how to reach them.",
    groups: [
      { title: "Name and contact", hint: "The work email receives payslips and notifications.", keys: ["name", "email", "phone"] },
      { title: "Personal details", hint: "Private to HR.", keys: ["gender", "dob", "address", "emergencyContact"] },
    ],
  },
  {
    title: "Role and employment", short: "Role",
    intro: "Their position, team and when they start.",
    groups: [
      { title: "Role", hint: "How they appear in the directory.", keys: ["employeeCode", "title", "department"] },
      { title: "Employment terms", hint: "Type, start date and where they work.", keys: ["employment", "startDate", "status", "workLocation", "workMode"] },
    ],
  },
  {
    title: "Compensation and compliance", short: "Pay & compliance",
    intro: "Rates used on timesheets, and work authorization.",
    groups: [
      { title: "Pay rates", hint: "Both are per hour and pre-fill new timesheets. You can add them later.", keys: ["hourlyRate", "vendorRate"] },
      { title: "Compliance", hint: "Sensitive. Stored encrypted and shown masked.", keys: ["visa", "ssn"] },
    ],
  },
  { title: "Review and create", short: "Review", intro: "Check the details, then create the employee.", groups: [] },
];

const DRAFT_KEY = "employee-create-draft";

interface Draft { values: Omit<FormValues, "ssn">; step: number; savedAt: string }

function readDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

export default function NewEmployeePage() {
  const router = useRouter();
  const create = useCreateEmployee();
  const { data: summary } = useEmployeeSummary();
  const departments = departmentOptions(summary?.departments);

  const [step, setStep] = useState(0);
  const [values, setValues] = useState<FormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [draft, setDraft] = useState<Draft | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Offer to resume a saved draft.
  useEffect(() => { setDraft(readDraft()); }, []);

  // Move focus to the step heading so keyboard and screen-reader users land
  // at the top of the new step.
  useEffect(() => { headingRef.current?.focus(); }, [step]);

  const stepKeys = (i: number) => STEPS[i].groups.flatMap((g) => g.keys);

  function change(key: FieldKey, value: string) {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
    setSavedAt(null);
  }

  /** Validates a step; returns true when it can be left. */
  function check(i: number) {
    const errs = validate(values, stepKeys(i));
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function goTo(target: number) {
    // Going back is always allowed; going forward checks every step on the way.
    if (target > step) {
      for (let i = step; i < target; i++) {
        if (!check(i)) { setStep(i); return; }
      }
    }
    setErrors({});
    setStep(target);
    window.scrollTo({ top: 0 });
  }

  function saveDraft() {
    const { ssn: _omit, ...rest } = values;
    const d: Draft = { values: rest, step, savedAt: new Date().toISOString() };
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
      setSavedAt(d.savedAt);
    } catch {
      setSavedAt(null);
    }
  }

  function resumeDraft() {
    if (!draft) return;
    setValues({ ...EMPTY_VALUES, ...draft.values, ssn: "" });
    setStep(Math.min(draft.step, STEPS.length - 1));
    setDraft(null);
  }

  function discardDraft() {
    try { localStorage.removeItem(DRAFT_KEY); } catch { /* storage unavailable */ }
    setDraft(null);
  }

  function submit() {
    // Re-check everything in case a step was skipped via the stepper.
    for (let i = 0; i < STEPS.length - 1; i++) {
      if (!check(i)) { setStep(i); return; }
    }
    create.mutate(payloadFromValues(values), {
      onSuccess: (created: any) => {
        try { localStorage.removeItem(DRAFT_KEY); } catch { /* storage unavailable */ }
        router.push(created?.id ? `/employees/${created.id}` : "/employees");
      },
    });
  }

  const last = step === STEPS.length - 1;
  const current = STEPS[step];

  return (
    <div className="mx-auto max-w-[860px]">
      <Link href="/employees" className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted no-underline hover:text-ink">
        <IconArrowLeft /> Employees
      </Link>
      <h1 className="page-title">Add employee</h1>
      <p className="subtitle mb-6">Four short steps. Only fields marked Required are needed to create the record.</p>

      {draft && (
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-[10px] border border-[#cfe0f3] bg-blue-soft px-4 py-3 text-[13px]">
          <span className="font-semibold text-link">
            You have a saved draft{draft.values.name ? ` for ${draft.values.name}` : ""} from {new Date(draft.savedAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}.
          </span>
          <span className="ml-auto flex gap-2">
            <button onClick={resumeDraft} className="btn-primary">Resume draft</button>
            <button onClick={discardDraft} className="btn-secondary">Start fresh</button>
          </span>
        </div>
      )}

      {/* Progress */}
      <nav aria-label="Progress" className="mb-6">
        <p className="mb-2 text-[12px] font-semibold text-muted sm:hidden">Step {step + 1} of {STEPS.length} · {current.short}</p>
        <div className="mb-3 h-1 overflow-hidden rounded-full bg-surface sm:hidden">
          <div className="h-full rounded-full bg-blue transition-all" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
        </div>
        <ol className="m-0 hidden list-none gap-2 p-0 sm:grid sm:grid-cols-4">
          {STEPS.map((s, i) => {
            const state = i < step ? "done" : i === step ? "current" : "todo";
            return (
              <li key={s.title}>
                <button
                  onClick={() => goTo(i)} aria-current={state === "current" ? "step" : undefined}
                  className="flex w-full cursor-pointer items-center gap-2.5 border-0 border-t-[3px] bg-transparent px-0 pb-0 pt-2.5 text-left"
                  style={{ borderTopColor: state === "todo" ? "#DCE5F0" : "#176FB1" }}
                >
                  <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11.5px] font-bold ${
                    state === "done" ? "bg-blue text-white" : state === "current" ? "border-2 border-blue text-blue" : "border border-line text-muted"}`}>
                    {state === "done" ? <IconCheck size={13} /> : i + 1}
                  </span>
                  <span className={`text-[12.5px] ${state === "current" ? "font-semibold text-ink" : "text-muted"}`}>{s.short}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <section className="panel px-5 py-6 sm:px-8 sm:py-7">
        <h2 ref={headingRef} tabIndex={-1} className="m-0 text-[18px] font-semibold tracking-[-.2px] outline-none">{current.title}</h2>
        <p className="mb-6 mt-1 text-[13px] text-muted">{current.intro}</p>

        {create.isError && (
          <div role="alert" className="mb-5 rounded-lg bg-bad-bg px-4 py-3 text-[13px] font-semibold text-bad">
            {(create.error as Error).message}
          </div>
        )}

        {last ? (
          <Review values={values} onEdit={(i) => goTo(i)} />
        ) : (
          <div className="grid gap-8">
            {current.groups.map((g) => (
              <fieldset key={g.title} className="m-0 min-w-0 border-0 p-0">
                <legend className="mb-1 p-0 text-[14px] font-semibold text-ink">{g.title}</legend>
                <p className="mb-4 mt-0 text-[12.5px] text-muted">{g.hint}</p>
                <FieldGrid keys={g.keys} values={values} errors={errors} onChange={change} departments={departments} />
              </fieldset>
            ))}
          </div>
        )}
      </section>

      {/* Primary actions stay in view while scrolling a long step */}
      <div className="sticky bottom-0 z-30 -mx-1 mt-4 border-t border-line bg-white/95 px-1 backdrop-blur-sm">
        <div className="flex flex-wrap items-center gap-2 py-3">
          {step > 0 && <button onClick={() => goTo(step - 1)} className="btn-secondary">Back</button>}
          <button onClick={saveDraft} className="btn-link text-[13px]">Save draft</button>
          {savedAt && <span className="text-[12px] text-good" role="status">Draft saved (SSN is never saved)</span>}
          <span className="ml-auto" />
          <Link href="/employees" className="btn-secondary">Cancel</Link>
          {last ? (
            <button onClick={submit} disabled={create.isPending} className="btn-primary">
              {create.isPending ? "Creating…" : "Create employee"}
            </button>
          ) : (
            <button onClick={() => goTo(step + 1)} className="btn-primary">Continue</button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Everything entered, grouped by step, each with a way back to edit it. */
function Review({ values, onEdit }: { values: FormValues; onEdit: (step: number) => void }) {
  const show = (k: FieldKey) => {
    const v = values[k];
    if (!v) return null;
    if (k === "employment") return employmentLabel(v);
    if (k === "workMode") return workModeLabel(v);
    if (k === "status") return v === "ACTIVE" ? "Active" : "Inactive";
    if (k === "startDate" || k === "dob") return formatDate(v);
    if (k === "hourlyRate" || k === "vendorRate") return `$${Number(v).toFixed(2)}/hr`;
    if (k === "ssn") return `•••-••-${v.replace(/\D/g, "").slice(-4)}`;
    return v;
  };
  return (
    <div className="grid gap-6">
      {STEPS.slice(0, -1).map((s, i) => (
        <section key={s.title} className="rounded-[10px] border border-line">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h3 className="m-0 text-[14px] font-semibold">{s.title}</h3>
            <button onClick={() => onEdit(i)} className="btn-link text-[12.5px]">Edit</button>
          </div>
          <dl className="m-0 grid grid-cols-1 gap-x-6 px-4 py-2 sm:grid-cols-2">
            {s.groups.flatMap((g) => g.keys).map((k) => (
              <div key={k} className="grid gap-0.5 py-2">
                <dt className="text-[12px] text-muted">{FIELDS[k].label}</dt>
                <dd className="m-0 text-[13.5px] font-medium text-ink">{show(k) ?? <span className="font-normal text-muted">Not provided</span>}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}

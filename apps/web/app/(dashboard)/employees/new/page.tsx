"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCreateEmployee, useEmployeeSummary } from "@/hooks/use-employees";
import { IconArrowLeft, IconArrowRight, IconCheck } from "@/components/icons";
import {
  EMPTY_VALUES, FIELDS, FieldGrid, departmentOptions, employmentLabel, formatDate, payloadFromValues, validate,
  workModeLabel, type FieldKey, type FormValues,
} from "@/components/employee-ui";

// A guided four-step flow in place of one long form. Each step validates its
// own fields before moving on; the draft can be saved and resumed later in
// this browser. The SSN is never written to the draft.

const STEPS: { title: string; short: string; intro: string; groups: { title: string; hint?: string; keys: FieldKey[] }[] }[] = [
  {
    title: "Personal information", short: "Personal",
    intro: "Who they are and how to reach them.",
    groups: [
      { title: "Name and contact", keys: ["name", "email", "phone", "employeeCode"] },
      { title: "Personal details", hint: "Private to HR.", keys: ["gender", "dob", "address", "emergencyContact"] },
    ],
  },
  {
    title: "Role and employment", short: "Role",
    intro: "Their position, team and when they start.",
    groups: [
      { title: "Position", keys: ["title", "department"] },
      { title: "Employment", keys: ["employment", "status", "startDate"] },
      { title: "Work location", keys: ["workLocation", "workMode"] },
    ],
  },
  {
    title: "Pay and compliance", short: "Pay & Compliance",
    intro: "Hourly rates used on timesheets, and work authorization.",
    groups: [
      { title: "Pay rates", hint: "Both are per hour and pre-fill new timesheets. You can add them later.", keys: ["hourlyRate", "vendorRate"] },
      { title: "Work authorization and tax ID", hint: "Sensitive. Stored encrypted and shown masked.", keys: ["visa", "ssn"] },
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

const stepKeys = (i: number) => STEPS[i].groups.flatMap((g) => g.keys);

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
  const errorList = (Object.entries(errors) as [FieldKey, string | undefined][]).filter(([, m]) => m);

  return (
    <div className="mx-auto w-full max-w-[1240px] lg:px-4 xl:px-6">
      {/* Header */}
      <Link
        href="/employees"
        className="inline-flex items-center gap-1.5 rounded-[6px] text-[13px] font-medium text-muted no-underline hover:text-ink"
      >
        <IconArrowLeft size={15} /> Employees
      </Link>
      <h1 className="m-0 mt-5 text-[26px] font-semibold leading-tight tracking-[-.5px] text-ink sm:text-[30px]">Add employee</h1>
      <p className="mb-0 mt-2 text-[14.5px] text-muted">Create a new employee record and complete the required information.</p>

      {draft && (
        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-[10px] border border-[#cfe0f3] bg-blue-soft px-4 py-3 text-[13.5px]">
          <span className="font-medium text-blue-dark">
            You have a saved draft{draft.values.name ? ` for ${draft.values.name}` : ""} from {new Date(draft.savedAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}.
          </span>
          <span className="ml-auto flex gap-2">
            <button onClick={discardDraft} className="btn-secondary">Start fresh</button>
            <button onClick={resumeDraft} className="btn-primary">Resume draft</button>
          </span>
        </div>
      )}

      <Stepper step={step} onGoTo={goTo} />

      {/* Form workspace */}
      <section className="rounded-[12px] border border-[#E2E8F0] bg-white" aria-labelledby="step-title">
        <header className="border-b border-[#E2E8F0] px-5 py-6 sm:px-8 lg:px-9 lg:py-7">
          <p className="m-0 text-[12px] font-semibold uppercase tracking-[.6px] text-blue">Step {step + 1} of {STEPS.length}</p>
          <h2 id="step-title" ref={headingRef} tabIndex={-1} className="m-0 mt-1.5 text-[20px] font-semibold tracking-[-.3px] text-ink outline-none">
            {current.title}
          </h2>
          <p className="mb-0 mt-1 text-[14px] text-muted">{current.intro}</p>
        </header>

        {(create.isError || errorList.length > 0) && (
          <div className="px-5 pt-6 sm:px-8 lg:px-9">
            <div role="alert" className="rounded-[10px] border border-[#F5C6CC] bg-bad-bg px-4 py-3 text-[13.5px] text-[#8E1D2B]">
              {create.isError ? (
                <span className="font-semibold">{(create.error as Error).message}</span>
              ) : (
                <>
                  <span className="font-semibold">Fix {errorList.length === 1 ? "this field" : `these ${errorList.length} fields`} to continue:</span>{" "}
                  {errorList.map(([k], i) => <Fragment key={k}>{i > 0 && ", "}{FIELDS[k].label}</Fragment>)}
                </>
              )}
            </div>
          </div>
        )}

        {last ? (
          <Review values={values} onEdit={(i) => goTo(i)} />
        ) : (
          <div className="divide-y divide-[#EDF1F6]">
            {current.groups.map((g) => (
              <fieldset key={g.title} className="m-0 min-w-0 border-0 px-5 py-7 sm:px-8 lg:px-9 lg:py-8">
                <legend className="float-left mb-5 w-full p-0">
                  <span className="block text-[15px] font-semibold text-ink">{g.title}</span>
                  {g.hint && <span className="mt-1 block text-[13px] font-normal text-muted">{g.hint}</span>}
                </legend>
                <div className="clear-both">
                  <FieldGrid keys={g.keys} values={values} errors={errors} onChange={change} departments={departments} size="lg" />
                </div>
              </fieldset>
            ))}
          </div>
        )}
      </section>

      {/* Actions stay in view while scrolling; the bar sits in the page flow,
          so it never covers the last fields. */}
      <div className="sticky bottom-0 z-30 mt-6 border-t border-[#E2E8F0] bg-white/95 backdrop-blur-sm">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3.5 sm:py-4">
          <button onClick={saveDraft} className="btn-link text-[13.5px] font-semibold">Save draft</button>
          {savedAt && <span className="text-[12.5px] font-medium text-good" role="status">Draft saved · SSN is never saved</span>}
          <span className="ml-auto flex flex-wrap items-center gap-2">
            <Link href="/employees" className="btn-secondary h-10 px-4">Cancel</Link>
            {step > 0 && (
              <button onClick={() => goTo(step - 1)} className="btn-secondary h-10 px-4"><IconArrowLeft size={15} /> Back</button>
            )}
            {last ? (
              <button onClick={submit} disabled={create.isPending} className="btn-primary h-10 px-5">
                {create.isPending ? "Creating…" : <><IconCheck size={15} /> Create employee</>}
              </button>
            ) : (
              <button onClick={() => goTo(step + 1)} className="btn-primary h-10 px-5">Continue <IconArrowRight size={15} /></button>
            )}
          </span>
        </div>
      </div>
    </div>
  );
}

/** Full-width progress: equal-width steps joined by a line. Phones get a
 *  compact "Step 2 of 4" bar instead. */
function Stepper({ step, onGoTo }: { step: number; onGoTo: (i: number) => void }) {
  return (
    <nav aria-label="Progress" className="my-8">
      <div className="sm:hidden">
        <p className="m-0 mb-2 text-[13px] font-semibold text-ink">
          Step {step + 1} of {STEPS.length} <span className="font-normal text-muted">· {STEPS[step].short}</span>
        </p>
        <div className="flex gap-1.5" aria-hidden>
          {STEPS.map((s, i) => <span key={s.short} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-blue" : "bg-[#E2E8F0]"}`} />)}
        </div>
      </div>

      <ol className="m-0 hidden list-none p-0 sm:flex">
        {STEPS.map((s, i) => {
          const state = i < step ? "done" : i === step ? "current" : "todo";
          return (
            <li key={s.short} className="relative flex flex-1 flex-col items-center">
              {/* Line from the previous step into this one */}
              {i > 0 && (
                <span
                  aria-hidden
                  className={`absolute right-1/2 top-[17px] h-[2px] w-full -translate-y-1/2 ${i <= step ? "bg-blue" : "bg-[#E2E8F0]"}`}
                />
              )}
              <button
                onClick={() => onGoTo(i)}
                aria-current={state === "current" ? "step" : undefined}
                aria-label={`Step ${i + 1}: ${s.short}${state === "done" ? " (completed)" : ""}`}
                className="group relative z-[1] flex cursor-pointer flex-col items-center gap-2.5 rounded-[8px] border-0 bg-transparent px-2 py-0"
              >
                <span
                  className={`grid h-[34px] w-[34px] place-items-center rounded-full text-[13px] font-semibold transition-colors ${
                    state === "done" ? "bg-blue text-white"
                    : state === "current" ? "bg-blue text-white ring-[5px] ring-[#176FB11f]"
                    : "border-2 border-[#E2E8F0] bg-white text-muted group-hover:border-[#c2cfdf]"
                  }`}
                >
                  {state === "done" ? <IconCheck size={15} /> : i + 1}
                </span>
                <span className={`whitespace-nowrap text-[13px] ${state === "current" ? "font-semibold text-ink" : state === "done" ? "font-medium text-[#2b3a52]" : "text-muted"}`}>
                  {s.short}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Everything entered, grouped by step, each with a way back to edit it.
 *  Sections still missing something required are flagged. */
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
  const issues = STEPS.slice(0, -1).map((_, i) => validate(values, stepKeys(i)));
  const flagged = issues.filter((e) => Object.keys(e).length).length;

  return (
    <div>
      {flagged > 0 && (
        <div className="px-5 pt-6 sm:px-8 lg:px-9">
          <p role="status" className="m-0 rounded-[10px] border border-[#F3D9B5] bg-[#FFFBF4] px-4 py-3 text-[13.5px] text-[#7A4A00]">
            <span className="font-semibold">{flagged} section{flagged === 1 ? " needs" : "s need"} attention</span> before the employee can be created.
          </p>
        </div>
      )}
      <div className="divide-y divide-[#EDF1F6]">
        {STEPS.slice(0, -1).map((s, i) => {
          const errs = issues[i];
          const bad = Object.keys(errs).length > 0;
          return (
            <section key={s.title} aria-labelledby={`review-${i}`} className="px-5 py-7 sm:px-8 lg:px-9">
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <h3 id={`review-${i}`} className="m-0 text-[15px] font-semibold text-ink">{s.title}</h3>
                {bad ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-bad-bg px-2.5 py-0.5 text-[12px] font-semibold text-[#A82633]">
                    <span aria-hidden className="grid h-[13px] w-[13px] place-items-center rounded-full bg-bad text-[9px] font-bold text-white">!</span>
                    Needs attention
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-good-bg px-2.5 py-0.5 text-[12px] font-semibold text-[#146B52]">
                    <IconCheck size={12} /> Complete
                  </span>
                )}
                <button onClick={() => onEdit(i)} className="btn-secondary ml-auto h-8 px-3 text-[12.5px]" aria-label={`Edit ${s.title.toLowerCase()}`}>
                  Edit
                </button>
              </div>
              <dl className="m-0 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
                {s.groups.flatMap((g) => g.keys).map((k) => (
                  <div key={k} className={`grid gap-1 ${FIELDS[k].wide ? "sm:col-span-2 lg:col-span-1" : ""}`}>
                    <dt className="text-[12.5px] text-muted">
                      {FIELDS[k].label}{FIELDS[k].required && <span aria-hidden className="text-bad"> *</span>}
                    </dt>
                    <dd className="m-0 break-words text-[14px] font-medium text-ink">
                      {errs[k] ? (
                        <span className="font-medium text-[#A82633]">{errs[k]}</span>
                      ) : show(k) ?? <span className="font-normal text-[#9aa7b8]">Not provided</span>}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          );
        })}
      </div>
    </div>
  );
}

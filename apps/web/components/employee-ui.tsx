"use client";

// Shared pieces for the Employees screens: the field catalogue (used by the
// create wizard and by section editing on the profile), labels, formatting,
// and conversion between the API record and form values.

import { useId } from "react";
import { employeeSchema, type EmployeeInput } from "@invergis/shared";
import type { EmployeeDetail, EmploymentType, WorkMode } from "@/hooks/use-employees";

// ------------------------------------------------------------- labels

export const EMPLOYMENT_OPTIONS: { value: EmploymentType; label: string }[] = [
  { value: "FULL_TIME", label: "Full-time" },
  { value: "PART_TIME", label: "Part-time" },
  { value: "CONTRACT", label: "Contract" },
  { value: "INTERN", label: "Intern" },
];
export const WORK_MODE_OPTIONS: { value: WorkMode; label: string }[] = [
  { value: "ONSITE", label: "On-site" },
  { value: "HYBRID", label: "Hybrid" },
  { value: "REMOTE", label: "Remote" },
  { value: "ANY", label: "Flexible" },
];
export const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
];
/** Suggested when the company has no departments yet; any name can be typed. */
export const DEFAULT_DEPARTMENTS = ["Engineering", "Finance", "Operations", "Sales"];

const labelOf = (options: { value: string; label: string }[], v?: string | null) =>
  options.find((o) => o.value === v)?.label ?? (v || "");
export const employmentLabel = (v?: string | null) => labelOf(EMPLOYMENT_OPTIONS, v);
export const workModeLabel = (v?: string | null) => labelOf(WORK_MODE_OPTIONS, v);

export const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);
export const rate = (v?: number | string | null) =>
  v === null || v === undefined || v === "" ? "" : `${new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(v))}/hr`;
/** Date-only values ("2026-01-05" or ISO) shown without time-zone drift. */
export const formatDate = (v?: string | null) =>
  v ? new Date(`${v.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) : "";

/** "2 yrs 3 mos" since a start date. */
export function tenure(start?: string | null) {
  if (!start) return "";
  const s = new Date(`${start.slice(0, 10)}T00:00:00Z`);
  const now = new Date();
  let months = (now.getUTCFullYear() - s.getUTCFullYear()) * 12 + (now.getUTCMonth() - s.getUTCMonth());
  if (now.getUTCDate() < s.getUTCDate()) months--;
  if (months < 0) return "Starts soon";
  if (months === 0) return "Less than a month";
  const y = Math.floor(months / 12), m = months % 12;
  return [y && `${y} yr${y === 1 ? "" : "s"}`, m && `${m} mo${m === 1 ? "" : "s"}`].filter(Boolean).join(" ");
}

export const locationText = (e: { workLocation?: string | null; workMode?: string | null }) =>
  [e.workLocation, e.workMode && e.workMode !== "ONSITE" ? workModeLabel(e.workMode) : null].filter(Boolean).join(" · ");

// ------------------------------------------------------------- fields

export type FieldKey =
  | "name" | "email" | "phone" | "gender" | "dob" | "address" | "emergencyContact"
  | "employeeCode" | "title" | "department" | "employment" | "startDate" | "status" | "workLocation" | "workMode"
  | "hourlyRate" | "vendorRate" | "visa" | "ssn";

export type FormValues = Record<FieldKey, string>;

export interface FieldSpec {
  key: FieldKey;
  label: string;
  type: "text" | "email" | "tel" | "date" | "number" | "select" | "department";
  required?: boolean;
  hint?: string;
  placeholder?: string;
  options?: { value: string; label: string }[];
  wide?: boolean;
  autoComplete?: string;
}

export const FIELDS: Record<FieldKey, FieldSpec> = {
  name: { key: "name", label: "Full name", type: "text", required: true, autoComplete: "name", placeholder: "e.g. Jordan Lee" },
  email: { key: "email", label: "Work email", type: "email", autoComplete: "email", placeholder: "name@company.com" },
  phone: { key: "phone", label: "Phone", type: "tel", autoComplete: "tel", placeholder: "(555) 123-4567" },
  gender: { key: "gender", label: "Gender", type: "text", placeholder: "e.g. Female, Male, Non-binary" },
  dob: { key: "dob", label: "Date of birth", type: "date" },
  address: { key: "address", label: "Home address", type: "text", wide: true, autoComplete: "street-address", placeholder: "Street, city, state, ZIP" },
  emergencyContact: { key: "emergencyContact", label: "Emergency contact", type: "text", wide: true, placeholder: "Name, relationship, phone" },
  employeeCode: { key: "employeeCode", label: "Employee ID", type: "text", required: true, hint: "Your internal ID, unique in the company.", placeholder: "e.g. EMP-1024" },
  title: { key: "title", label: "Job title", type: "text", placeholder: "e.g. Senior Data Engineer" },
  department: { key: "department", label: "Department", type: "department", required: true, hint: "Pick one or type a new department." },
  employment: { key: "employment", label: "Employment type", type: "select", required: true, options: EMPLOYMENT_OPTIONS },
  startDate: { key: "startDate", label: "Date of joining", type: "date", required: true, hint: "Timesheets can't be entered for months before this date." },
  status: { key: "status", label: "Status", type: "select", required: true, options: STATUS_OPTIONS },
  workLocation: { key: "workLocation", label: "Work location", type: "text", placeholder: "e.g. Austin, TX" },
  workMode: { key: "workMode", label: "Work arrangement", type: "select", options: WORK_MODE_OPTIONS },
  hourlyRate: { key: "hourlyRate", label: "Hourly pay rate", type: "number", hint: "What we pay the employee per hour. Pre-fills timesheets.", placeholder: "0.00" },
  vendorRate: { key: "vendorRate", label: "Vendor pay rate", type: "number", hint: "What the vendor pays us per hour. Pre-fills the bill rate.", placeholder: "0.00" },
  visa: { key: "visa", label: "Work authorization", type: "text", hint: "Use “Not required” for citizens.", placeholder: "e.g. H-1B, Green card, OPT" },
  ssn: { key: "ssn", label: "Social Security number", type: "text", hint: "Stored encrypted and only ever shown masked.", placeholder: "123-45-6789", autoComplete: "off" },
};

export const EMPTY_VALUES: FormValues = {
  name: "", email: "", phone: "", gender: "", dob: "", address: "", emergencyContact: "",
  employeeCode: "", title: "", department: "", employment: "FULL_TIME", startDate: "", status: "ACTIVE",
  workLocation: "", workMode: "ONSITE", hourlyRate: "", vendorRate: "", visa: "", ssn: "",
};

/** The record as form values. SSN stays blank: the API only sends it masked. */
export function valuesFromEmployee(e: EmployeeDetail): FormValues {
  const s = (v?: string | null) => v ?? "";
  const n = (v?: number | string | null) => (v === null || v === undefined || v === "" ? "" : String(Number(v)));
  return {
    name: e.name, email: s(e.email), phone: s(e.phone), gender: s(e.gender), dob: s(e.dob).slice(0, 10),
    address: s(e.address), emergencyContact: s(e.emergencyContact),
    employeeCode: e.employeeCode, title: s(e.title), department: e.department, employment: e.employment,
    startDate: s(e.startDate).slice(0, 10), status: e.status, workLocation: s(e.workLocation), workMode: e.workMode ?? "ONSITE",
    hourlyRate: n(e.hourlyRate), vendorRate: n(e.vendorRate), visa: s(e.visa), ssn: "",
  };
}

/** Form values as the API payload. Blank rates are sent as null so clearing
 *  one actually clears it; a blank SSN is left out, meaning "keep". */
export function payloadFromValues(v: FormValues): EmployeeInput {
  const num = (x: string) => (x.trim() === "" ? null : Number(x));
  const { ssn, hourlyRate, vendorRate, ...rest } = v;
  const trimmed = Object.fromEntries(Object.entries(rest).map(([k, x]) => [k, x.trim()]));
  return {
    ...trimmed,
    hourlyRate: num(hourlyRate),
    vendorRate: num(vendorRate),
    ...(ssn.trim() ? { ssn: ssn.trim() } : {}),
  } as unknown as EmployeeInput;
}

/** Validation messages, keyed by field, for the given fields only. */
export function validate(v: FormValues, keys: FieldKey[]): Partial<Record<FieldKey, string>> {
  const p = payloadFromValues(v) as Record<string, unknown>;
  // The schema expects numbers or nothing; null means "cleared".
  for (const k of ["hourlyRate", "vendorRate"]) if (p[k] === null) delete p[k];
  const result = employeeSchema.safeParse(p);
  const errors: Partial<Record<FieldKey, string>> = {};
  if (!result.success) {
    for (const issue of result.error.issues) {
      const key = issue.path[0] as FieldKey;
      if (keys.includes(key) && !errors[key]) errors[key] = issue.message;
    }
  }
  for (const k of keys) {
    if (FIELDS[k].type === "number" && v[k].trim() !== "" && !Number.isFinite(Number(v[k]))) errors[k] = "Enter a number.";
  }
  return errors;
}

// ------------------------------------------------------------- inputs

const inputBase =
  "w-full rounded-[8px] border border-[#D5DFEB] bg-white px-3 text-ink transition-colors " +
  "placeholder:text-[#9aa7b8] hover:border-[#c2cfdf] focus:border-blue focus:outline-none focus:ring-[3px] focus:ring-[#176FB11f] " +
  "aria-[invalid=true]:border-bad aria-[invalid=true]:focus:ring-[#D13F4E1f]";
/** Compact inputs, for editing a section in place on the profile. */
export const fieldInput = `h-10 text-[13.5px] ${inputBase}`;
/** Roomier inputs, for full-page forms such as Add employee. */
export const fieldInputLg = `h-[46px] text-[14px] ${inputBase}`;

/** A labelled field: required marker, helper text and an error message that
 *  doesn't rely on colour alone. */
export function FormField({ label, required, hint, error, changed, wide, children }: {
  label: string; required?: boolean; hint?: string; error?: string; changed?: boolean; wide?: boolean;
  children: (props: { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean; "aria-required"?: boolean }) => React.ReactNode;
}) {
  const id = useId();
  const hintId = `${id}-hint`;
  const describedBy = error || hint ? hintId : undefined;
  return (
    <div className={`grid content-start ${wide ? "sm:col-span-2" : ""}`}>
      <label htmlFor={id} className="mb-2 flex items-center gap-1 text-[13px] font-semibold text-[#2b3a52]">
        {label}
        {required && <><span aria-hidden className="text-bad">*</span><span className="sr-only">(required)</span></>}
        {changed && <span className="ml-auto rounded-full bg-warn-bg px-2 py-px text-[10.5px] font-semibold text-warn">Changed</span>}
      </label>
      <div className={changed ? "rounded-[9px] ring-2 ring-warn-bg" : ""}>
        {children({ id, "aria-describedby": describedBy, "aria-invalid": !!error || undefined, "aria-required": required || undefined })}
      </div>
      {error ? (
        <p id={hintId} className="m-0 mt-1.5 flex items-start gap-1.5 text-[12.5px] font-medium text-[#B42335]">
          <span aria-hidden className="mt-px grid h-[15px] w-[15px] shrink-0 place-items-center rounded-full bg-bad text-[10px] font-bold text-white">!</span>
          {error}
        </p>
      ) : hint ? <p id={hintId} className="m-0 mt-1.5 text-[12.5px] text-muted">{hint}</p> : null}
    </div>
  );
}

/** Renders a set of fields in a two-column grid that stacks on phones. */
export function FieldGrid({ keys, values, errors, onChange, departments, original, labels, size = "md" }: {
  keys: FieldKey[];
  values: FormValues;
  errors: Partial<Record<FieldKey, string>>;
  onChange: (key: FieldKey, value: string) => void;
  departments: string[];
  /** When editing: highlights fields that differ from these values. */
  original?: FormValues;
  /** Per-screen label/hint overrides, e.g. "Replace SSN" when editing. */
  labels?: Partial<Record<FieldKey, { label?: string; hint?: string }>>;
  /** "lg" for full-page forms: taller inputs and more space between them. */
  size?: "md" | "lg";
}) {
  const listId = useId();
  const input = size === "lg" ? fieldInputLg : fieldInput;
  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 ${size === "lg" ? "gap-x-6 gap-y-6" : "gap-x-5 gap-y-4"}`}>
      {keys.map((k) => {
        const f = FIELDS[k];
        const changed = !!original && original[k] !== values[k] && !(k === "ssn" && !values[k]);
        return (
          <FormField
            key={k} label={labels?.[k]?.label ?? f.label} required={f.required} hint={labels?.[k]?.hint ?? f.hint}
            error={errors[k]} changed={changed} wide={f.wide}
          >
            {(a) => f.type === "select" ? (
              <select {...a} className={input} value={values[k]} onChange={(e) => onChange(k, e.target.value)}>
                {f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            ) : (
              <>
                <input
                  {...a}
                  className={input}
                  type={f.type === "department" ? "text" : f.type}
                  inputMode={f.type === "number" ? "decimal" : undefined}
                  step={f.type === "number" ? "0.01" : undefined}
                  min={f.type === "number" ? 0 : undefined}
                  list={f.type === "department" ? listId : undefined}
                  autoComplete={f.autoComplete}
                  placeholder={f.placeholder}
                  value={values[k]}
                  onChange={(e) => onChange(k, e.target.value)}
                />
                {f.type === "department" && (
                  <datalist id={listId}>{departments.map((d) => <option key={d} value={d} />)}</datalist>
                )}
              </>
            )}
          </FormField>
        );
      })}
    </div>
  );
}

/** Department suggestions: the company's own, else a starter list. */
export function departmentOptions(fromSummary?: { name: string }[]) {
  const names = (fromSummary ?? []).map((d) => d.name);
  return names.length ? names : DEFAULT_DEPARTMENTS;
}

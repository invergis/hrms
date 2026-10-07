"use client";

import { useEffect, useState } from "react";
import { useUpdateEmployee, type EmployeeDetail } from "@/hooks/use-employees";
import { FIELDS, FieldGrid, payloadFromValues, validate, valuesFromEmployee, type FieldKey, type FormValues } from "@/components/employee-ui";

// One section of the profile (e.g. "Contact information") that switches
// between a read view and an inline editor. Saving sends the whole record
// with only this section's fields changed; the API records what changed in
// the employee's activity history.

export function EditableSection({
  employee, title, description, keys, departments, editing, onEdit, onDone, onDirtyChange, canEdit = true,
  display, labels,
}: {
  employee: EmployeeDetail;
  title: string;
  description?: string;
  keys: FieldKey[];
  departments: string[];
  editing: boolean;
  onEdit: () => void;
  onDone: () => void;
  onDirtyChange: (dirty: boolean) => void;
  canEdit?: boolean;
  /** How each value reads when not editing. */
  display: (key: FieldKey, e: EmployeeDetail) => React.ReactNode;
  labels?: Partial<Record<FieldKey, { label?: string; hint?: string }>>;
}) {
  const update = useUpdateEmployee(employee.id);
  const original = valuesFromEmployee(employee);
  const [values, setValues] = useState<FormValues>(original);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [saved, setSaved] = useState(false);

  const dirtyKeys = keys.filter((k) => values[k] !== original[k] && !(k === "ssn" && !values.ssn));
  const dirty = editing && dirtyKeys.length > 0;

  // Start each edit from the latest saved record.
  useEffect(() => {
    if (editing) { setValues(valuesFromEmployee(employee)); setErrors({}); update.reset(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing]);

  useEffect(() => { onDirtyChange(dirty); }, [dirty, onDirtyChange]);

  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 4000);
    return () => clearTimeout(t);
  }, [saved]);

  function change(key: FieldKey, value: string) {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
  }

  function save() {
    // Only this section's fields come from the editor; the rest are as saved.
    const next = { ...valuesFromEmployee(employee), ...Object.fromEntries(keys.map((k) => [k, values[k]])) } as FormValues;
    const errs = validate(next, keys);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    update.mutate(payloadFromValues(next), {
      onSuccess: () => { setSaved(true); onDone(); },
    });
  }

  return (
    <section className={`panel ${dirty ? "border-[#f0d29a]" : ""}`} aria-label={title}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div className="min-w-0">
          <h2 className="m-0 flex items-center gap-2 text-[15px] font-semibold">
            {title}
            {dirty && <span className="rounded-full bg-warn-bg px-2 py-px text-[11px] font-semibold text-warn">Unsaved changes</span>}
            {saved && !editing && <span role="status" className="rounded-full bg-good-bg px-2 py-px text-[11px] font-semibold text-good">Saved</span>}
          </h2>
          {description && <p className="m-0 mt-0.5 text-[12.5px] text-muted">{description}</p>}
        </div>
        {!editing && canEdit && <button onClick={onEdit} className="btn-secondary">Edit section</button>}
      </div>

      {editing ? (
        <div className="px-5 py-5">
          {update.isError && (
            <div role="alert" className="mb-4 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{(update.error as Error).message}</div>
          )}
          <FieldGrid
            keys={keys} values={values} errors={errors} onChange={change} departments={departments}
            original={original} labels={labels}
          />
          <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
            {dirty && <span className="mr-auto text-[12px] text-muted">{dirtyKeys.length} field{dirtyKeys.length === 1 ? "" : "s"} changed</span>}
            <button onClick={onDone} className="btn-secondary">Cancel</button>
            <button onClick={save} disabled={!dirty || update.isPending} className="btn-primary">
              {update.isPending ? "Saving…" : "Save changes"}
            </button>
          </div>
        </div>
      ) : (
        <dl className="m-0 grid grid-cols-1 gap-x-8 px-5 py-2 sm:grid-cols-2">
          {keys.map((k) => (
            <div key={k} className={`grid gap-0.5 border-b border-line/60 py-3 last:border-0 ${FIELDS[k].wide ? "sm:col-span-2" : ""}`}>
              <dt className="text-[12px] text-muted">{labels?.[k]?.label && k !== "ssn" ? labels[k]!.label : FIELDS[k].label}</dt>
              <dd className="m-0 text-[13.5px] font-medium text-ink">{display(k, employee) || <span className="font-normal text-muted">Not provided</span>}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

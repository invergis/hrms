"use client";

import { useCan } from "@/hooks/use-permissions";
import { formInput } from "@/components/ui";
import { IconLock } from "@/components/icons";
import {
  MIN_OVERRIDE_REASON, monthOptions, OVERRIDE_ROLE, overrideReady, UNAVAILABLE_LABEL, type JoiningOverrideValue,
} from "@/lib/joining-date";

/** The locked state: not a control, so there's nothing to click or tab to. */
export function UnavailableBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#eef1f6] px-2 py-[3px] text-[11px] font-semibold text-[#718198]">
      <IconLock size={12} /> {UNAVAILABLE_LABEL}
    </span>
  );
}

/** Month picker where months before joining are disabled options, so they
 *  can't be chosen by mouse, touch, keyboard or typing, on any browser. */
export function MonthSelect({ joinDate, value, onChange, unlocked, disabled, label }: {
  joinDate?: string | null;
  value: string;
  onChange: (month: string) => void;
  /** An Administrator chose to override. */
  unlocked?: boolean;
  disabled?: boolean;
  label: string;
}) {
  return (
    <select aria-label={label} className={formInput} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
      {monthOptions(joinDate, value).map((o) => (
        <option key={o.month} value={o.month} disabled={o.unavailable && !unlocked}>
          {o.unavailable ? `🔒 ${o.label} · ${UNAVAILABLE_LABEL}` : o.label}
        </option>
      ))}
    </select>
  );
}

/** The Administrator's way past the disabled dates. Hidden from everyone else. */
export function JoiningUnlock({ value, onChange }: { value: JoiningOverrideValue; onChange: (v: JoiningOverrideValue) => void }) {
  const { user } = useCan();
  if (user?.role !== OVERRIDE_ROLE) return null;
  return (
    <label className="mt-1 flex items-center gap-1.5 text-[11.5px] font-medium text-muted">
      <input
        type="checkbox"
        checked={value.overrideJoiningDate}
        onChange={(e) => onChange({ ...value, overrideJoiningDate: e.target.checked })}
      />
      Allow dates before joining (Administrator)
    </label>
  );
}

/** Shows why a date is refused and, for an Administrator, the override. */
export function JoiningDateNotice({ problem, value, onChange }: {
  problem: string;
  value: JoiningOverrideValue;
  onChange: (v: JoiningOverrideValue) => void;
}) {
  const { user } = useCan();
  const isAdmin = user?.role === OVERRIDE_ROLE;

  return (
    <div className="mb-4 rounded-lg bg-bad-bg px-4 py-3 text-[13px] text-bad" role="alert">
      <p className="m-0 font-semibold">{problem}</p>
      {isAdmin ? (
        <div className="mt-2.5 grid gap-2 text-ink">
          <label className="flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={value.overrideJoiningDate}
              onChange={(e) => onChange({ ...value, overrideJoiningDate: e.target.checked })}
            />
            Override as Administrator
          </label>
          {value.overrideJoiningDate && (
            <>
              <input
                className={formInput}
                value={value.overrideReason}
                onChange={(e) => onChange({ ...value, overrideReason: e.target.value })}
                placeholder="Why is this correct? For example, the joining date on file is wrong."
                aria-label="Reason for override"
              />
              <span className="text-[12px] text-muted">
                {overrideReady(value)
                  ? "Saved to the audit log with your name."
                  : `Reason needed: at least ${MIN_OVERRIDE_REASON} characters. It's saved to the audit log.`}
              </span>
            </>
          )}
        </div>
      ) : (
        <p className="m-0 mt-1 text-[12.5px]">Only an {OVERRIDE_ROLE} can make an exception. If the joining date is wrong, correct it on the employee's record.</p>
      )}
    </div>
  );
}

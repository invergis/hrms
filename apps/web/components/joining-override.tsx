"use client";

import { useCan } from "@/hooks/use-permissions";
import { formInput } from "@/components/ui";
import { MIN_OVERRIDE_REASON, OVERRIDE_ROLE, overrideReady, type JoiningOverrideValue } from "@/lib/joining-date";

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

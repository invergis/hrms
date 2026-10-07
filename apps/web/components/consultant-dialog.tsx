"use client";

import { useState } from "react";
import { FormDialog, FormSection, Field, formInput, formCheckboxRow } from "@/components/ui";
import { useRecruiters } from "@/hooks/use-recruiters";
import { useVendors, useClients } from "@/hooks/use-bench-partners";

export const MARKETING_STATUSES = ["ACTIVE", "HOLD", "MARKETING", "SUBMITTED", "INTERVIEW", "OFFERED", "PLACED", "INACTIVE"];
export const VISA_TYPES = ["USC", "GC", "GC-EAD", "H-1B", "H4-EAD", "L-2 EAD", "OPT", "STEM OPT", "CPT", "TN", "E-3", "Other"];
export const PAY_TYPES = [
  { value: "W2", label: "W2" },
  { value: "C2C", label: "C2C" },
  { value: "T1099", label: "1099" },
];

const WORK_MODES = [
  { value: "ANY", label: "Any" },
  { value: "REMOTE", label: "Remote" },
  { value: "HYBRID", label: "Hybrid" },
  { value: "ONSITE", label: "Onsite" },
];

const SECTIONS = ["Basic", "Employment", "Visa", "Technical", "Rates"] as const;
type Section = (typeof SECTIONS)[number];

const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n || 0);

const EMPTY: Record<string, any> = {
  firstName: "", lastName: "", dob: "", gender: "", email: "", mobile: "", alternatePhone: "",
  linkedinUrl: "", address: "", city: "", state: "", zipCode: "", preferredLocations: [],
  willingToRelocate: false, workModePreference: "ANY",
  employmentStatus: "", benchSince: "", availableFrom: "", recruiterId: "", accountManagerId: "",
  currentEmployer: "", currentClientId: "", currentVendorId: "", currentProject: "",
  projectEndDate: "", lastWorkingDate: "", employmentNotes: "",
  visaType: "", visaNumber: "", visaExpiry: "", passportNumber: "", passportExpiry: "",
  i94Expiry: "", eadExpiry: "", optExpiry: "", stemOptExpiry: "", h1bValidity: "", priorityDate: "",
  workAuthorization: "", sponsorshipRequired: false,
  primarySkill: "", secondarySkills: [], technologyStack: [], totalExperience: "", usExperience: "",
  domainExperience: "", education: "", preferredRoles: [],
  currentRate: "", expectedRate: "", minimumRate: "", payType: "C2C", currency: "USD",
  billRate: "", payRate: "",
  marketingStatus: "ACTIVE",
};

export function ConsultantDialog({ title, initial, onCancel, onSave, isPending, error }: {
  title: string; initial?: any; onCancel: () => void; onSave: (v: any) => void;
  isPending?: boolean; error?: string;
}) {
  const [section, setSection] = useState<Section>("Basic");
  const [v, setV] = useState<Record<string, any>>({ ...EMPTY, ...initial });

  const { data: recruiters } = useRecruiters();
  const { data: vendors } = useVendors({ pageSize: 200, status: "ACTIVE" });
  const { data: clients } = useClients({ pageSize: 200, status: "ACTIVE" });

  const set = (k: string) => (e: any) =>
    setV({
      ...v,
      [k]: e.target.type === "checkbox" ? e.target.checked
         : e.target.type === "number" ? (e.target.value === "" ? "" : Number(e.target.value))
         : e.target.value,
    });

  const setList = (k: string) => (e: any) =>
    setV({ ...v, [k]: e.target.value.split(",").map((x: string) => x.trim()).filter(Boolean) });

  const margin = Number(v.billRate || 0) - Number(v.payRate || 0);
  const marginPct = Number(v.billRate) > 0 ? (margin / Number(v.billRate)) * 100 : 0;

  const missingName = !v.firstName?.trim() || !v.lastName?.trim();

  return (
    <FormDialog
      variant="spacious"
      title={title}
      subtitle="Move between sections — everything is saved together."
      size="full"
      onCancel={onCancel}
      footer={
        <>
          {missingName && (
            <span className="mr-auto self-center text-[12.5px] text-muted">
              First and last name are required (Basic section)
            </span>
          )}
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button
            onClick={() => onSave(v)}
            disabled={isPending || missingName}
            className="btn-primary disabled:opacity-60"
          >
            {isPending ? "Saving…" : "Save consultant"}
          </button>
        </>
      }
    >
      {error && <div role="alert" className="mb-4 rounded-lg bg-bad-bg px-4 py-3 text-[13px] font-semibold text-bad">{error}</div>}

      {/* Sixty fields don't belong on one screen, so the form is split into
          sections; the tab bar stays pinned while a section scrolls. */}
      <div role="tablist" aria-label="Consultant sections" className="sticky top-0 z-10 -mx-5 flex gap-1 overflow-x-auto border-b border-[#E2E8F0] bg-white px-5 [scrollbar-width:none] sm:-mx-8 sm:px-8">
        {SECTIONS.map((s, i) => (
          <button
            key={s}
            role="tab"
            aria-selected={section === s}
            onClick={() => setSection(s)}
            className={`-mb-px flex shrink-0 cursor-pointer items-center gap-2 border-0 border-b-2 bg-transparent px-3 py-3.5 text-[13.5px] transition-colors ${
              section === s
                ? "border-blue font-semibold text-ink"
                : "border-transparent font-medium text-muted hover:text-ink"
            }`}
          >
            <span className={`grid h-[22px] w-[22px] place-items-center rounded-full text-[11.5px] font-semibold ${section === s ? "bg-blue text-white" : "bg-surface text-muted"}`}>{i + 1}</span>
            {s}
          </button>
        ))}
      </div>

      {section === "Basic" && (
        <>
          <FormSection title="Identity" columns={4}>
            <Field label="First name" required>
              <input className={formInput} value={v.firstName} onChange={set("firstName")} />
            </Field>
            <Field label="Last name" required>
              <input className={formInput} value={v.lastName} onChange={set("lastName")} />
            </Field>
            <Field label="Date of birth">
              <input type="date" className={formInput} value={v.dob ?? ""} onChange={set("dob")} />
            </Field>
            <Field label="Gender">
              <select className={formInput} value={v.gender ?? ""} onChange={set("gender")}>
                <option value="">Select…</option>
                {["Male", "Female", "Other", "Prefer not to say"].map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </Field>
          </FormSection>

          <FormSection title="Contact" columns={4}>
            <Field label="Email">
              <input type="email" className={formInput} value={v.email ?? ""} onChange={set("email")} />
            </Field>
            <Field label="Mobile">
              <input className={formInput} value={v.mobile ?? ""} onChange={set("mobile")} />
            </Field>
            <Field label="Alternate phone">
              <input className={formInput} value={v.alternatePhone ?? ""} onChange={set("alternatePhone")} />
            </Field>
            <Field label="LinkedIn">
              <input className={formInput} value={v.linkedinUrl ?? ""} onChange={set("linkedinUrl")} />
            </Field>
          </FormSection>

          <FormSection title="Location" columns={4}>
            <Field label="Address">
              <input className={formInput} value={v.address ?? ""} onChange={set("address")} />
            </Field>
            <Field label="City">
              <input className={formInput} value={v.city ?? ""} onChange={set("city")} />
            </Field>
            <Field label="State">
              <input className={formInput} value={v.state ?? ""} onChange={set("state")} />
            </Field>
            <Field label="ZIP code">
              <input className={formInput} value={v.zipCode ?? ""} onChange={set("zipCode")} />
            </Field>
          </FormSection>

          <FormSection title="Preferences" columns={4}>
            <Field label="Work mode">
              <select className={formInput} value={v.workModePreference} onChange={set("workModePreference")}>
                {WORK_MODES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </Field>
            <Field label="Preferred locations" span={2}>
              <input className={formInput} value={(v.preferredLocations ?? []).join(", ")}
                onChange={setList("preferredLocations")} placeholder="Dallas TX, Remote, Chicago IL" />
            </Field>
            <Field label="Relocation">
              <span className={formCheckboxRow}>
                <input type="checkbox" checked={!!v.willingToRelocate} onChange={set("willingToRelocate")} />
                Willing to relocate
              </span>
            </Field>
          </FormSection>
        </>
      )}

      {section === "Employment" && (
        <>
          <FormSection title="Status" columns={4}>
            <Field label="Employment status">
              <input className={formInput} value={v.employmentStatus ?? ""} onChange={set("employmentStatus")}
                placeholder="On bench, On project" />
            </Field>
            <Field label="Marketing status">
              <select className={formInput} value={v.marketingStatus} onChange={set("marketingStatus")}>
                {MARKETING_STATUSES.map((s) => (
                  <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>
                ))}
              </select>
            </Field>
            <Field label="Bench since">
              <input type="date" className={formInput} value={v.benchSince ?? ""} onChange={set("benchSince")} />
            </Field>
            <Field label="Available from">
              <input type="date" className={formInput} value={v.availableFrom ?? ""} onChange={set("availableFrom")} />
            </Field>
          </FormSection>

          <FormSection title="Ownership" columns={4}>
            <Field label="Recruiter">
              <select className={formInput} value={v.recruiterId ?? ""} onChange={set("recruiterId")}>
                <option value="">Unassigned</option>
                {recruiters?.map((r) => (
              <option key={r.id} value={r.id}>{r.name} — {r.role}</option>
            ))}
              </select>
            </Field>
            <Field label="Account manager">
              <select className={formInput} value={v.accountManagerId ?? ""} onChange={set("accountManagerId")}>
                <option value="">Unassigned</option>
                {recruiters?.map((r) => (
              <option key={r.id} value={r.id}>{r.name} — {r.role}</option>
            ))}
              </select>
            </Field>
            <Field label="Current employer">
              <input className={formInput} value={v.currentEmployer ?? ""} onChange={set("currentEmployer")} />
            </Field>
            <Field label="Current project">
              <input className={formInput} value={v.currentProject ?? ""} onChange={set("currentProject")} />
            </Field>
          </FormSection>

          <FormSection title="Current engagement" columns={4}>
            <Field label="Client">
              <select className={formInput} value={v.currentClientId ?? ""} onChange={set("currentClientId")}>
                <option value="">None</option>
                {clients?.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="Vendor">
              <select className={formInput} value={v.currentVendorId ?? ""} onChange={set("currentVendorId")}>
                <option value="">None</option>
                {vendors?.items.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            </Field>
            <Field label="Project end date">
              <input type="date" className={formInput} value={v.projectEndDate ?? ""} onChange={set("projectEndDate")} />
            </Field>
            <Field label="Last working date">
              <input type="date" className={formInput} value={v.lastWorkingDate ?? ""} onChange={set("lastWorkingDate")} />
            </Field>
          </FormSection>

          <FormSection title="Notes" columns={2}>
            <Field label="Employment notes" span={2}>
              <textarea rows={2} className={formInput} value={v.employmentNotes ?? ""} onChange={set("employmentNotes")} />
            </Field>
          </FormSection>
        </>
      )}

      {section === "Visa" && (
        <>
          <FormSection title="Status" columns={4}>
            <Field label="Visa type">
              <select className={formInput} value={v.visaType ?? ""} onChange={set("visaType")}>
                <option value="">Select…</option>
                {VISA_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="Visa number">
              <input className={formInput} value={v.visaNumber ?? ""} onChange={set("visaNumber")} />
            </Field>
            <Field label="Work authorization">
              <input className={formInput} value={v.workAuthorization ?? ""} onChange={set("workAuthorization")} />
            </Field>
            <Field label="Sponsorship">
              <span className={formCheckboxRow}>
                <input type="checkbox" checked={!!v.sponsorshipRequired} onChange={set("sponsorshipRequired")} />
                Required
              </span>
            </Field>
          </FormSection>

          <FormSection title="Expiry dates" columns={4}>
            <Field label="Visa expiry">
              <input type="date" className={formInput} value={v.visaExpiry ?? ""} onChange={set("visaExpiry")} />
            </Field>
            <Field label="Passport number">
              <input className={formInput} value={v.passportNumber ?? ""} onChange={set("passportNumber")} />
            </Field>
            <Field label="Passport expiry">
              <input type="date" className={formInput} value={v.passportExpiry ?? ""} onChange={set("passportExpiry")} />
            </Field>
            <Field label="I-94 expiry">
              <input type="date" className={formInput} value={v.i94Expiry ?? ""} onChange={set("i94Expiry")} />
            </Field>
            <Field label="EAD expiry">
              <input type="date" className={formInput} value={v.eadExpiry ?? ""} onChange={set("eadExpiry")} />
            </Field>
            <Field label="OPT expiry">
              <input type="date" className={formInput} value={v.optExpiry ?? ""} onChange={set("optExpiry")} />
            </Field>
            <Field label="STEM OPT expiry">
              <input type="date" className={formInput} value={v.stemOptExpiry ?? ""} onChange={set("stemOptExpiry")} />
            </Field>
            <Field label="H-1B validity">
              <input type="date" className={formInput} value={v.h1bValidity ?? ""} onChange={set("h1bValidity")} />
            </Field>
            <Field label="Priority date">
              <input type="date" className={formInput} value={v.priorityDate ?? ""} onChange={set("priorityDate")} />
            </Field>
          </FormSection>

          <p className="rounded-lg bg-[#f6f8fc] px-3.5 py-2.5 text-[12px] text-muted">
            Expiry dates feed the Visa Expiry report and dashboard alerts. Supporting documents can be
            uploaded from the consultant profile after saving.
          </p>
        </>
      )}

      {section === "Technical" && (
        <>
          <FormSection title="Experience" columns={4}>
            <Field label="Primary skill">
              <input className={formInput} value={v.primarySkill ?? ""} onChange={set("primarySkill")} placeholder="e.g. React" />
            </Field>
            <Field label="Total experience" hint="Years">
              <input type="number" step="0.5" min={0} className={formInput}
                value={v.totalExperience ?? ""} onChange={set("totalExperience")} />
            </Field>
            <Field label="US experience" hint="Years">
              <input type="number" step="0.5" min={0} className={formInput}
                value={v.usExperience ?? ""} onChange={set("usExperience")} />
            </Field>
            <Field label="Domain experience">
              <input className={formInput} value={v.domainExperience ?? ""} onChange={set("domainExperience")}
                placeholder="Healthcare, Banking" />
            </Field>
          </FormSection>

          <FormSection title="Skills" columns={2}>
            <Field label="Secondary skills" hint="Comma-separated">
              <input className={formInput} value={(v.secondarySkills ?? []).join(", ")} onChange={setList("secondarySkills")} />
            </Field>
            <Field label="Technology stack" hint="Comma-separated">
              <input className={formInput} value={(v.technologyStack ?? []).join(", ")} onChange={setList("technologyStack")}
                placeholder="AWS, Docker, PostgreSQL" />
            </Field>
            <Field label="Preferred roles" hint="Comma-separated">
              <input className={formInput} value={(v.preferredRoles ?? []).join(", ")} onChange={setList("preferredRoles")} />
            </Field>
            <Field label="Education">
              <textarea rows={2} className={formInput} value={v.education ?? ""} onChange={set("education")} />
            </Field>
          </FormSection>
        </>
      )}

      {section === "Rates" && (
        <>
          <FormSection title="Terms" columns={4}>
            <Field label="Pay type">
              <select className={formInput} value={v.payType ?? ""} onChange={set("payType")}>
                {PAY_TYPES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
            </Field>
            <Field label="Currency">
              <input className={formInput} value={v.currency ?? "USD"} onChange={set("currency")} />
            </Field>
            <Field label="Current rate" hint="Per hour">
              <input type="number" step="0.01" min={0} className={formInput} value={v.currentRate ?? ""} onChange={set("currentRate")} />
            </Field>
            <Field label="Expected rate" hint="Per hour">
              <input type="number" step="0.01" min={0} className={formInput} value={v.expectedRate ?? ""} onChange={set("expectedRate")} />
            </Field>
          </FormSection>

          <FormSection title="Placement rates" columns={4}>
            <Field label="Minimum rate" hint="Per hour">
              <input type="number" step="0.01" min={0} className={formInput} value={v.minimumRate ?? ""} onChange={set("minimumRate")} />
            </Field>
            <Field label="Bill rate" hint="Charged to client">
              <input type="number" step="0.01" min={0} className={formInput} value={v.billRate ?? ""} onChange={set("billRate")} />
            </Field>
            <Field label="Pay rate" hint="Paid to consultant">
              <input type="number" step="0.01" min={0} className={formInput} value={v.payRate ?? ""} onChange={set("payRate")} />
            </Field>
            <Field label="Margin" hint="Bill minus pay">
              {/* Shown live so a rate can be judged before saving. */}
              <div className="flex items-baseline gap-2 rounded-[8px] border border-dashed border-[#c9d5e6] bg-[#f6f8fc] px-[10px] py-[5px]">
                <span className={`text-[15px] font-bold ${margin < 0 ? "text-bad" : "text-good"}`}>
                  {money(margin)}
                </span>
                <span className={`text-[12px] ${margin < 0 ? "text-bad" : "text-muted"}`}>
                  {marginPct.toFixed(1)}%
                </span>
              </div>
            </Field>
          </FormSection>
        </>
      )}
    </FormDialog>
  );
}

"use client";

import { useState } from "react";
import { DialogShell } from "@/components/ui";
import { useEmployees } from "@/hooks/use-employees";
import { useVendors, useClients } from "@/hooks/use-bench-partners";

const inputClass = "mt-1 w-full rounded-[7px] border border-[#d5dce6] bg-white px-[9px] py-2 text-[#263449]";
const labelClass = "text-[12px] font-semibold text-[#526176]";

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

const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n || 0);

function Field({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return <label className={`${labelClass} ${wide ? "md:col-span-2" : ""}`}>{label}{children}</label>;
}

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
  primarySkill: "", secondarySkills: [], technologyStack: [], totalExperience: 0, usExperience: 0,
  domainExperience: "", education: "", preferredRoles: [],
  currentRate: 0, expectedRate: 0, minimumRate: 0, payType: "C2C", currency: "USD",
  billRate: 0, payRate: 0,
  marketingStatus: "ACTIVE",
};

export function ConsultantDialog({ title, initial, onCancel, onSave, isPending, error }: {
  title: string; initial?: any; onCancel: () => void; onSave: (v: any) => void; isPending?: boolean; error?: string;
}) {
  const [section, setSection] = useState<(typeof SECTIONS)[number]>("Basic");
  const [v, setV] = useState<Record<string, any>>({ ...EMPTY, ...initial });

  const { data: employees } = useEmployees({ pageSize: 200 });
  const { data: vendors } = useVendors({ pageSize: 200, status: "ACTIVE" });
  const { data: clients } = useClients({ pageSize: 200, status: "ACTIVE" });

  const set = (k: string) => (e: any) =>
    setV({ ...v, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.type === "number" ? Number(e.target.value) : e.target.value });
  const setList = (k: string) => (e: any) =>
    setV({ ...v, [k]: e.target.value.split(",").map((x: string) => x.trim()).filter(Boolean) });

  const margin = Number(v.billRate || 0) - Number(v.payRate || 0);
  const marginPct = Number(v.billRate) > 0 ? (margin / Number(v.billRate)) * 100 : 0;

  return (
    <DialogShell
      title={title}
      onCancel={onCancel}
      wide
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button
            onClick={() => onSave(v)}
            disabled={isPending || !v.firstName?.trim() || !v.lastName?.trim()}
            className="btn-primary disabled:opacity-60"
          >
            {isPending ? "Saving…" : "Save consultant"}
          </button>
        </>
      }
    >
      {error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}

      <div className="mb-4 flex flex-wrap gap-[6px] border-b border-line pb-3">
        {SECTIONS.map((s) => (
          <button
            key={s}
            onClick={() => setSection(s)}
            className={`rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors ${
              section === s ? "border-blue bg-blue text-white" : "border-line bg-white text-[#526176] hover:bg-[#f3f6fb]"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {section === "Basic" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label="FIRST NAME"><input className={inputClass} value={v.firstName} onChange={set("firstName")} /></Field>
          <Field label="LAST NAME"><input className={inputClass} value={v.lastName} onChange={set("lastName")} /></Field>
          <Field label="DATE OF BIRTH"><input type="date" className={inputClass} value={v.dob ?? ""} onChange={set("dob")} /></Field>
          <Field label="GENDER">
            <select className={inputClass} value={v.gender ?? ""} onChange={set("gender")}>
              <option value="">Select…</option>
              {["Male", "Female", "Other", "Prefer not to say"].map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </Field>
          <Field label="EMAIL"><input type="email" className={inputClass} value={v.email ?? ""} onChange={set("email")} /></Field>
          <Field label="MOBILE"><input className={inputClass} value={v.mobile ?? ""} onChange={set("mobile")} /></Field>
          <Field label="ALTERNATE PHONE"><input className={inputClass} value={v.alternatePhone ?? ""} onChange={set("alternatePhone")} /></Field>
          <Field label="LINKEDIN PROFILE"><input className={inputClass} value={v.linkedinUrl ?? ""} onChange={set("linkedinUrl")} /></Field>
          <Field label="CURRENT ADDRESS" wide><input className={inputClass} value={v.address ?? ""} onChange={set("address")} /></Field>
          <Field label="CITY"><input className={inputClass} value={v.city ?? ""} onChange={set("city")} /></Field>
          <Field label="STATE"><input className={inputClass} value={v.state ?? ""} onChange={set("state")} /></Field>
          <Field label="ZIP CODE"><input className={inputClass} value={v.zipCode ?? ""} onChange={set("zipCode")} /></Field>
          <Field label="WORK MODE PREFERENCE">
            <select className={inputClass} value={v.workModePreference} onChange={set("workModePreference")}>
              {WORK_MODES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </Field>
          <Field label="PREFERRED WORK LOCATIONS (comma-separated)" wide>
            <input className={inputClass} value={(v.preferredLocations ?? []).join(", ")} onChange={setList("preferredLocations")} placeholder="e.g. Dallas TX, Remote, Chicago IL" />
          </Field>
          <label className="flex items-center gap-2 text-[13px] md:col-span-2">
            <input type="checkbox" checked={!!v.willingToRelocate} onChange={set("willingToRelocate")} />
            Willing to relocate
          </label>
        </div>
      )}

      {section === "Employment" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label="EMPLOYMENT STATUS"><input className={inputClass} value={v.employmentStatus ?? ""} onChange={set("employmentStatus")} placeholder="e.g. On bench, On project" /></Field>
          <Field label="MARKETING STATUS">
            <select className={inputClass} value={v.marketingStatus} onChange={set("marketingStatus")}>
              {MARKETING_STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
            </select>
          </Field>
          <Field label="BENCH SINCE"><input type="date" className={inputClass} value={v.benchSince ?? ""} onChange={set("benchSince")} /></Field>
          <Field label="AVAILABLE FROM"><input type="date" className={inputClass} value={v.availableFrom ?? ""} onChange={set("availableFrom")} /></Field>
          <Field label="RECRUITER ASSIGNED">
            <select className={inputClass} value={v.recruiterId ?? ""} onChange={set("recruiterId")}>
              <option value="">Unassigned</option>
              {employees?.items.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </Field>
          <Field label="ACCOUNT MANAGER">
            <select className={inputClass} value={v.accountManagerId ?? ""} onChange={set("accountManagerId")}>
              <option value="">Unassigned</option>
              {employees?.items.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </Field>
          <Field label="CURRENT EMPLOYER"><input className={inputClass} value={v.currentEmployer ?? ""} onChange={set("currentEmployer")} /></Field>
          <Field label="CURRENT PROJECT"><input className={inputClass} value={v.currentProject ?? ""} onChange={set("currentProject")} /></Field>
          <Field label="CURRENT CLIENT">
            <select className={inputClass} value={v.currentClientId ?? ""} onChange={set("currentClientId")}>
              <option value="">None</option>
              {clients?.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="CURRENT VENDOR">
            <select className={inputClass} value={v.currentVendorId ?? ""} onChange={set("currentVendorId")}>
              <option value="">None</option>
              {vendors?.items.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </Field>
          <Field label="PROJECT END DATE"><input type="date" className={inputClass} value={v.projectEndDate ?? ""} onChange={set("projectEndDate")} /></Field>
          <Field label="LAST WORKING DATE"><input type="date" className={inputClass} value={v.lastWorkingDate ?? ""} onChange={set("lastWorkingDate")} /></Field>
          <Field label="EMPLOYMENT NOTES" wide><textarea rows={3} className={inputClass} value={v.employmentNotes ?? ""} onChange={set("employmentNotes")} /></Field>
        </div>
      )}

      {section === "Visa" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label="VISA TYPE">
            <select className={inputClass} value={v.visaType ?? ""} onChange={set("visaType")}>
              <option value="">Select…</option>
              {VISA_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </Field>
          <Field label="VISA NUMBER"><input className={inputClass} value={v.visaNumber ?? ""} onChange={set("visaNumber")} /></Field>
          <Field label="VISA EXPIRY"><input type="date" className={inputClass} value={v.visaExpiry ?? ""} onChange={set("visaExpiry")} /></Field>
          <Field label="WORK AUTHORIZATION"><input className={inputClass} value={v.workAuthorization ?? ""} onChange={set("workAuthorization")} /></Field>
          <Field label="PASSPORT NUMBER"><input className={inputClass} value={v.passportNumber ?? ""} onChange={set("passportNumber")} /></Field>
          <Field label="PASSPORT EXPIRY"><input type="date" className={inputClass} value={v.passportExpiry ?? ""} onChange={set("passportExpiry")} /></Field>
          <Field label="I-94 EXPIRY"><input type="date" className={inputClass} value={v.i94Expiry ?? ""} onChange={set("i94Expiry")} /></Field>
          <Field label="EAD EXPIRY"><input type="date" className={inputClass} value={v.eadExpiry ?? ""} onChange={set("eadExpiry")} /></Field>
          <Field label="OPT EXPIRY"><input type="date" className={inputClass} value={v.optExpiry ?? ""} onChange={set("optExpiry")} /></Field>
          <Field label="STEM OPT EXPIRY"><input type="date" className={inputClass} value={v.stemOptExpiry ?? ""} onChange={set("stemOptExpiry")} /></Field>
          <Field label="H-1B VALIDITY"><input type="date" className={inputClass} value={v.h1bValidity ?? ""} onChange={set("h1bValidity")} /></Field>
          <Field label="PRIORITY DATE"><input type="date" className={inputClass} value={v.priorityDate ?? ""} onChange={set("priorityDate")} /></Field>
          <label className="flex items-center gap-2 text-[13px] md:col-span-2">
            <input type="checkbox" checked={!!v.sponsorshipRequired} onChange={set("sponsorshipRequired")} />
            Sponsorship required
          </label>
          <p className="md:col-span-2 rounded-lg bg-[#f6f8fc] px-3 py-2.5 text-[12px] text-muted">
            Expiry dates feed the Visa Expiry report and dashboard alerts. Upload supporting documents from the consultant profile after saving.
          </p>
        </div>
      )}

      {section === "Technical" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label="PRIMARY SKILL"><input className={inputClass} value={v.primarySkill ?? ""} onChange={set("primarySkill")} placeholder="e.g. React" /></Field>
          <Field label="TOTAL EXPERIENCE (YEARS)"><input type="number" step="0.5" min={0} className={inputClass} value={v.totalExperience ?? 0} onChange={set("totalExperience")} /></Field>
          <Field label="US EXPERIENCE (YEARS)"><input type="number" step="0.5" min={0} className={inputClass} value={v.usExperience ?? 0} onChange={set("usExperience")} /></Field>
          <Field label="DOMAIN EXPERIENCE"><input className={inputClass} value={v.domainExperience ?? ""} onChange={set("domainExperience")} placeholder="e.g. Healthcare, Banking" /></Field>
          <Field label="SECONDARY SKILLS (comma-separated)" wide>
            <input className={inputClass} value={(v.secondarySkills ?? []).join(", ")} onChange={setList("secondarySkills")} />
          </Field>
          <Field label="TECHNOLOGY STACK (comma-separated)" wide>
            <input className={inputClass} value={(v.technologyStack ?? []).join(", ")} onChange={setList("technologyStack")} placeholder="e.g. AWS, Docker, PostgreSQL" />
          </Field>
          <Field label="PREFERRED ROLES (comma-separated)" wide>
            <input className={inputClass} value={(v.preferredRoles ?? []).join(", ")} onChange={setList("preferredRoles")} />
          </Field>
          <Field label="EDUCATION" wide><textarea rows={2} className={inputClass} value={v.education ?? ""} onChange={set("education")} /></Field>
        </div>
      )}

      {section === "Rates" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label="PAY TYPE">
            <select className={inputClass} value={v.payType ?? ""} onChange={set("payType")}>
              {PAY_TYPES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </Field>
          <Field label="CURRENCY"><input className={inputClass} value={v.currency ?? "USD"} onChange={set("currency")} /></Field>
          <Field label="CURRENT RATE (/hr)"><input type="number" step="0.01" min={0} className={inputClass} value={v.currentRate ?? 0} onChange={set("currentRate")} /></Field>
          <Field label="EXPECTED RATE (/hr)"><input type="number" step="0.01" min={0} className={inputClass} value={v.expectedRate ?? 0} onChange={set("expectedRate")} /></Field>
          <Field label="MINIMUM RATE (/hr)"><input type="number" step="0.01" min={0} className={inputClass} value={v.minimumRate ?? 0} onChange={set("minimumRate")} /></Field>
          <Field label="BILL RATE (/hr)"><input type="number" step="0.01" min={0} className={inputClass} value={v.billRate ?? 0} onChange={set("billRate")} /></Field>
          <Field label="PAY RATE (/hr)"><input type="number" step="0.01" min={0} className={inputClass} value={v.payRate ?? 0} onChange={set("payRate")} /></Field>
          <div className="md:col-span-2 rounded-[9px] border border-dashed border-[#c9d5e6] bg-[#f6f8fc] px-3.5 py-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="block text-[11px] font-bold uppercase text-muted">Margin per hour</span>
                <span className={`mt-1 block text-[16px] font-bold ${margin < 0 ? "text-bad" : "text-good"}`}>{money(margin)}</span>
              </div>
              <div>
                <span className="block text-[11px] font-bold uppercase text-muted">Margin %</span>
                <span className={`mt-1 block text-[16px] font-bold ${margin < 0 ? "text-bad" : ""}`}>{marginPct.toFixed(1)}%</span>
              </div>
            </div>
            <p className="mt-2 text-[12px] text-muted">Calculated as bill rate minus pay rate, and stored with the record.</p>
          </div>
        </div>
      )}
    </DialogShell>
  );
}

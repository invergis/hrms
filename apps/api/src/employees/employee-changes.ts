// Field-level differences between an employee record and an update, for the
// profile's activity history ("Department: Sales → Engineering").
//
// Values are compared as display text, so a Prisma Decimal and the number
// the form sends, or a Date and its "YYYY-MM-DD" string, count as equal.
// Sensitive fields are reported as changed without their values.

type Kind = "text" | "date" | "money" | "enum";

const FIELDS: { key: string; label: string; kind: Kind; private?: boolean }[] = [
  { key: "employeeCode", label: "Employee ID", kind: "text" },
  { key: "name", label: "Name", kind: "text" },
  { key: "email", label: "Email", kind: "text" },
  { key: "phone", label: "Phone", kind: "text" },
  { key: "gender", label: "Gender", kind: "text" },
  { key: "dob", label: "Date of birth", kind: "date", private: true },
  { key: "address", label: "Address", kind: "text" },
  { key: "emergencyContact", label: "Emergency contact", kind: "text" },
  { key: "title", label: "Job title", kind: "text" },
  { key: "department", label: "Department", kind: "text" },
  { key: "employment", label: "Employment type", kind: "enum" },
  { key: "status", label: "Status", kind: "enum" },
  { key: "startDate", label: "Date of joining", kind: "date" },
  { key: "workLocation", label: "Work location", kind: "text" },
  { key: "workMode", label: "Work mode", kind: "enum" },
  { key: "hourlyRate", label: "Hourly pay rate", kind: "money" },
  { key: "vendorRate", label: "Vendor pay rate", kind: "money" },
  { key: "annualSalary", label: "Annual salary", kind: "money" },
  { key: "visa", label: "Visa status", kind: "text" },
];

function display(value: unknown, kind: Kind): string {
  if (value === null || value === undefined || value === "") return "";
  if (kind === "date") {
    const iso = value instanceof Date ? value.toISOString() : String(value);
    return iso.slice(0, 10);
  }
  if (kind === "money") {
    const n = Number(value);
    return Number.isFinite(n) ? `$${n.toFixed(2)}` : "";
  }
  if (kind === "enum") {
    return String(value).toLowerCase().replace(/_/g, "-").replace(/^./, (c) => c.toUpperCase());
  }
  return String(value).trim();
}

/** One line per changed field. Fields the update leaves out (undefined) are
 *  unchanged by definition. A non-empty `ssn` in the update replaces it. */
export function describeEmployeeChanges(before: Record<string, unknown>, update: Record<string, unknown>): string[] {
  const changes: string[] = [];
  for (const f of FIELDS) {
    if (update[f.key] === undefined) continue;
    const from = display(before[f.key], f.kind);
    const to = display(update[f.key], f.kind);
    if (from === to) continue;
    changes.push(f.private ? `${f.label} changed` : `${f.label}: ${from || "(blank)"} → ${to || "(blank)"}`);
  }
  if (typeof update.ssn === "string" && update.ssn.trim()) changes.push("SSN replaced");
  return changes;
}

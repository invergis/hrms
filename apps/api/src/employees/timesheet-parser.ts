import * as XLSX from "xlsx";

/**
 * Minimal timesheet CSV parser — deliberately simpler than the payroll
 * import's fuzzy multi-alias matcher. Expects a clean header row with an
 * employee identifier, a vendor name, a date, and hours; a small set of
 * common header spellings is accepted per column.
 */
export interface ParsedTimesheetRow {
  rowNumber: number;
  employeeIdentifier: string; // employee code, email, or full name
  vendorName: string;
  workDate: Date | null;
  hours: number | null;
  raw: Record<string, unknown>;
}

const COLUMN_ALIASES: Record<string, string[]> = {
  employee: ["employee", "employee code", "employee id", "employee name", "name", "emp code"],
  vendor: ["vendor", "vendor name", "client"],
  date: ["date", "work date", "period"],
  hours: ["hours", "hours worked", "hrs"],
};

function findColumn(headers: string[], key: keyof typeof COLUMN_ALIASES): number {
  const aliases = COLUMN_ALIASES[key];
  return headers.findIndex((h) => aliases.includes(h.trim().toLowerCase()));
}

function toDate(value: unknown): Date | null {
  if (value instanceof Date) return value;
  if (typeof value === "number") {
    // Excel serial date
    const parsed = XLSX.SSF.parse_date_code(value);
    if (!parsed) return null;
    return new Date(Date.UTC(parsed.y, parsed.m - 1, parsed.d));
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return null;
}

export function parseTimesheetFile(buffer: Buffer): { rows: ParsedTimesheetRow[]; unmappedHeaders: string[] } {
  const workbook = XLSX.read(buffer, { type: "buffer", cellDates: false });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const matrix: unknown[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, blankrows: false, defval: "" });
  if (matrix.length === 0) return { rows: [], unmappedHeaders: [] };

  const headers = (matrix[0] as unknown[]).map((h) => String(h ?? ""));
  const idx = {
    employee: findColumn(headers, "employee"),
    vendor: findColumn(headers, "vendor"),
    date: findColumn(headers, "date"),
    hours: findColumn(headers, "hours"),
  };

  const unmappedHeaders = (Object.keys(idx) as (keyof typeof idx)[]).filter((k) => idx[k] === -1);

  const rows: ParsedTimesheetRow[] = matrix.slice(1).map((cells, i) => {
    const rowObj: Record<string, unknown> = {};
    headers.forEach((h, ci) => { rowObj[h || `col${ci}`] = (cells as unknown[])[ci]; });
    const hoursRaw = idx.hours >= 0 ? (cells as unknown[])[idx.hours] : undefined;
    const hoursNum = typeof hoursRaw === "number" ? hoursRaw : Number(hoursRaw);
    return {
      rowNumber: i + 2, // account for header row + 1-index
      employeeIdentifier: idx.employee >= 0 ? String((cells as unknown[])[idx.employee] ?? "").trim() : "",
      vendorName: idx.vendor >= 0 ? String((cells as unknown[])[idx.vendor] ?? "").trim() : "",
      workDate: idx.date >= 0 ? toDate((cells as unknown[])[idx.date]) : null,
      hours: Number.isFinite(hoursNum) && hoursRaw !== "" ? hoursNum : null,
      raw: rowObj,
    };
  }).filter((r) => r.employeeIdentifier || r.vendorName || r.hours !== null);

  return { rows, unmappedHeaders };
}

import * as XLSX from "xlsx";

/**
 * Parses a payroll spreadsheet into structured rows.
 *
 * Real payroll exports are reports, not clean tables: they open with company
 * and date-range banners, and close with totals rows. Both must be recognised
 * and skipped, or the totals line imports as an employee called
 * "Company Totals and Count : 8".
 *
 * Nothing here touches the database — parsing is deliberately separate from
 * matching and validation so it can be tested against a file alone.
 */

export interface ParsedPayrollRow {
  rowNumber: number;
  name: string;
  department: string | null;
  payFrequency: string | null;
  checkDate: Date | null;
  periodStart: Date | null;
  periodEnd: Date | null;
  hours: number;
  grossPay: number;
  tax: number;
  deductions: number;
  netPay: number;
  paymentDetails: string | null;
  employerLiability: number;
  totalExpense: number;
}

export interface ParseResult {
  rows: ParsedPayrollRow[];
  payFrequency: string | null;
  checkDate: Date | null;
  periodStart: Date | null;
  periodEnd: Date | null;
  headerRowNumber: number;
  detectedColumns: Record<string, number>;
  unmappedHeaders: string[];
  warnings: string[];
}

/**
 * Accepted spellings per field. Payroll providers all name these differently,
 * so matching on one exact string would break on the next vendor's export.
 */
const COLUMN_ALIASES: Record<string, string[]> = {
  payFrequency: ["pay frequency", "frequency", "payroll frequency", "pay period type"],
  payPeriod: ["pay period", "period", "pay period covered", "period covered", "pay period dates"],
  department: ["department", "dept", "cost center", "division"],
  checkDate: ["check date", "pay date", "payment date", "check dt", "paid date"],
  name: ["name", "employee", "employee name", "worker name", "employee full name"],
  employeeCode: ["employee id", "employee code", "emp id", "emp code", "employee #", "id"],
  email: ["email", "employee email", "e-mail"],
  hours: ["hours", "total hours", "hrs", "hours worked", "regular hours"],
  grossPay: ["total paid", "gross pay", "gross earnings", "gross", "total earnings", "total pay"],
  tax: ["tax withheld", "tax", "taxes", "total tax", "withholding", "taxes withheld"],
  deductions: ["deductions", "deduction", "other deductions", "total deductions"],
  netPay: ["net pay", "net", "take home", "net amount", "net earnings"],
  paymentDetails: ["payment details/check no", "payment details", "check no", "check number",
                   "payment method", "check #", "payment"],
  employerLiability: ["employer liability", "employer taxes", "employer contribution",
                      "employer cost", "er liability"],
  totalExpense: ["total expenses", "total expense", "total cost", "total payroll expense"],
};

/** Fields that must be present for the file to be usable at all. */
const REQUIRED_FIELDS = ["name", "grossPay"];

const norm = (v: unknown) =>
  String(v ?? "").trim().toLowerCase().replace(/\s+/g, " ").replace(/[._]/g, " ");

/** Strips currency symbols, thousands separators and parenthesised negatives. */
function toNumber(value: unknown): number {
  if (value === null || value === undefined || value === "") return 0;
  if (typeof value === "number") return isFinite(value) ? value : 0;

  let s = String(value).trim();
  const isNegative = /^\(.*\)$/.test(s); // accounting style: (1,234.56)
  s = s.replace(/[()]/g, "").replace(/[$£€,\s]/g, "");
  const n = parseFloat(s);
  if (!isFinite(n)) return 0;
  return isNegative ? -n : n;
}

/**
 * Excel dates arrive as serial numbers, JS Dates, or free text depending on how
 * the file was produced.
 */
function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;

  if (typeof value === "number") {
    // Excel's epoch is 1899-12-30 (accounting for its 1900 leap-year bug).
    const d = new Date(Math.round((value - 25569) * 86400 * 1000));
    return isNaN(d.getTime()) ? null : d;
  }

  const text = String(value).trim();
  if (!text) return null;

  // Prefer explicit MM/DD/YYYY over Date parsing, which is locale-dependent.
  const slash = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (slash) {
    const [, mm, dd, yyyy] = slash;
    const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
    return isNaN(d.getTime()) ? null : d;
  }

  const parsed = new Date(text);
  return isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Splits a "MM/DD/YYYY - MM/DD/YYYY" style cell into its two dates. The
 * separator must be padded with whitespace ("to", "-", en/em dash) so it
 * isn't confused with the dash some vendors use inside the dates themselves
 * (e.g. "08-01-2026").
 */
function toDateRange(value: unknown): { start: Date | null; end: Date | null } {
  if (!value) return { start: null, end: null };
  const text = String(value).trim();
  if (!text) return { start: null, end: null };

  const parts = text.split(/\s+(?:to|through|-|–|—)\s+/i);
  if (parts.length !== 2) return { start: null, end: null };
  return { start: toDate(parts[0]), end: toDate(parts[1]) };
}

/**
 * A totals or subtotal line, not an employee.
 *
 * Payroll reports end with rows like "Company Totals and Count : 8" and
 * "Pay Frequency Totals and Count". Importing those creates a phantom employee
 * whose pay equals the whole run — the sort of thing that reconciles to nothing
 * and is painful to unpick later.
 */
function isTotalsRow(cells: unknown[]): boolean {
  const joined = cells.map((c) => norm(c)).join(" ");
  return /\b(total|totals|subtotal|grand total|count)\b/.test(joined) &&
         // A real employee row has a numeric gross; totals rows put their text
         // in the first column and leave the name column blank.
         (norm(cells[3]) === "" || /totals? and count/.test(joined));
}

/** Blank spacer rows are common between sections. */
const isBlankRow = (cells: unknown[]) => cells.every((c) => c === null || c === undefined || String(c).trim() === "");

/**
 * Finds the header row by scoring each row on how many known field names it
 * contains. Fixed row numbers break the moment a provider adds a banner line.
 */
function findHeaderRow(grid: unknown[][]): { index: number; columns: Record<string, number>; unmapped: string[] } | null {
  let best: { index: number; columns: Record<string, number>; unmapped: string[]; score: number } | null = null;

  const searchDepth = Math.min(grid.length, 30);
  for (let r = 0; r < searchDepth; r++) {
    const row = grid[r];
    if (!row || isBlankRow(row)) continue;

    const columns: Record<string, number> = {};
    const unmapped: string[] = [];

    row.forEach((cell, c) => {
      const header = norm(cell);
      if (!header) return;

      const field = Object.entries(COLUMN_ALIASES).find(([, aliases]) => aliases.includes(header));
      if (field && columns[field[0]] === undefined) {
        columns[field[0]] = c;
      } else if (header) {
        unmapped.push(String(cell).trim());
      }
    });

    const score = Object.keys(columns).length;
    if (score >= 3 && (!best || score > best.score)) {
      best = { index: r, columns, unmapped, score };
    }
  }

  return best ? { index: best.index, columns: best.columns, unmapped: best.unmapped } : null;
}

export function parsePayrollWorkbook(buffer: Buffer, fileName: string): ParseResult {
  const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true, raw: false });

  if (!workbook.SheetNames.length) {
    throw new Error("The file contains no worksheets.");
  }

  // Prefer a sheet that looks like payroll; otherwise take the first.
  const sheetName =
    workbook.SheetNames.find((n) => /payroll|summary|earnings/i.test(n)) ?? workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];

  const grid = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1, defval: null, blankrows: true, raw: false,
  });

  const header = findHeaderRow(grid);
  if (!header) {
    throw new Error(
      "Could not find a payroll table in this file. Expected a header row containing columns " +
      "such as Name, Hours and Total Paid.",
    );
  }

  const missing = REQUIRED_FIELDS.filter((f) => header.columns[f] === undefined);
  if (missing.length) {
    throw new Error(
      `The payroll table is missing required column(s): ${missing.join(", ")}. ` +
      `Found: ${Object.keys(header.columns).join(", ")}.`,
    );
  }

  const col = (field: string, row: unknown[]) => {
    const idx = header.columns[field];
    return idx === undefined ? null : row[idx];
  };

  const rows: ParsedPayrollRow[] = [];
  const warnings: string[] = [];
  let skippedTotals = 0;

  for (let r = header.index + 1; r < grid.length; r++) {
    const row = grid[r];
    if (!row || isBlankRow(row)) continue;

    if (isTotalsRow(row)) {
      skippedTotals++;
      continue;
    }

    const name = String(col("name", row) ?? "").trim();
    if (!name) continue; // a stray row with numbers but no employee

    const period = toDateRange(col("payPeriod", row));

    rows.push({
      rowNumber: r + 1, // 1-based, to match what the user sees in Excel
      name,
      department: (String(col("department", row) ?? "").trim() || null),
      payFrequency: (String(col("payFrequency", row) ?? "").trim() || null),
      checkDate: toDate(col("checkDate", row)),
      periodStart: period.start,
      periodEnd: period.end,
      hours: toNumber(col("hours", row)),
      grossPay: toNumber(col("grossPay", row)),
      tax: toNumber(col("tax", row)),
      deductions: toNumber(col("deductions", row)),
      netPay: toNumber(col("netPay", row)),
      paymentDetails: (String(col("paymentDetails", row) ?? "").trim() || null),
      employerLiability: toNumber(col("employerLiability", row)),
      totalExpense: toNumber(col("totalExpense", row)),
    });
  }

  if (skippedTotals > 0) {
    warnings.push(`Skipped ${skippedTotals} totals row(s) at the end of the report.`);
  }
  if (header.unmapped.length) {
    warnings.push(`Unrecognised column(s) ignored: ${header.unmapped.join(", ")}.`);
  }
  if (rows.length === 0) {
    throw new Error("Found the payroll table but no employee rows beneath it.");
  }

  // Take the batch's frequency and check date from the data itself, using the
  // most common value rather than the first — one stray row shouldn't define
  // the whole run.
  const mode = <T,>(values: T[]): T | null => {
    const counts = new Map<string, { value: T; n: number }>();
    values.filter((v) => v !== null && v !== undefined).forEach((v) => {
      const k = String(v);
      counts.set(k, { value: v, n: (counts.get(k)?.n ?? 0) + 1 });
    });
    const sorted = [...counts.values()].sort((a, b) => b.n - a.n);
    return sorted.length ? sorted[0].value : null;
  };

  const checkDate = mode(rows.map((r) => r.checkDate?.toISOString() ?? null).filter(Boolean) as string[]);

  // Frequency comes from the rows sharing the winning check date, not an
  // independent mode over all rows — otherwise a file split across dates and
  // frequencies (e.g. a majority "Monthly" on one date, a majority "Biweekly"
  // on another) could pair a frequency with a check date no row actually has,
  // silently mis-deriving the fallback period below.
  const rowsOnCheckDate = checkDate ? rows.filter((r) => r.checkDate?.toISOString() === checkDate) : rows;
  const payFrequency =
    mode(rowsOnCheckDate.map((r) => r.payFrequency).filter(Boolean) as string[]) ??
    mode(rows.map((r) => r.payFrequency).filter(Boolean) as string[]);

  // Start and end must come from the same row's range — taking the most
  // common start and the most common end independently can stitch together
  // a period that never actually appeared together (e.g. rows split across
  // two different half-months).
  const periodPairs = rows
    .filter((r) => r.periodStart && r.periodEnd)
    .map((r) => `${r.periodStart!.toISOString()}|${r.periodEnd!.toISOString()}`);
  const periodPair = mode(periodPairs);
  const [periodStart, periodEnd] = periodPair ? periodPair.split("|") : [null, null];

  const distinctDates = new Set(rows.map((r) => r.checkDate?.toDateString()).filter(Boolean));
  if (distinctDates.size > 1) {
    warnings.push(`The file contains ${distinctDates.size} different check dates.`);
  }
  const distinctPeriods = new Set(periodPairs);
  if (distinctPeriods.size > 1) {
    warnings.push(
      `The file contains ${distinctPeriods.size} different Pay Period ranges; the most common one was used.`,
    );
  }

  return {
    rows,
    payFrequency,
    checkDate: checkDate ? new Date(checkDate) : null,
    periodStart: periodStart ? new Date(periodStart) : null,
    periodEnd: periodEnd ? new Date(periodEnd) : null,
    headerRowNumber: header.index + 1,
    detectedColumns: header.columns,
    unmappedHeaders: header.unmapped,
    warnings,
  };
}

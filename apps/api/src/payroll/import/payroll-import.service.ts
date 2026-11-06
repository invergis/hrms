import { cents } from "../payroll.calc";
import { Injectable, BadRequestException, NotFoundException, Logger } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { AuditService } from "../../audit/audit.service";
import { parsePayrollWorkbook, type ParsedPayrollRow } from "./payroll-parser";
import { matchEmployee, type MatchableEmployee } from "./employee-matcher";
import { payPeriodError } from "../pay-period";
import { PaymentMethod } from "@prisma/client";

interface RowIssue {
  level: "error" | "warning";
  field: string;
  message: string;
}

/** Cents-level tolerance — payroll systems round differently. */
const CALC_TOLERANCE = 0.02;

/**
 * Staging pipeline for spreadsheet payroll.
 *
 * Upload parses and validates into staging tables; nothing reaches
 * payroll_records until commit(), which runs in a transaction so a failure
 * can't leave half a pay run behind.
 */
@Injectable()
export class PayrollImportService {
  private readonly logger = new Logger(PayrollImportService.name);

  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) {}

  // ------------------------------------------------------------------
  // Upload & parse
  // ------------------------------------------------------------------

  async upload(
    companyId: string,
    actorId: string,
    actorName: string,
    file: { originalname: string; size: number; buffer: Buffer },
    options: { periodStart?: string; periodEnd?: string },
  ) {
    const parsed = (() => {
      try {
        return parsePayrollWorkbook(file.buffer, file.originalname);
      } catch (err: any) {
        // Parse failures are the user's problem to fix, not a server error —
        // surface the reason rather than a 500.
        throw new BadRequestException(err?.message ?? "Could not read the payroll file.");
      }
    })();

    const checkDate = parsed.checkDate ?? new Date();
    const payFrequency = parsed.payFrequency ?? "Semimonthly";

    // Precedence: an explicit period from the upload form, then a Pay Period
    // column in the file itself, then one derived from the frequency and
    // check date as a last resort.
    const { periodStart, periodEnd } = this.resolvePeriod(
      checkDate, payFrequency,
      options.periodStart ?? parsed.periodStart?.toISOString(),
      options.periodEnd ?? parsed.periodEnd?.toISOString(),
    );

    const employees = await this.prisma.client.employee.findMany({
      where: { companyId, deleted: "NONE" },
      select: { id: true, name: true, employeeCode: true, email: true, department: true, status: true },
    });

    // Each row keeps its own check date and period rather than inheriting
    // the batch's — a file can legitimately mix more than one pay run.
    // Precedence per row: the upload-form period (applies to the whole
    // batch) > this row's own Pay Period cell > derived from this row's own
    // frequency and check date.
    const rowsWithPeriod = parsed.rows.map((row) => {
      const rowCheckDate = row.checkDate ?? checkDate;
      const rowFrequency = row.payFrequency ?? payFrequency;
      const rowPeriod = this.resolvePeriod(
        rowCheckDate, rowFrequency,
        options.periodStart ?? row.periodStart?.toISOString(),
        options.periodEnd ?? row.periodEnd?.toISOString(),
      );
      return { row, checkDate: rowCheckDate, ...rowPeriod };
    });

    // Existing payroll to catch duplicates before they're created, spanning
    // the full range of check dates these rows actually carry.
    const rowDates = rowsWithPeriod.map((r) => r.checkDate.getTime());
    const existing = await this.prisma.client.payrollRecord.findMany({
      where: {
        employee: { companyId },
        payrollDate: { gte: startOfDay(new Date(Math.min(...rowDates))), lte: endOfDay(new Date(Math.max(...rowDates))) },
      },
      select: { id: true, employeeId: true, payrollCode: true, payrollDate: true },
    });
    const existingByEmployeeDate = new Map(
      existing.map((r) => [`${r.employeeId}|${r.payrollDate.toDateString()}`, r]),
    );

    const items = rowsWithPeriod.map((r) =>
      this.buildItem(r.row, employees, existingByEmployeeDate, parsed.rows, r.checkDate, r.periodStart, r.periodEnd),
    );

    const totals = items.reduce(
      (acc, i) => ({
        gross: acc.gross + i.grossPay,
        tax: acc.tax + i.tax,
        deductions: acc.deductions + i.deductions,
        net: acc.net + i.netPay,
        liability: acc.liability + i.employerLiability,
        expense: acc.expense + i.totalExpense,
      }),
      { gross: 0, tax: 0, deductions: 0, net: 0, liability: 0, expense: 0 },
    );

    const record = await this.prisma.client.payrollImport.create({
      data: {
        companyId,
        fileName: file.originalname,
        fileSizeBytes: file.size,
        payFrequency,
        periodStart,
        periodEnd,
        checkDate,
        totalRows: items.length,
        validRows: items.filter((i) => i.status === "VALID").length,
        warningRows: items.filter((i) => i.status === "WARNING").length,
        errorRows: items.filter((i) => i.status === "ERROR").length,
        totalGross: totals.gross,
        totalTax: totals.tax,
        totalDeductions: totals.deductions,
        totalNet: totals.net,
        totalEmployerLiability: totals.liability,
        totalExpense: totals.expense,
        status: "REVIEW",
        uploadedById: actorId,
        uploadedByName: actorName,
        items: {
          create: items.map((i) => ({
            rowNumber: i.rowNumber,
            rawName: i.rawName,
            rawDepartment: i.rawDepartment,
            rawPaymentDetails: i.rawPaymentDetails,
            employeeId: i.employeeId,
            matchMethod: i.matchMethod,
            matchConfidence: i.matchConfidence,
            checkDate: i.checkDate,
            periodStart: i.periodStart,
            periodEnd: i.periodEnd,
            hours: i.hours,
            grossPay: i.grossPay,
            tax: i.tax,
            deductions: i.deductions,
            netPay: i.netPay,
            employerLiability: i.employerLiability,
            totalExpense: i.totalExpense,
            status: i.status,
            issues: i.issues as any,
          })),
        },
      },
    });

    await this.auditService.log({
      companyId, userId: actorId, action: "Payroll file uploaded", module: "Payroll",
      details: `${file.originalname} — ${items.length} row(s), ${items.filter((i) => i.status === "ERROR").length} error(s)`,
    });

    return this.findOne(companyId, record.id, { parseWarnings: parsed.warnings });
  }

  /** Turns one spreadsheet row into a staged item with its issues attached. */
  private buildItem(
    row: ParsedPayrollRow,
    employees: MatchableEmployee[],
    existingByEmployeeDate: Map<string, { id: string; payrollCode: string }>,
    allRows: ParsedPayrollRow[],
    effectiveCheckDate: Date,
    effectivePeriodStart: Date,
    effectivePeriodEnd: Date,
  ) {
    const issues: RowIssue[] = [];
    const match = matchEmployee({ name: row.name }, employees);

    if (!match.employee) {
      issues.push({
        level: "error", field: "name",
        message: `No employee matches "${row.name}". Select one manually before importing.`,
      });
    } else {
      if (match.confidence === "fuzzy") {
        issues.push({
          level: "warning", field: "name",
          message: `Matched to "${match.employee.name}" by approximate name. Confirm this is correct.`,
        });
      } else if (match.confidence === "strong") {
        issues.push({
          level: "warning", field: "name",
          message: `Matched to "${match.employee.name}" — the spelling differs from the file.`,
        });
      }

      if (match.employee.status !== "ACTIVE") {
        issues.push({
          level: "warning", field: "employee",
          message: `${match.employee.name} is marked ${match.employee.status.toLowerCase()}.`,
        });
      }

      const duplicateKey = `${match.employee.id}|${effectiveCheckDate.toDateString()}`;
      if (existingByEmployeeDate.has(duplicateKey)) {
        issues.push({
          level: "error", field: "duplicate",
          message: `Payroll already exists for ${match.employee.name} on this check date ` +
                   `(${existingByEmployeeDate.get(duplicateKey)!.payrollCode}).`,
        });
      }
    }

    // The same person appearing twice in one file is almost always a mistake.
    const duplicatesInFile = allRows.filter((r) => r.name === row.name).length;
    if (duplicatesInFile > 1) {
      issues.push({
        level: "warning", field: "duplicate",
        message: `"${row.name}" appears ${duplicatesInFile} times in this file.`,
      });
    }

    // --- Numeric sanity ---
    if (row.grossPay <= 0) {
      issues.push({ level: "error", field: "grossPay", message: "Gross pay is missing or not a positive number." });
    }
    if (row.hours < 0) {
      issues.push({ level: "error", field: "hours", message: "Hours cannot be negative." });
    }
    if (row.hours === 0 && row.grossPay > 0) {
      issues.push({ level: "warning", field: "hours", message: "Gross pay is present but hours are zero." });
    }
    if (row.tax < 0 || row.deductions < 0) {
      issues.push({ level: "error", field: "tax", message: "Tax and deductions cannot be negative." });
    }
    if (!row.checkDate) {
      issues.push({
        level: "warning", field: "checkDate",
        message: `No check date on this row; the file's overall check date will be used ` +
                 `(${effectiveCheckDate.toDateString()}).`,
      });
    }

    const periodError = payPeriodError(effectivePeriodStart, effectivePeriodEnd);
    if (periodError) issues.push({ level: "error", field: "period", message: periodError });

    // --- The arithmetic the file claims ---
    const expectedNet = row.grossPay - row.tax - row.deductions;
    if (Math.abs(expectedNet - row.netPay) > CALC_TOLERANCE) {
      issues.push({
        level: "warning", field: "netPay",
        message: `Net pay is ${fmt(row.netPay)} but gross minus tax and deductions is ${fmt(expectedNet)} ` +
                 `(off by ${fmt(Math.abs(expectedNet - row.netPay))}).`,
      });
    }

    if (row.totalExpense > 0) {
      const expectedExpense = row.grossPay + row.employerLiability;
      if (Math.abs(expectedExpense - row.totalExpense) > CALC_TOLERANCE) {
        issues.push({
          level: "warning", field: "totalExpense",
          message: `Total expense is ${fmt(row.totalExpense)} but gross plus employer liability is ${fmt(expectedExpense)}.`,
        });
      }
    }

    const status = issues.some((i) => i.level === "error")
      ? "ERROR"
      : issues.length > 0 ? "WARNING" : "VALID";

    return {
      rowNumber: row.rowNumber,
      rawName: row.name,
      rawDepartment: row.department,
      rawPaymentDetails: row.paymentDetails,
      employeeId: match.employee?.id ?? null,
      matchMethod: match.method,
      matchConfidence: match.confidence,
      checkDate: effectiveCheckDate,
      periodStart: effectivePeriodStart,
      periodEnd: effectivePeriodEnd,
      hours: row.hours,
      grossPay: row.grossPay,
      tax: row.tax,
      deductions: row.deductions,
      netPay: row.netPay,
      employerLiability: row.employerLiability,
      totalExpense: row.totalExpense || row.grossPay + row.employerLiability,
      status: status as "VALID" | "WARNING" | "ERROR",
      issues,
      candidates: match.candidates,
    };
  }

  /** Derives the pay period from the check date when neither the upload form nor a Pay Period column says. */
  private resolvePeriod(checkDate: Date, frequency: string, start?: string, end?: string) {
    if (start && end) return { periodStart: new Date(start), periodEnd: new Date(end) };

    const d = new Date(checkDate);
    const freq = frequency.toLowerCase();

    if (freq.includes("semi")) {
      // Semimonthly: the 1st–15th, or the 16th to month end.
      const firstHalf = d.getDate() <= 15;
      return {
        periodStart: new Date(d.getFullYear(), d.getMonth(), firstHalf ? 1 : 16),
        periodEnd: firstHalf
          ? new Date(d.getFullYear(), d.getMonth(), 15)
          : new Date(d.getFullYear(), d.getMonth() + 1, 0),
      };
    }
    if (freq.includes("month")) {
      return {
        periodStart: new Date(d.getFullYear(), d.getMonth(), 1),
        periodEnd: new Date(d.getFullYear(), d.getMonth() + 1, 0),
      };
    }
    const days = freq.includes("bi") ? 14 : 7;
    return {
      periodStart: new Date(d.getTime() - (days - 1) * 86_400_000),
      periodEnd: d,
    };
  }

  /**
   * A CSV template rather than xlsx: it opens in Excel just the same, needs no
   * library to generate, and the instructions travel with the file.
   */
  buildTemplateCsv(): string {
    const headers = [
      "Employee ID", "Name", "Pay Frequency", "Pay Period", "Department", "Check Date", "Hours",
      "Total Paid", "Tax Withheld", "Deductions", "Net Pay",
      "Payment Details/Check No", "Employer Liability", "Total Expenses",
    ];

    const example = [
      "INV-101", "Khan, Hina", "Semimonthly", "08/01/2026 - 08/15/2026", "Engineering", "08/15/2026", "80",
      "3740.00", "710.24", "0", "3029.76", "DD", "286.11", "4026.11",
    ];

    const notes = [
      "",
      "# Notes (delete these lines before uploading)",
      "# Name may be \"Last, First\" or \"First Last\" — both are matched.",
      "# Employee ID is optional but gives the most reliable match.",
      "# Check Date format: MM/DD/YYYY",
      "# Pay Period is optional: \"MM/DD/YYYY - MM/DD/YYYY\" (or \"to\"). If left blank, " +
        "the period is derived from Pay Frequency and Check Date.",
      "# Amounts: numbers only, no currency symbols. Blank is treated as zero.",
      "# Net Pay should equal Total Paid minus Tax Withheld minus Deductions.",
      "# Payment Details: DD for direct deposit, or a cheque number.",
      "# Rows already having payroll for the same employee and check date are rejected.",
    ];

    return [headers.join(","), example.join(","), ...notes].join("\n");
  }

  // ------------------------------------------------------------------
  // Read
  // ------------------------------------------------------------------

  async list(companyId: string, page = 1, pageSize = 20) {
    const [items, total] = await Promise.all([
      this.prisma.client.payrollImport.findMany({
        where: { companyId },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.client.payrollImport.count({ where: { companyId } }),
    ]);
    return { items, total, page, pageSize };
  }

  async findOne(companyId: string, id: string, extra?: { parseWarnings?: string[] }) {
    const record = await this.prisma.client.payrollImport.findFirst({
      where: { id, companyId },
      include: {
        items: {
          orderBy: { rowNumber: "asc" },
          include: { employee: { select: { id: true, name: true, employeeCode: true, department: true, status: true } } },
        },
      },
    });
    if (!record) throw new NotFoundException("Payroll import not found.");
    return { ...record, parseWarnings: extra?.parseWarnings ?? [] };
  }

  /** Employees offered in the "select manually" dropdown for unmatched rows. */
  async matchCandidates(companyId: string) {
    return this.prisma.client.employee.findMany({
      where: { companyId, deleted: "NONE" },
      select: { id: true, name: true, employeeCode: true, department: true, status: true },
      orderBy: { name: "asc" },
    });
  }

  // ------------------------------------------------------------------
  // Correct before committing
  // ------------------------------------------------------------------

  async updateItem(
    companyId: string, actorId: string, importId: string, itemId: string,
    patch: Partial<{
      employeeId: string; hours: number; grossPay: number; tax: number;
      deductions: number; netPay: number; employerLiability: number; skip: boolean;
      checkDate: string; periodStart: string; periodEnd: string;
    }>,
  ) {
    const parent = await this.prisma.client.payrollImport.findFirst({ where: { id: importId, companyId } });
    if (!parent) throw new NotFoundException("Payroll import not found.");
    if (parent.status !== "REVIEW") {
      throw new BadRequestException("This import has already been processed and can no longer be edited.");
    }

    const item = await this.prisma.client.payrollImportItem.findFirst({ where: { id: itemId, importId } });
    if (!item) throw new NotFoundException("Import row not found.");

    if (patch.skip !== undefined) {
      const updated = await this.prisma.client.payrollImportItem.update({
        where: { id: itemId },
        data: { status: patch.skip ? "SKIPPED" : "VALID" },
      });
      await this.recomputeTotals(importId);
      return updated;
    }

    const merged = {
      employeeId: patch.employeeId ?? item.employeeId,
      hours: patch.hours ?? Number(item.hours),
      grossPay: patch.grossPay ?? Number(item.grossPay),
      tax: patch.tax ?? Number(item.tax),
      deductions: patch.deductions ?? Number(item.deductions),
      netPay: patch.netPay ?? Number(item.netPay),
      employerLiability: patch.employerLiability ?? Number(item.employerLiability),
      checkDate: patch.checkDate ? new Date(patch.checkDate) : item.checkDate,
      periodStart: patch.periodStart ? new Date(patch.periodStart) : item.periodStart,
      periodEnd: patch.periodEnd ? new Date(patch.periodEnd) : item.periodEnd,
    };

    // Re-validate the corrected figures rather than trusting the edit.
    const issues: RowIssue[] = [];
    if (!merged.employeeId) {
      issues.push({ level: "error", field: "name", message: "No employee selected for this row." });
    }
    if (merged.grossPay <= 0) {
      issues.push({ level: "error", field: "grossPay", message: "Gross pay must be greater than zero." });
    }
    const expectedNet = merged.grossPay - merged.tax - merged.deductions;
    if (Math.abs(expectedNet - merged.netPay) > CALC_TOLERANCE) {
      issues.push({
        level: "warning", field: "netPay",
        message: `Net pay is ${fmt(merged.netPay)} but gross minus tax and deductions is ${fmt(expectedNet)}.`,
      });
    }
    const periodError = merged.periodStart && merged.periodEnd
      ? payPeriodError(merged.periodStart, merged.periodEnd) : null;
    if (periodError) issues.push({ level: "error", field: "period", message: periodError });

    const status = issues.some((i) => i.level === "error") ? "ERROR" : issues.length ? "WARNING" : "VALID";

    const updated = await this.prisma.client.payrollImportItem.update({
      where: { id: itemId },
      data: {
        ...merged,
        totalExpense: merged.grossPay + merged.employerLiability,
        matchMethod: patch.employeeId ? "manual" : item.matchMethod,
        matchConfidence: patch.employeeId ? "exact" : item.matchConfidence,
        status,
        issues: issues as any,
        wasEdited: true,
      },
    });

    await this.recomputeTotals(importId);
    return updated;
  }

  private async recomputeTotals(importId: string) {
    const items = await this.prisma.client.payrollImportItem.findMany({ where: { importId } });
    const counted = items.filter((i) => i.status !== "SKIPPED");

    await this.prisma.client.payrollImport.update({
      where: { id: importId },
      data: {
        validRows: items.filter((i) => i.status === "VALID").length,
        warningRows: items.filter((i) => i.status === "WARNING").length,
        errorRows: items.filter((i) => i.status === "ERROR").length,
        totalGross: counted.reduce((s, i) => s + Number(i.grossPay), 0),
        totalTax: counted.reduce((s, i) => s + Number(i.tax), 0),
        totalDeductions: counted.reduce((s, i) => s + Number(i.deductions), 0),
        totalNet: counted.reduce((s, i) => s + Number(i.netPay), 0),
        totalEmployerLiability: counted.reduce((s, i) => s + Number(i.employerLiability), 0),
        totalExpense: counted.reduce((s, i) => s + Number(i.totalExpense), 0),
      },
    });
  }

  // ------------------------------------------------------------------
  // Commit
  // ------------------------------------------------------------------

  async commit(companyId: string, actorId: string, importId: string) {
    const record = await this.prisma.client.payrollImport.findFirst({
      where: { id: importId, companyId },
      include: { items: { include: { employee: true } } },
    });
    if (!record) throw new NotFoundException("Payroll import not found.");
    if (record.status === "COMMITTED") {
      throw new BadRequestException("This import has already been committed.");
    }
    if (record.status !== "REVIEW") {
      throw new BadRequestException(`This import is ${record.status.toLowerCase()} and cannot be committed.`);
    }

    const importable = record.items.filter((i) => i.status === "VALID" || i.status === "WARNING");
    if (importable.length === 0) {
      throw new BadRequestException("No rows are ready to import. Resolve the errors first.");
    }

    const blocked = record.items.filter((i) => i.status === "ERROR");
    if (blocked.length > 0) {
      throw new BadRequestException(
        `${blocked.length} row(s) still have errors. Fix or skip them before importing.`,
      );
    }

    // One transaction: a failure part-way leaves no payroll behind at all.
    const created = await this.prisma.client.$transaction(async (tx) => {
      const ids: string[] = [];

      for (const item of importable) {
        if (!item.employeeId || !item.employee) {
          throw new BadRequestException(`Row ${item.rowNumber} has no employee assigned.`);
        }

        const hours = Number(item.hours);
        const gross = Number(item.grossPay);
        // The file gives totals, not an hourly rate; derive one so the record
        // is consistent with manually entered payroll.
        const rate = hours > 0 ? Math.round((gross / hours) * 100) / 100 : gross;
        // A file total above gross + liability is other employer-paid cost.
        // One below it was already flagged at review; the formula wins.
        const liability = Number(item.employerLiability);
        const otherEmployerCosts = Math.max(0, cents(Number(item.totalExpense) - gross - liability));

        // Rows can carry their own check date, so the pay month comes from
        // this item's date, not the batch's. Month/year use UTC getters
        // since the date is stored as UTC midnight — local getters would
        // roll the month back a day early in timezones ahead of UTC.
        const itemCheckDate = item.checkDate ?? record.checkDate;
        const mm = String(itemCheckDate.getUTCMonth() + 1).padStart(2, "0");
        const yy = String(itemCheckDate.getUTCFullYear()).slice(-2);

        // Payroll IDs encode the pay month, e.g. PR-0826. A second row for
        // the same employee in the same month (a correction, or a duplicate
        // the file itself repeats) gets a -2, -3, ... suffix instead of
        // colliding — checked against rows already committed earlier in this
        // same transaction, since the DB query sees this transaction's own
        // prior inserts.
        const codeBase = `PR-${mm}${yy}`;
        const existingCodes = await tx.payrollRecord.findMany({
          where: { employeeId: item.employeeId, payrollCode: { startsWith: codeBase } },
          select: { payrollCode: true },
        });
        const highestSuffix = existingCodes.reduce((max, r) => {
          const suffix = r.payrollCode.slice(codeBase.length);
          const n = suffix === "" ? 1 : /^-(\d+)$/.test(suffix) ? Number(suffix.slice(1)) : 1;
          return Math.max(max, n);
        }, 0);
        const payrollCode = highestSuffix === 0 ? codeBase : `${codeBase}-${highestSuffix + 1}`;

        const payroll = await tx.payrollRecord.create({
          data: {
            payrollCode,
            employeeId: item.employeeId,
            department: item.rawDepartment || item.employee.department,
            periodStart: item.periodStart ?? record.periodStart,
            periodEnd: item.periodEnd ?? record.periodEnd,
            payrollDate: itemCheckDate,
            hours,
            overtimeHours: 0,
            rate,
            bonus: 0,
            commission: 0,
            allowance: 0,
            tax: Number(item.tax),
            insurance: 0,
            retirement: 0,
            otherDeductions: Number(item.deductions),
            employerLiability: liability,
            otherEmployerCosts,
            grossPay: gross,
            netPay: Number(item.netPay),
            payrollExpense: cents(gross + liability + otherEmployerCosts),
            method: paymentMethodFrom(item.rawPaymentDetails),
            checkNumber: checkNumberFrom(item.rawPaymentDetails),
            status: "PENDING", // imported payroll still needs the usual approval
            notes: `Imported from ${record.fileName} (row ${item.rowNumber})`,
          },
        });

        await tx.payrollImportItem.update({
          where: { id: item.id },
          data: { status: "IMPORTED", payrollRecordId: payroll.id },
        });

        ids.push(payroll.id);
      }

      await tx.payrollImport.update({
        where: { id: importId },
        data: { status: "COMMITTED", committedAt: new Date() },
      });

      return ids;
    });

    await this.auditService.log({
      companyId, userId: actorId, action: "Payroll imported", module: "Payroll",
      details: `${created.length} payroll record(s) created from ${record.fileName}`,
    });

    return { created: created.length, payrollRecordIds: created };
  }

  async cancel(companyId: string, actorId: string, importId: string) {
    const record = await this.prisma.client.payrollImport.findFirst({ where: { id: importId, companyId } });
    if (!record) throw new NotFoundException("Payroll import not found.");
    if (record.status === "COMMITTED") {
      throw new BadRequestException("Committed imports cannot be cancelled — delete the payroll records instead.");
    }

    await this.prisma.client.payrollImport.update({
      where: { id: importId },
      data: { status: "CANCELLED" },
    });

    await this.auditService.log({
      companyId, userId: actorId, action: "Payroll import cancelled", module: "Payroll",
      details: record.fileName,
    });

    return { cancelled: true };
  }
}

// ---------------------------------------------------------------------------

const fmt = (n: number) => `$${n.toFixed(2)}`;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

/** "DD" is direct deposit in most payroll exports; a number implies a cheque. */
function paymentMethodFrom(details: string | null): PaymentMethod {
  const v = (details ?? "").trim().toLowerCase();
  if (!v) return "BANK_TRANSFER";
  if (/^dd$|direct\s*deposit|ach|eft/.test(v)) return "BANK_TRANSFER";
  if (/check|cheque|chk|^\d+$/.test(v)) return "CHECK";
  if (/cash/.test(v)) return "CASH";
  return "BANK_TRANSFER";
}

function checkNumberFrom(details: string | null): string | null {
  const v = (details ?? "").trim();
  return /^\d+$/.test(v) ? v : null;
}

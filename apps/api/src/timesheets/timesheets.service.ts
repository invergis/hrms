import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PeriodTimesheet, PeriodTimesheetStatus, Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { DraftResult, VendorInvoicesService } from "../vendor-invoices/vendor-invoices.service";
import { ListTimesheetsQuery, UpsertTimesheetDto } from "./dto/timesheet.dto";
import { MonthPeriod, labelFor, monthOf, monthPeriods, parseMonth, periodFor } from "./timesheet-period";
import { PersonKind, Totals, sumTotals, totalsFor } from "./timesheet.calc";
import {
  assertUnlocked, canOverride, enforceJoiningRule, isBeforeJoining, periodViolation, UNAVAILABLE_LABEL,
} from "./joining-date";

const PERSON_INCLUDE = {
  employee: { select: { id: true, name: true, initials: true, employeeCode: true, department: true, startDate: true } },
  consultant: { select: { id: true, name: true, initials: true, consultantCode: true, employerName: true, startDate: true } },
  invoiceLine: { select: { invoice: { select: { id: true, invoiceNumber: true, status: true } } } },
} satisfies Prisma.PeriodTimesheetInclude;

type TimesheetWithPerson = Prisma.PeriodTimesheetGetPayload<{ include: typeof PERSON_INCLUDE }>;

export interface Person {
  type: PersonKind;
  id: string;
  name: string;
  initials: string;
  code: string;
  /** "2026-10-15", read live from the person's record. The screens lock periods from it. */
  joinDate: string | null;
}

/** Statuses that can still be changed by the person entering hours. */
const EDITABLE: PeriodTimesheetStatus[] = ["DRAFT", "REJECTED"];
/** Statuses an approver can approve — mirrors payroll, which approves drafts too. */
const APPROVABLE: PeriodTimesheetStatus[] = ["DRAFT", "SUBMITTED"];

/** Trims and collapses whitespace, so "Acme  Corp " and "Acme Corp" are one vendor. */
const cleanVendor = (v: string) => v.trim().replace(/\s+/g, " ");

const iso = (d: Date) => d.toISOString().slice(0, 10);

const personOf = (t: TimesheetWithPerson): Person =>
  t.employee
    ? { type: "W2", id: t.employee.id, name: t.employee.name, initials: t.employee.initials, code: t.employee.employeeCode, joinDate: isoDay(t.employee.startDate) }
    : { type: "C2C", id: t.consultant!.id, name: t.consultant!.name, initials: t.consultant!.initials, code: t.consultant!.consultantCode, joinDate: isoDay(t.consultant!.startDate) };

const joinDateOf = (t: TimesheetWithPerson) => (t.employee ?? t.consultant)?.startDate;

const personKey = (p: Pick<Person, "type" | "id">) => `${p.type}:${p.id}`;

/** Every Decimal is Number()-ed here, once, before any arithmetic. */
const figuresOf = (t: PeriodTimesheet) => ({
  regularHours: Number(t.regularHours),
  overtimeHours: Number(t.overtimeHours),
  ptoHours: Number(t.ptoHours),
  holidayHours: Number(t.holidayHours),
  billRate: Number(t.billRate),
  payRate: Number(t.payRate),
});

/** "2026-10-15" for a date's UTC calendar day, or null. */
const isoDay = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

/** Regular, PTO and holiday hours: the ones that need a working day. */
const workdayHours = (h: { regularHours: unknown; ptoHours: unknown; holidayHours: unknown }) =>
  Number(h.regularHours) + Number(h.ptoHours) + Number(h.holidayHours);

@Injectable()
export class TimesheetsService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
    private vendorInvoices: VendorInvoicesService,
  ) {}

  // ---------------------------------------------------------------- reads

  /** Flat list of timesheets for a month (or all time when no month is given). */
  async list(companyId: string, q: ListTimesheetsQuery) {
    const otMultiplier = await this.overtimeMultiplier(companyId);
    const rows = await this.prisma.client.periodTimesheet.findMany({
      where: this.where(companyId, q),
      include: PERSON_INCLUDE,
      orderBy: [{ periodStart: "desc" }, { createdAt: "desc" }],
      take: 2000,
    });
    const items = rows
      .map((t) => this.present(t, otMultiplier))
      .sort((a, b) => b.periodStart.localeCompare(a.periodStart) || a.person.name.localeCompare(b.person.name));
    return { items, totals: sumTotals(items.map((i) => i.totals)) };
  }

  /**
   * Monthly grid: one row per person, a cell for the month, and a month
   * total. Every active person gets a row even with nothing entered, so a
   * missing submission shows as an empty cell. When a vendor, status or billing filter
   * is set, only people with matching timesheets are listed.
   */
  async grid(companyId: string, q: ListTimesheetsQuery) {
    if (q.month && !parseMonth(q.month)) throw new BadRequestException("Month must look like 2026-10.");
    const month = q.month || monthOf(new Date());
    const { label, periods } = monthPeriods(month);
    const otMultiplier = await this.overtimeMultiplier(companyId);

    const [timesheets, people] = await Promise.all([
      this.prisma.client.periodTimesheet.findMany({
        where: this.where(companyId, { ...q, month }),
        include: PERSON_INCLUDE,
      }),
      q.vendor || q.status || q.billing ? Promise.resolve([] as Person[]) : this.activePeople(companyId, q.personType, q.search),
    ]);

    type Cell = { periodStart: string; timesheets: ReturnType<TimesheetsService["present"]>[]; totals: Totals };
    type Row = { person: Person; cells: Cell[]; totals: Totals; active: boolean };
    const rows = new Map<string, Row>();
    const newRow = (person: Person, active: boolean): Row => ({
      person, active,
      cells: periods.map((p) => ({ periodStart: iso(p.periodStart), timesheets: [], totals: sumTotals([]) })),
      totals: sumTotals([]),
    });

    for (const person of people) rows.set(personKey(person), newRow(person, true));
    for (const t of timesheets) {
      const presented = this.present(t, otMultiplier);
      const key = personKey(presented.person);
      if (!rows.has(key)) rows.set(key, newRow(presented.person, false));
      // Legacy half-month rows fall in the month's single cell too.
      rows.get(key)!.cells[0].timesheets.push(presented);
    }

    const list = [...rows.values()];
    for (const row of list) {
      for (const cell of row.cells) cell.totals = sumTotals(cell.timesheets.map((t) => t.totals));
      row.totals = sumTotals(row.cells.map((c) => c.totals));
    }
    list.sort((a, b) => a.person.type.localeCompare(b.person.type) || a.person.name.localeCompare(b.person.name));

    const today = new Date();
    const missing = periods.map((p, i) => ({
      periodStart: iso(p.periodStart),
      // A period that hasn't started yet isn't "missing" anything.
      // Nor is one that ended before someone joined.
      count: p.periodStart > today ? 0 : list.filter((r) =>
        r.active && r.cells[i].timesheets.length === 0 && !(r.person.joinDate && iso(p.periodEnd) < r.person.joinDate)).length,
    }));

    return {
      month, label,
      periods: periods.map((p) => this.presentPeriod(p)),
      rows: list,
      totals: sumTotals(list.map((r) => r.totals)),
      missing,
    };
  }

  /** People who can have timesheets entered, with the rates and vendor to
   *  pre-fill: C2C from the consultant record; W2 pay rate from the employee's
   *  hourly pay rate (annual salary ÷ 2080 for older records without one),
   *  bill rate from their vendor pay rate (else their most recent timesheet),
   *  and vendor from their most recent timesheet. */
  async people(companyId: string) {
    const [employees, consultants, lastVendors] = await Promise.all([
      this.prisma.client.employee.findMany({
        where: { companyId, status: "ACTIVE", deleted: "NONE" },
        select: { id: true, name: true, initials: true, employeeCode: true, hourlyRate: true, vendorRate: true, annualSalary: true, startDate: true },
        orderBy: { name: "asc" },
      }),
      this.prisma.client.c2CConsultant.findMany({
        where: { companyId, status: "ACTIVE" },
        select: {
          id: true, name: true, initials: true, consultantCode: true, billingRate: true, payRate: true,
          employerName: true, startDate: true, client: { select: { name: true } },
        },
        orderBy: { name: "asc" },
      }),
      // Most recent vendor and bill rate per person, to pre-fill the next period.
      this.prisma.client.periodTimesheet.findMany({
        where: { companyId },
        orderBy: { periodStart: "desc" },
        distinct: ["employeeId", "consultantId"],
        select: { employeeId: true, consultantId: true, vendorName: true, billRate: true },
      }),
    ]);
    const lastFor = (employeeId: string | null, consultantId: string | null) =>
      lastVendors.find((v) => v.employeeId === employeeId && v.consultantId === consultantId);
    const vendorFor = (employeeId: string | null, consultantId: string | null) => lastFor(employeeId, consultantId)?.vendorName;

    return [
      ...employees.map((e) => ({
        type: "W2" as const, id: e.id, name: e.name, initials: e.initials, code: e.employeeCode,
        defaultBillRate: Number(e.vendorRate ?? lastFor(e.id, null)?.billRate ?? 0),
        defaultPayRate: e.hourlyRate != null
          ? Number(e.hourlyRate)
          : Math.round((Number(e.annualSalary) / 2080) * 100) / 100,
        defaultVendor: vendorFor(e.id, null) ?? "",
        employerName: null,
        joinDate: isoDay(e.startDate),
      })),
      ...consultants.map((c) => ({
        type: "C2C" as const, id: c.id, name: c.name, initials: c.initials, code: c.consultantCode,
        defaultBillRate: Number(c.billingRate),
        defaultPayRate: Number(c.payRate),
        defaultVendor: vendorFor(null, c.id) ?? c.client.name,
        employerName: c.employerName,
        joinDate: isoDay(c.startDate),
      })),
    ];
  }

  /** Vendor names already in use, for autocomplete: from timesheets and from
   *  how vendors are recorded on Bench Sales submissions. */
  async vendors(companyId: string) {
    const [fromTimesheets, fromSubmissions, fromVendors] = await Promise.all([
      this.prisma.client.periodTimesheet.findMany({ where: { companyId }, distinct: ["vendorName"], select: { vendorName: true } }),
      this.prisma.client.submission.findMany({
        where: { companyId, vendorName: { not: null } }, distinct: ["vendorName"], select: { vendorName: true },
      }),
      this.prisma.client.vendor.findMany({ where: { companyId }, select: { name: true } }),
    ]);
    const names = new Map<string, string>();
    for (const n of [
      ...fromTimesheets.map((t) => t.vendorName),
      ...fromSubmissions.map((s) => s.vendorName!),
      ...fromVendors.map((v) => v.name),
    ]) {
      const clean = cleanVendor(n ?? "");
      if (clean && !names.has(clean.toLowerCase())) names.set(clean.toLowerCase(), clean);
    }
    return [...names.values()].sort((a, b) => a.localeCompare(b));
  }

  /** Read-only monthly history for a profile's Timesheets tab: monthly
   *  totals, newest first, with each month's periods beneath. */
  async personSummary(companyId: string, personType: PersonKind, personId: string) {
    const otMultiplier = await this.overtimeMultiplier(companyId);
    const rows = await this.prisma.client.periodTimesheet.findMany({
      where: { companyId, ...(personType === "W2" ? { employeeId: personId } : { consultantId: personId }) },
      include: PERSON_INCLUDE,
      orderBy: [{ periodStart: "desc" }, { vendorName: "asc" }],
    });

    const months = new Map<string, ReturnType<TimesheetsService["present"]>[]>();
    for (const t of rows) {
      const m = monthOf(t.periodStart);
      if (!months.has(m)) months.set(m, []);
      months.get(m)!.push(this.present(t, otMultiplier));
    }
    return [...months.entries()].map(([month, timesheets]) => ({
      month,
      label: monthPeriods(month).label,
      totals: sumTotals(timesheets.map((t) => t.totals)),
      timesheets,
    }));
  }

  async get(companyId: string, id: string) {
    const otMultiplier = await this.overtimeMultiplier(companyId);
    return this.present(await this.assertExists(companyId, id), otMultiplier);
  }

  // ---------------------------------------------------------------- writes

  async create(companyId: string, actorId: string, dto: UpsertTimesheetDto, actorRole?: string) {
    const { joiningOverride, ...data } = await this.resolveInput(companyId, dto, actorRole);
    await this.assertNoDuplicate(companyId, data);

    const created = await this.saveUnique(() =>
      this.prisma.client.periodTimesheet.create({
        data: {
          companyId, ...data,
          status: dto.submit ? "SUBMITTED" : "DRAFT",
          submittedAt: dto.submit ? new Date() : null,
        },
        include: PERSON_INCLUDE,
      }),
    );
    await this.log(companyId, actorId, dto.submit ? "Created and submitted" : "Created", this.describe(created));
    if (joiningOverride) await this.log(companyId, actorId, "Joining date override", `${this.describe(created)}: ${joiningOverride}`);
    return this.get(companyId, created.id);
  }

  /** Any timesheet can be edited until it's billed on a sent invoice.
   *  Drafts, rejected and submitted ones are saved as a draft or submitted,
   *  as asked. Approved ones stay approved, and their line on the draft
   *  invoice is rebuilt from the new figures in the same transaction (moving
   *  to another vendor's or month's draft if those changed). */
  async update(companyId: string, actorId: string, id: string, dto: UpsertTimesheetDto, actorRole?: string) {
    const existing = await this.assertExists(companyId, id);
    const invoice = existing.invoiceLine?.invoice;
    if (invoice && invoice.status !== "DRAFT") {
      throw new BadRequestException(
        `This timesheet is billed on invoice ${invoice.invoiceNumber}, which has been sent, so it can't be edited.`,
      );
    }
    const approved = existing.status === "APPROVED";
    const { joiningOverride, ...data } = await this.resolveInput(companyId, { ...dto, submit: dto.submit || approved }, actorRole, existing);
    await this.assertNoDuplicate(companyId, data, id);

    const fields = {
      ...data,
      // Explicitly clear the other person column when switching W2 ↔ C2C.
      employeeId: data.employeeId ?? null,
      consultantId: data.consultantId ?? null,
    };
    let drafts: DraftResult[] = [];
    const updated = approved
      ? await this.vendorInvoices.withNumberingRetryMessage(() =>
          this.prisma.client.$transaction(async (tx) => {
            await this.vendorInvoices.removeFromDraft(tx, id);
            const row = await this.saveUnique(() =>
              tx.periodTimesheet.update({ where: { id }, data: fields, include: PERSON_INCLUDE }),
            );
            drafts = await this.vendorInvoices.draftInvoicesFor(tx, companyId, [id], { createdById: actorId });
            return row;
          }),
        )
      : await this.saveUnique(() =>
          this.prisma.client.periodTimesheet.update({
            where: { id },
            data: {
              ...fields,
              status: dto.submit ? "SUBMITTED" : "DRAFT",
              submittedAt: dto.submit ? new Date() : null,
              ...(dto.submit ? { rejectionReason: null } : {}),
            },
            include: PERSON_INCLUDE,
          }),
        );
    const action = approved ? "Updated approved" : dto.submit ? "Updated and submitted" : "Updated";
    await this.log(companyId, actorId, action, this.describe(updated));
    if (joiningOverride) await this.log(companyId, actorId, "Joining date override", `${this.describe(updated)}: ${joiningOverride}`);
    await this.vendorInvoices.logDrafts(companyId, actorId, drafts, " — after editing an approved timesheet");
    return this.get(companyId, id);
  }

  async remove(companyId: string, actorId: string, id: string, actorRole?: string) {
    const existing = await this.assertExists(companyId, id);
    assertUnlocked(joinDateOf(existing), existing.periodEnd, actorRole);
    if (!EDITABLE.includes(existing.status)) {
      throw new BadRequestException(`Only draft or rejected timesheets can be deleted — this one is ${existing.status.toLowerCase()}.`);
    }
    await this.prisma.client.periodTimesheet.delete({ where: { id } });
    await this.log(companyId, actorId, "Deleted", this.describe(existing));
    return { deleted: true };
  }

  async submit(companyId: string, actorId: string, ids: string[], actorRole?: string) {
    return this.transition(companyId, actorId, ids, actorRole, {
      verb: "submit", action: "Submitted",
      allowed: EDITABLE,
      data: () => ({ status: "SUBMITTED", submittedAt: new Date(), rejectionReason: null }),
    });
  }

  /** Bulk approve, following payroll: approves the drafts and submissions
   *  among the selection, skips the rest, and reports what was skipped.
   *  Approved timesheets go straight onto their vendor's draft invoice for
   *  the month (a new draft if there isn't one), in the same transaction. */
  async approve(companyId: string, actorId: string, ids: string[], actorRole?: string) {
    let drafts: DraftResult[] = [];
    const result = await this.vendorInvoices.withNumberingRetryMessage(() =>
      this.transition(companyId, actorId, ids, actorRole, {
        verb: "approve", action: "Approved",
        allowed: APPROVABLE,
        data: () => ({ status: "APPROVED", approvedAt: new Date(), approvedById: actorId, rejectionReason: null }),
        after: async (tx, approvedIds) => {
          drafts = await this.vendorInvoices.draftInvoicesFor(tx, companyId, approvedIds, { createdById: actorId });
        },
      }),
    );
    await this.vendorInvoices.logDrafts(companyId, actorId, drafts, " — from approved timesheets");
    return {
      ...result,
      invoices: drafts.map((d) => ({ id: d.id, invoiceNumber: d.invoiceNumber, vendorName: d.vendorName, isNew: d.isNew })),
    };
  }

  /** Sends a submitted or approved timesheet back with a reason. If it's on
   *  a draft invoice it comes off it; once the invoice is sent it's locked. */
  async reject(companyId: string, actorId: string, id: string, reason: string, actorRole?: string) {
    const existing = await this.assertExists(companyId, id);
    assertUnlocked(joinDateOf(existing), existing.periodEnd, actorRole);
    if (existing.status !== "SUBMITTED" && existing.status !== "APPROVED") {
      throw new BadRequestException("Only submitted or approved timesheets can be rejected.");
    }
    const invoice = existing.invoiceLine?.invoice;
    if (invoice && invoice.status !== "DRAFT") {
      throw new BadRequestException(
        `This timesheet is billed on invoice ${invoice.invoiceNumber}, which has been sent, so it can't be rejected.`,
      );
    }
    const updated = await this.prisma.client.$transaction(async (tx) => {
      await this.vendorInvoices.removeFromDraft(tx, id);
      return tx.periodTimesheet.update({
        where: { id },
        data: { status: "REJECTED", rejectionReason: reason.trim(), approvedAt: null, approvedById: null },
        include: PERSON_INCLUDE,
      });
    });
    await this.log(
      companyId, actorId, "Rejected",
      `${this.describe(updated)} — ${reason.trim()}${invoice ? ` (removed from draft invoice ${invoice.invoiceNumber})` : ""}`,
    );
    return this.get(companyId, id);
  }

  // ---------------------------------------------------------------- helpers

  private async transition(
    companyId: string, actorId: string, ids: string[], actorRole: string | undefined,
    opts: {
      verb: string; action: string; allowed: PeriodTimesheetStatus[]; data: () => Prisma.PeriodTimesheetUpdateInput;
      /** Extra writes that must land with the status change, given the ids that changed. */
      after?: (tx: Prisma.TransactionClient, ids: string[]) => Promise<void>;
    },
  ) {
    const unique = [...new Set(ids)];
    const records = await this.prisma.client.periodTimesheet.findMany({
      where: { id: { in: unique }, companyId },
      include: PERSON_INCLUDE,
    });
    if (records.length !== unique.length) throw new NotFoundException("One or more timesheets could not be found.");

    const hasHours = (t: PeriodTimesheet) => {
      const f = figuresOf(t);
      return f.regularHours + f.overtimeHours + f.ptoHours + f.holidayHours > 0;
    };
    const isLocked = (r: TimesheetWithPerson) => isBeforeJoining(joinDateOf(r), r.periodEnd);
    const lockedForActor = (r: TimesheetWithPerson) => isLocked(r) && !canOverride(actorRole);
    const eligible = records.filter((r) => opts.allowed.includes(r.status) && hasHours(r) && !lockedForActor(r));
    const skipped = records.filter((r) => !eligible.includes(r));

    if (records.length > 0 && records.every(lockedForActor)) {
      throw new ForbiddenException(`${UNAVAILABLE_LABEL}. Only an Administrator can ${opts.verb} this timesheet.`);
    }
    if (eligible.length === 0) {
      const reason = skipped.every((r) => opts.allowed.includes(r.status))
        ? "none of them have any hours entered"
        : `they are ${[...new Set(skipped.map((r) => r.status.toLowerCase()))].join(" or ")}`;
      throw new BadRequestException(`Nothing to ${opts.verb} — ${reason}.`);
    }

    // One transaction: a bulk approval — and its invoice drafts — either
    // lands completely or not at all.
    await this.prisma.client.$transaction(async (tx) => {
      for (const r of eligible) await tx.periodTimesheet.update({ where: { id: r.id }, data: opts.data() });
      await opts.after?.(tx, eligible.map((r) => r.id));
    });
    await this.log(
      companyId, actorId, opts.action,
      `${eligible.length} timesheet(s): ${eligible.map((r) => this.describe(r)).join("; ")}` +
        (skipped.length ? ` (${skipped.length} skipped)` : ""),
    );
    for (const r of eligible.filter(isLocked)) {
      await this.log(companyId, actorId, "Joining date override", `${this.describe(r)}: ${opts.verb} by Administrator on a locked period`);
    }
    return {
      [opts.verb === "approve" ? "approved" : "submitted"]: eligible.length,
      skipped: skipped.length,
      skippedNames: skipped.map((r) => `${personOf(r).name} (${lockedForActor(r) ? "before joining date" : r.status.toLowerCase()})`),
    };
  }

  /** Validates the person, snaps the date to its month, and
   *  returns the columns to write. */
  private async resolveInput(companyId: string, dto: UpsertTimesheetDto, actorRole?: string, existing?: PeriodTimesheet) {
    let period: MonthPeriod;
    try {
      period = periodFor(dto.periodDate);
    } catch {
      throw new BadRequestException("Choose a valid date within the period.");
    }

    const person = dto.personType === "W2"
      ? await this.prisma.client.employee.findFirst({ where: { id: dto.personId, companyId }, select: { name: true, startDate: true } })
      : await this.prisma.client.c2CConsultant.findFirst({ where: { id: dto.personId, companyId }, select: { name: true, startDate: true } });
    if (!person) throw new NotFoundException(dto.personType === "W2" ? "Employee not found." : "C2C consultant not found.");

    const vendorName = cleanVendor(dto.vendorName);
    if (!vendorName) throw new BadRequestException("Enter the vendor this work is billed to.");

    const hours = {
      regularHours: dto.regularHours,
      overtimeHours: dto.overtimeHours ?? 0,
      ptoHours: dto.ptoHours ?? 0,
      holidayHours: dto.holidayHours ?? 0,
    };
    if (dto.submit && Object.values(hours).every((h) => h <= 0)) {
      throw new BadRequestException("Enter hours before submitting.");
    }

    // A record already on file stays editable as long as the change doesn't
    // make it worse, so history can be kept and tidied without an override.
    // A locked period is the exception: only an override touches it.
    const keepsHistory = !!existing
      && !isBeforeJoining(person.startDate, period.periodEnd)
      && (dto.personType === "W2" ? existing.employeeId : existing.consultantId) === dto.personId
      && iso(existing.periodStart) === iso(period.periodStart)
      && workdayHours(hours) <= workdayHours(existing);
    const joiningOverride = keepsHistory
      ? null
      : enforceJoiningRule(periodViolation(person, period, workdayHours(hours)), actorRole, dto);

    return {
      employeeId: dto.personType === "W2" ? dto.personId : undefined,
      consultantId: dto.personType === "C2C" ? dto.personId : undefined,
      periodStart: period.periodStart,
      periodEnd: period.periodEnd,
      vendorName,
      ...hours,
      billRate: dto.billRate,
      payRate: dto.payRate,
      notes: dto.notes?.trim() || null,
      joiningOverride,
    };
  }

  /** Friendly duplicate check ahead of the database's unique index. */
  private async assertNoDuplicate(
    companyId: string,
    data: { employeeId?: string; consultantId?: string; periodStart: Date; periodEnd: Date; vendorName: string },
    excludeId?: string,
  ) {
    const clash = await this.prisma.client.periodTimesheet.findFirst({
      where: {
        companyId,
        // Any row in the month clashes, including a legacy half-month one.
        periodStart: { gte: data.periodStart, lte: data.periodEnd },
        vendorName: { equals: data.vendorName, mode: "insensitive" },
        ...(data.employeeId ? { employeeId: data.employeeId } : { consultantId: data.consultantId }),
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
    if (clash) throw this.duplicateError(clash.id);
  }

  private duplicateError(existingId?: string) {
    return new ConflictException({
      message: "This person already has a timesheet for this vendor and period. Edit that one instead.",
      existingTimesheetId: existingId,
    });
  }

  /** Runs a write, turning a unique-index race into the same 409 as the pre-check. */
  private async saveUnique<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw this.duplicateError();
      throw e;
    }
  }

  private where(companyId: string, q: ListTimesheetsQuery): Prisma.PeriodTimesheetWhereInput {
    const where: Prisma.PeriodTimesheetWhereInput = { companyId };
    if (q.month) {
      if (!parseMonth(q.month)) throw new BadRequestException("Month must look like 2026-10.");
      const { start, end } = monthPeriods(q.month);
      where.periodStart = { gte: start, lte: end };
    }
    if (q.personType === "W2") where.employeeId = { not: null };
    if (q.personType === "C2C") where.consultantId = { not: null };
    if (q.vendor) where.vendorName = { equals: cleanVendor(q.vendor), mode: "insensitive" };
    if (q.status) where.status = q.status as PeriodTimesheetStatus;
    if (q.billing === "billed") where.invoiceLine = { isNot: null };
    if (q.billing === "unbilled") where.invoiceLine = { is: null };
    if (q.search?.trim()) {
      const s = q.search.trim();
      where.OR = [
        { employee: { OR: [{ name: { contains: s, mode: "insensitive" } }, { employeeCode: { contains: s, mode: "insensitive" } }] } },
        { consultant: { OR: [{ name: { contains: s, mode: "insensitive" } }, { consultantCode: { contains: s, mode: "insensitive" } }] } },
      ];
    }
    return where;
  }

  private async activePeople(companyId: string, personType?: PersonKind, search?: string): Promise<Person[]> {
    const s = search?.trim();
    const [employees, consultants] = await Promise.all([
      personType === "C2C" ? [] : this.prisma.client.employee.findMany({
        where: {
          companyId, status: "ACTIVE", deleted: "NONE",
          ...(s ? { OR: [{ name: { contains: s, mode: "insensitive" } }, { employeeCode: { contains: s, mode: "insensitive" } }] } : {}),
        },
        select: { id: true, name: true, initials: true, employeeCode: true, startDate: true },
      }),
      personType === "W2" ? [] : this.prisma.client.c2CConsultant.findMany({
        where: {
          companyId, status: "ACTIVE",
          ...(s ? { OR: [{ name: { contains: s, mode: "insensitive" } }, { consultantCode: { contains: s, mode: "insensitive" } }] } : {}),
        },
        select: { id: true, name: true, initials: true, consultantCode: true, startDate: true },
      }),
    ]);
    return [
      ...employees.map((e) => ({ type: "W2" as const, id: e.id, name: e.name, initials: e.initials, code: e.employeeCode, joinDate: isoDay(e.startDate) })),
      ...consultants.map((c) => ({ type: "C2C" as const, id: c.id, name: c.name, initials: c.initials, code: c.consultantCode, joinDate: isoDay(c.startDate) })),
    ];
  }

  /** Shapes a timesheet for the API: plain numbers, its period, and derived totals. */
  private present(t: TimesheetWithPerson, otMultiplier: number) {
    const person = personOf(t);
    const figures = figuresOf(t);
    return {
      id: t.id,
      person,
      employerName: t.consultant?.employerName ?? null,
      periodStart: iso(t.periodStart),
      periodEnd: iso(t.periodEnd),
      period: this.presentPeriod({ periodStart: t.periodStart, periodEnd: t.periodEnd, label: labelFor(t.periodStart, t.periodEnd) }),
      vendorName: t.vendorName,
      ...figures,
      status: t.status,
      submittedAt: t.submittedAt,
      approvedAt: t.approvedAt,
      approvedById: t.approvedById,
      rejectionReason: t.rejectionReason,
      notes: t.notes,
      invoice: t.invoiceLine?.invoice ?? null,
      totals: totalsFor(figures, person.type, otMultiplier),
      createdAt: t.createdAt,
      updatedAt: t.updatedAt,
    };
  }

  private presentPeriod(p: Pick<MonthPeriod, "periodStart" | "periodEnd" | "label">) {
    return { periodStart: iso(p.periodStart), periodEnd: iso(p.periodEnd), label: p.label };
  }

  private async overtimeMultiplier(companyId: string) {
    const settings = await this.prisma.client.payrollSettings.findUnique({ where: { companyId }, select: { overtimeRate: true } });
    return settings ? Number(settings.overtimeRate) : 1.5;
  }

  private async assertExists(companyId: string, id: string) {
    const t = await this.prisma.client.periodTimesheet.findFirst({ where: { id, companyId }, include: PERSON_INCLUDE });
    if (!t) throw new NotFoundException("Timesheet not found.");
    return t;
  }

  private describe(t: TimesheetWithPerson) {
    return `${personOf(t).name} · ${labelFor(t.periodStart, t.periodEnd)} · ${t.vendorName}`;
  }

  private log(companyId: string, userId: string, action: string, details: string) {
    return this.auditService.log({ companyId, userId, action, module: "Timesheets", details });
  }
}

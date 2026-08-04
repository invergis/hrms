import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { EncryptionService } from "../common/crypto/encryption.service";
import { UpsertEmployeeDto, DeleteEmployeeDto } from "./dto/employee.dto";
import { DeletionState, Prisma } from "@prisma/client";

export interface ListEmployeesQuery {
  search?: string;
  department?: string;
  status?: string;
  includeDeleted?: boolean;
  sortBy?: "name" | "department" | "startDate" | "profit";
  sortDir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

@Injectable()
export class EmployeesService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
    private encryption: EncryptionService,
  ) {}

  /** Search + department/status filter + sort + pagination — same shape as
   *  the old app's filterEmployees()/renderEmployees(). */
  async list(companyId: string, query: ListEmployeesQuery) {
    const { search, department, status, includeDeleted, sortBy = "name", sortDir = "asc", page = 1, pageSize = 20 } = query;

    const where: Prisma.EmployeeWhereInput = {
      companyId,
      ...(includeDeleted ? {} : { deleted: DeletionState.NONE }),
      ...(department ? { department } : {}),
      ...(status ? { status: status as any } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { department: { contains: search, mode: "insensitive" } },
              { employeeCode: { contains: search, mode: "insensitive" } },
              { email: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const orderBy: Prisma.EmployeeOrderByWithRelationInput =
      sortBy === "department" ? { department: sortDir } : sortBy === "startDate" ? { startDate: sortDir } : { name: sortDir };
    // "profit" sort is computed in-memory below since it's derived from related records, not a column.

    const [total, employees] = await Promise.all([
      this.prisma.client.employee.count({ where }),
      this.prisma.client.employee.findMany({
        where,
        orderBy,
        skip: sortBy === "profit" ? undefined : (page - 1) * pageSize,
        take: sortBy === "profit" ? undefined : pageSize,
        include: { payrollRecords: true, expenseRecords: true, revenueRecords: true },
      }),
    ]);

    let items = employees.map((e) => {
      const payrollCost = e.payrollRecords.reduce((s, p) => s + Number(p.payrollExpense), 0);
      const expenseCost = e.expenseRecords.reduce((s, x) => s + Number(x.amount), 0);
      const revenue = e.revenueRecords.reduce((s, r) => s + Number(r.revenueAmount), 0);
      const profit = revenue - payrollCost - expenseCost;
      const margin = revenue ? (profit / revenue) * 100 : 0;
      const { payrollRecords, expenseRecords, revenueRecords, ssn, ...rest } = e;
      return { ...rest, payrollCost, expenseCost, revenue, profit, margin };
    });

    if (sortBy === "profit") {
      items = items.sort((a, b) => (sortDir === "asc" ? a.profit - b.profit : b.profit - a.profit));
      items = items.slice((page - 1) * pageSize, page * pageSize);
    }

    return { items, total, page, pageSize };
  }

  async findOne(companyId: string, id: string) {
    const employee = await this.prisma.client.employee.findFirst({
      where: { id, companyId },
      include: { payrollRecords: true, expenseRecords: true, revenueRecords: true },
    });
    if (!employee) throw new NotFoundException("Employee not found.");
    const payrollCost = employee.payrollRecords.reduce((s, p) => s + Number(p.payrollExpense), 0);
    const expenseCost = employee.expenseRecords.reduce((s, x) => s + Number(x.amount), 0);
    const revenue = employee.revenueRecords.reduce((s, r) => s + Number(r.revenueAmount), 0);
    const profit = revenue - payrollCost - expenseCost;

    // Never send a full SSN to the client — the UI only ever needs last-4.
    const { ssn, ...rest } = employee;
    return {
      ...rest,
      ssnMasked: this.encryption.mask(ssn),
      payrollCost, expenseCost, revenue, profit,
    };
  }

  async create(companyId: string, actorId: string, dto: UpsertEmployeeDto) {
    const employee = await this.prisma.client.employee.create({
      data: {
        companyId,
        employeeCode: dto.employeeCode,
        name: dto.name,
        initials: initialsOf(dto.name),
        gender: dto.gender,
        dob: dto.dob ? new Date(dto.dob) : null,
        ssn: this.encryption.encrypt(dto.ssn),
        title: dto.title,
        department: dto.department,
        employment: dto.employment,
        email: dto.email,
        phone: dto.phone,
        address: dto.address,
        startDate: new Date(dto.startDate),
        status: dto.status,
        annualSalary: dto.annualSalary,
        visa: dto.visa,
        emergencyContact: dto.emergencyContact,
      },
    });
    await this.auditService.log({ companyId, userId: actorId, action: "Created", module: "Employees", details: `Created employee ${employee.name} (${employee.employeeCode})` });
    return employee;
  }

  async update(companyId: string, actorId: string, id: string, dto: UpsertEmployeeDto) {
    await this.assertExists(companyId, id);
    const employee = await this.prisma.client.employee.update({
      where: { id },
      data: {
        employeeCode: dto.employeeCode,
        name: dto.name,
        initials: initialsOf(dto.name),
        gender: dto.gender,
        dob: dto.dob ? new Date(dto.dob) : null,
        // An empty SSN on update means "leave it alone", not "erase it".
        ...(dto.ssn ? { ssn: this.encryption.encrypt(dto.ssn) } : {}),
        title: dto.title,
        department: dto.department,
        employment: dto.employment,
        email: dto.email,
        phone: dto.phone,
        address: dto.address,
        startDate: new Date(dto.startDate),
        status: dto.status,
        annualSalary: dto.annualSalary,
        visa: dto.visa,
        emergencyContact: dto.emergencyContact,
      },
    });
    await this.auditService.log({ companyId, userId: actorId, action: "Updated", module: "Employees", details: `Updated employee ${employee.name} (${employee.employeeCode})` });
    return employee;
  }

  async relatedRecordCounts(companyId: string, id: string) {
    await this.assertExists(companyId, id);
    const [payroll, expenses, revenue, reports] = await Promise.all([
      this.prisma.client.payrollRecord.count({ where: { employeeId: id } }),
      this.prisma.client.expenseRecord.count({ where: { employeeId: id } }),
      this.prisma.client.revenueRecord.count({ where: { employeeId: id } }),
      this.prisma.client.report.count({ where: { employeeId: id } }),
    ]);
    return { payroll, expenses, revenue, reports, hasRelated: payroll + expenses + revenue + reports > 0 };
  }

  /** Mirrors openEmployeeDeleteDialog()/executeDelete() from the old app:
   *  - soft: mark deleted, keep everything.
   *  - permanent + no related records: hard-delete the row.
   *  - permanent + related records + relatedMode "cascade": delete related
   *    records too, then hard-delete the employee.
   *  - permanent + related records + relatedMode "keep": can't truly remove
   *    the row without orphaning FKs, so it's marked deleted=PERMANENT
   *    (shown as "[Deleted Employee]" in the UI) while data is retained. */
  async delete(companyId: string, actorId: string, id: string, dto: DeleteEmployeeDto) {
    const employee = await this.assertExists(companyId, id);
    const reasonText = dto.reason === "Other" ? dto.reasonOther ?? "Other" : dto.reason;

    if (dto.type === "soft") {
      await this.prisma.client.employee.update({
        where: { id },
        data: { deleted: DeletionState.SOFT, deletionReason: reasonText, deletedAt: new Date() },
      });
      await this.auditService.log({ companyId, userId: actorId, action: "Soft-Deleted", module: "Employees", details: `${employee.name}: ${reasonText}` });
      return { mode: "soft" };
    }

    const counts = await this.relatedRecordCounts(companyId, id);
    if (!counts.hasRelated) {
      await this.prisma.client.employee.delete({ where: { id } });
      await this.auditService.log({ companyId, userId: actorId, action: "Permanently Deleted", module: "Employees", details: `${employee.name}: ${reasonText}` });
      return { mode: "permanent-removed" };
    }

    if (dto.relatedMode === "cascade") {
      await this.prisma.client.$transaction([
        this.prisma.client.payrollRecord.deleteMany({ where: { employeeId: id } }),
        this.prisma.client.expenseRecord.deleteMany({ where: { employeeId: id } }),
        this.prisma.client.revenueRecord.deleteMany({ where: { employeeId: id } }),
        this.prisma.client.report.updateMany({ where: { employeeId: id }, data: { employeeId: null } }),
        this.prisma.client.employee.delete({ where: { id } }),
      ]);
      await this.auditService.log({ companyId, userId: actorId, action: "Permanently Deleted (cascade)", module: "Employees", details: `${employee.name}: ${reasonText}` });
      return { mode: "permanent-removed" };
    }

    // relatedMode === "keep" (or unspecified with related records present)
    await this.prisma.client.employee.update({
      where: { id },
      data: { deleted: DeletionState.PERMANENT, deletionReason: reasonText, deletedAt: new Date() },
    });
    await this.auditService.log({ companyId, userId: actorId, action: "Marked Permanently Deleted (records kept)", module: "Employees", details: `${employee.name}: ${reasonText}` });
    return { mode: "permanent-kept" };
  }

  async bulkDelete(companyId: string, actorId: string, ids: string[], dto: DeleteEmployeeDto) {
    const results = [];
    for (const id of ids) {
      results.push(await this.delete(companyId, actorId, id, dto));
    }
    return results;
  }

  async restore(companyId: string, actorId: string, id: string) {
    const employee = await this.assertExists(companyId, id);
    if (employee.deleted === DeletionState.NONE) throw new BadRequestException("Employee is not deleted.");
    await this.prisma.client.employee.update({
      where: { id },
      data: { deleted: DeletionState.NONE, deletionReason: null, deletedAt: null },
    });
    await this.auditService.log({ companyId, userId: actorId, action: "Restored", module: "Employees", details: employee.name });
    return { restored: true };
  }

  async savePhotoKey(companyId: string, actorId: string, id: string, photoS3Key: string) {
    const employee = await this.assertExists(companyId, id);
    await this.prisma.client.employee.update({ where: { id }, data: { photoS3Key } });
    await this.auditService.log({ companyId, userId: actorId, action: "Updated photo", module: "Employees", details: employee.name });
    return { saved: true };
  }

  private async assertExists(companyId: string, id: string) {
    const employee = await this.prisma.client.employee.findFirst({ where: { id, companyId } });
    if (!employee) throw new NotFoundException("Employee not found.");
    return employee;
  }
}

function initialsOf(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

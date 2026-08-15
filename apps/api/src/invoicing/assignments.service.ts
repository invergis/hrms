import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { UpsertVendorAssignmentDto } from "./dto/invoicing.dto";
import { Prisma } from "@prisma/client";

const EMPLOYEE_SELECT = { id: true, name: true, initials: true, employeeCode: true, hourlyRate: true, status: true };
const VENDOR_SELECT = { id: true, name: true, vendorCode: true, billingCycle: true };

@Injectable()
export class AssignmentsService {
  constructor(private prisma: PrismaService, private auditService: AuditService) {}

  async list(companyId: string, q: { employeeId?: string; vendorId?: string; activeOnly?: boolean }) {
    const where: Prisma.VendorAssignmentWhereInput = {
      companyId,
      ...(q.employeeId ? { employeeId: q.employeeId } : {}),
      ...(q.vendorId ? { vendorId: q.vendorId } : {}),
      ...(q.activeOnly ? { endDate: null } : {}),
    };
    return this.prisma.client.vendorAssignment.findMany({
      where,
      orderBy: { startDate: "desc" },
      include: { employee: { select: EMPLOYEE_SELECT }, vendor: { select: VENDOR_SELECT } },
    });
  }

  async create(companyId: string, actorId: string, dto: UpsertVendorAssignmentDto) {
    await this.assertEmployee(companyId, dto.employeeId);
    await this.assertVendor(companyId, dto.vendorId);
    const assignment = await this.prisma.client.vendorAssignment.create({
      data: {
        companyId,
        employeeId: dto.employeeId,
        vendorId: dto.vendorId,
        startDate: new Date(dto.startDate),
        endDate: dto.endDate ? new Date(dto.endDate) : null,
        notes: dto.notes,
      },
      include: { employee: { select: EMPLOYEE_SELECT }, vendor: { select: VENDOR_SELECT } },
    });
    await this.log(companyId, actorId, "Created", `assignment: ${assignment.employee.name} → ${assignment.vendor.name}`);
    return assignment;
  }

  async update(companyId: string, actorId: string, id: string, dto: Partial<UpsertVendorAssignmentDto>) {
    const existing = await this.assertExists(companyId, id);
    const assignment = await this.prisma.client.vendorAssignment.update({
      where: { id },
      data: {
        ...(dto.startDate ? { startDate: new Date(dto.startDate) } : {}),
        ...(dto.endDate !== undefined ? { endDate: dto.endDate ? new Date(dto.endDate) : null } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
      },
      include: { employee: { select: EMPLOYEE_SELECT }, vendor: { select: VENDOR_SELECT } },
    });
    await this.log(companyId, actorId, "Updated", `assignment ${existing.id}`);
    return assignment;
  }

  /** Closes an active assignment by setting its end date — the usual way to
   *  end a vendor placement rather than deleting the history. */
  async end(companyId: string, actorId: string, id: string, endDate: string) {
    await this.assertExists(companyId, id);
    const assignment = await this.prisma.client.vendorAssignment.update({
      where: { id },
      data: { endDate: new Date(endDate) },
      include: { employee: { select: EMPLOYEE_SELECT }, vendor: { select: VENDOR_SELECT } },
    });
    await this.log(companyId, actorId, "Ended", `assignment: ${assignment.employee.name} → ${assignment.vendor.name}`);
    return assignment;
  }

  async delete(companyId: string, actorId: string, id: string) {
    const existing = await this.assertExists(companyId, id);
    await this.prisma.client.vendorAssignment.delete({ where: { id } });
    await this.log(companyId, actorId, "Deleted", `assignment ${existing.id}`);
    return { deleted: true };
  }

  private async assertExists(companyId: string, id: string) {
    const record = await this.prisma.client.vendorAssignment.findFirst({ where: { id, companyId } });
    if (!record) throw new NotFoundException("Vendor assignment not found.");
    return record;
  }

  private async assertEmployee(companyId: string, employeeId: string) {
    const employee = await this.prisma.client.employee.findFirst({ where: { id: employeeId, companyId } });
    if (!employee) throw new NotFoundException("Employee not found.");
    return employee;
  }

  private async assertVendor(companyId: string, vendorId: string) {
    const vendor = await this.prisma.client.vendor.findFirst({ where: { id: vendorId, companyId } });
    if (!vendor) throw new NotFoundException("Vendor not found.");
    return vendor;
  }

  private log(companyId: string, userId: string, action: string, details: string) {
    return this.auditService.log({ companyId, userId, action, module: "Invoicing", details });
  }
}

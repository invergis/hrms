import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { AppModule as AppModuleEnum } from "@prisma/client";
import {
  CompanySettingsDto, PayrollSettingsDto, ExpenseSettingsDto, RevenueSettingsDto,
  EmailSettingsDto, SmsSettingsDto, SecuritySettingsDto, UpsertRoleDto, RolePermissionDto,
} from "./dto/settings.dto";

@Injectable()
export class SettingsService {
  constructor(private prisma: PrismaService, private auditService: AuditService) {}

  // ---- Company ----
  async getCompany(companyId: string) {
    const company = await this.prisma.client.company.findUnique({ where: { id: companyId } });
    if (!company) throw new NotFoundException("Company not found.");
    return company;
  }

  async updateCompany(companyId: string, actorId: string, dto: CompanySettingsDto) {
    const company = await this.prisma.client.company.update({ where: { id: companyId }, data: dto });
    await this.log(companyId, actorId, "Updated company settings");
    return company;
  }

  // ---- Payroll / Expense / Revenue config ----
  async getPayrollSettings(companyId: string) {
    return this.prisma.client.payrollSettings.findUnique({ where: { companyId } });
  }

  async updatePayrollSettings(companyId: string, actorId: string, dto: PayrollSettingsDto) {
    const result = await this.prisma.client.payrollSettings.upsert({
      where: { companyId },
      update: dto,
      create: { companyId, ...dto },
    });
    await this.log(companyId, actorId, "Updated payroll settings");
    return result;
  }

  async getExpenseSettings(companyId: string) {
    return this.prisma.client.expenseSettings.findUnique({ where: { companyId } });
  }

  async updateExpenseSettings(companyId: string, actorId: string, dto: ExpenseSettingsDto) {
    const result = await this.prisma.client.expenseSettings.upsert({
      where: { companyId },
      update: dto,
      create: { companyId, ...dto },
    });
    await this.log(companyId, actorId, "Updated expense settings");
    return result;
  }

  async getRevenueSettings(companyId: string) {
    return this.prisma.client.revenueSettings.findUnique({ where: { companyId } });
  }

  async updateRevenueSettings(companyId: string, actorId: string, dto: RevenueSettingsDto) {
    const result = await this.prisma.client.revenueSettings.upsert({
      where: { companyId },
      update: dto,
      create: { companyId, ...dto },
    });
    await this.log(companyId, actorId, "Updated revenue settings");
    return result;
  }

  // ---- Email / SMS ----
  async getEmailSettings(companyId: string) {
    return this.prisma.client.emailSettings.findUnique({ where: { companyId } });
  }

  async updateEmailSettings(companyId: string, actorId: string, dto: EmailSettingsDto) {
    const result = await this.prisma.client.emailSettings.upsert({
      where: { companyId },
      update: dto,
      create: { companyId, ...dto },
    });
    await this.log(companyId, actorId, "Updated email settings");
    return result;
  }

  async getSmsSettings(companyId: string) {
    return this.prisma.client.smsSettings.findUnique({ where: { companyId } });
  }

  async updateSmsSettings(companyId: string, actorId: string, dto: SmsSettingsDto) {
    const result = await this.prisma.client.smsSettings.upsert({
      where: { companyId },
      update: dto,
      create: { companyId, ...dto },
    });
    await this.log(companyId, actorId, "Updated SMS settings");
    return result;
  }

  // ---- Notifications ----
  async getNotifications(companyId: string) {
    return this.prisma.client.notificationSetting.findMany({ where: { companyId }, orderBy: { key: "asc" } });
  }

  async toggleNotification(companyId: string, actorId: string, key: string, enabled: boolean) {
    const result = await this.prisma.client.notificationSetting.update({
      where: { companyId_key: { companyId, key } },
      data: { enabled },
    });
    await this.log(companyId, actorId, `${enabled ? "Enabled" : "Disabled"} notification: ${result.label}`);
    return result;
  }

  // ---- Roles & permissions ----
  async getRoles(companyId: string) {
    return this.prisma.client.role.findMany({
      where: { companyId },
      include: { permissions: true, _count: { select: { users: true } } },
      orderBy: { name: "asc" },
    });
  }

  async createRole(companyId: string, actorId: string, dto: UpsertRoleDto) {
    const role = await this.prisma.client.role.create({ data: { companyId, ...dto } });
    // Start with no access; the permission matrix is edited separately.
    await this.prisma.client.rolePermission.createMany({
      data: Object.values(AppModuleEnum).map((module) => ({ roleId: role.id, module, canView: false, canEdit: false, canDelete: false })),
    });
    await this.log(companyId, actorId, `Created role ${role.name}`);
    return role;
  }

  async updateRole(companyId: string, actorId: string, roleId: string, dto: UpsertRoleDto) {
    await this.assertRole(companyId, roleId);
    const role = await this.prisma.client.role.update({ where: { id: roleId }, data: dto });
    await this.log(companyId, actorId, `Updated role ${role.name}`);
    return role;
  }

  async deleteRole(companyId: string, actorId: string, roleId: string) {
    const role = await this.assertRole(companyId, roleId);
    const userCount = await this.prisma.client.user.count({ where: { roleId } });
    if (userCount > 0) {
      throw new NotFoundException(`Cannot delete "${role.name}" — ${userCount} user(s) still assigned to it.`);
    }
    await this.prisma.client.role.delete({ where: { id: roleId } });
    await this.log(companyId, actorId, `Deleted role ${role.name}`);
    return { deleted: true };
  }

  /** Replaces a role's whole permission matrix — the equivalent of saving the
   *  permissions{} grid in the original Settings > Roles & Permissions tab. */
  async updateRolePermissions(companyId: string, actorId: string, roleId: string, permissions: RolePermissionDto[]) {
    const role = await this.assertRole(companyId, roleId);
    await this.prisma.client.$transaction(
      permissions.map((p) =>
        this.prisma.client.rolePermission.upsert({
          where: { roleId_module: { roleId, module: p.module as AppModuleEnum } },
          update: { canView: p.canView, canEdit: p.canEdit, canDelete: p.canDelete },
          create: { roleId, module: p.module as AppModuleEnum, canView: p.canView, canEdit: p.canEdit, canDelete: p.canDelete },
        }),
      ),
    );
    await this.log(companyId, actorId, `Updated permissions for role ${role.name}`);
    return this.prisma.client.rolePermission.findMany({ where: { roleId } });
  }

  // ---- Security ----
  async getSecuritySettings(companyId: string) {
    return this.prisma.client.securitySettings.findUnique({ where: { companyId } });
  }

  async updateSecuritySettings(companyId: string, actorId: string, dto: SecuritySettingsDto) {
    const result = await this.prisma.client.securitySettings.upsert({
      where: { companyId },
      update: { ...dto, ipAllowList: dto.ipAllowList ?? [] },
      create: { companyId, ...dto, ipAllowList: dto.ipAllowList ?? [] },
    });
    await this.log(companyId, actorId, "Updated security settings");
    return result;
  }

  // ---- Backups ----
  async getBackups(companyId: string) {
    const backups = await this.prisma.client.backup.findMany({
      where: { companyId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    // BigInt isn't JSON-serializable — convert before returning.
    return backups.map((b) => ({ ...b, sizeBytes: Number(b.sizeBytes) }));
  }

  /** Records a manual backup entry. Actual database dump + S3 upload is a
   *  background job (BullMQ) wired up at deployment; this creates the record
   *  the Settings tab lists. */
  async createBackup(companyId: string, actorId: string) {
    const backup = await this.prisma.client.backup.create({
      data: {
        companyId,
        backupCode: `BKP-${Date.now().toString().slice(-6)}`,
        type: "MANUAL",
        sizeBytes: BigInt(0),
        s3Key: `backups/${companyId}/${Date.now()}.sql.gz`,
      },
    });
    await this.log(companyId, actorId, `Requested manual backup ${backup.backupCode}`);
    return { ...backup, sizeBytes: Number(backup.sizeBytes) };
  }

  // ---- Logs ----
  async getSystemLogs(companyId: string, level?: string, page = 1, pageSize = 25) {
    const where = { companyId, ...(level ? { level: level as any } : {}) };
    const [total, items] = await Promise.all([
      this.prisma.client.systemLog.count({ where }),
      this.prisma.client.systemLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize }),
    ]);
    return { items, total, page, pageSize };
  }

  async getAuditLogs(companyId: string, module?: string, page = 1, pageSize = 25) {
    const where = { companyId, ...(module ? { module } : {}) };
    const [total, items] = await Promise.all([
      this.prisma.client.auditLog.count({ where }),
      this.prisma.client.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { user: { select: { id: true, name: true } } },
      }),
    ]);
    return { items, total, page, pageSize };
  }

  private async assertRole(companyId: string, roleId: string) {
    const role = await this.prisma.client.role.findFirst({ where: { id: roleId, companyId } });
    if (!role) throw new NotFoundException("Role not found.");
    return role;
  }

  private log(companyId: string, userId: string, details: string) {
    return this.auditService.log({ companyId, userId, action: "Updated", module: "Settings", details });
  }
}

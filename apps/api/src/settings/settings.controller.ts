import { Body, Controller, Delete, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { SettingsService } from "./settings.service";
import { MailService } from "../common/mail/mail.service";
import {
  CompanySettingsDto, PayrollSettingsDto, ExpenseSettingsDto, RevenueSettingsDto,
  EmailSettingsDto, SmsSettingsDto, SecuritySettingsDto, UpsertRoleDto, UpdateRolePermissionsDto,
} from "./dto/settings.dto";
import {
  CreateUserAccountDto, ChangeUserRoleDto, SetUserActiveDto, ResetUserPasswordDto, LinkUserEmployeeDto,
} from "./dto/user-account.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

@ApiTags("settings")
@Controller("settings")
export class SettingsController {
  constructor(private settingsService: SettingsService, private mailService: MailService) {}

  // ---- Company ----
  @Get("company")
  @RequirePermission(AppModule.SETTINGS, "view")
  getCompany(@CurrentUser() user: AuthedUser) {
    return this.settingsService.getCompany(user.companyId);
  }

  @Put("company")
  @RequirePermission(AppModule.SETTINGS, "edit")
  updateCompany(@CurrentUser() user: AuthedUser, @Body() dto: CompanySettingsDto) {
    return this.settingsService.updateCompany(user.companyId, user.id, dto);
  }

  // ---- Payroll / Expense / Revenue ----
  @Get("payroll")
  @RequirePermission(AppModule.SETTINGS, "view")
  getPayroll(@CurrentUser() user: AuthedUser) { return this.settingsService.getPayrollSettings(user.companyId); }

  @Put("payroll")
  @RequirePermission(AppModule.SETTINGS, "edit")
  updatePayroll(@CurrentUser() user: AuthedUser, @Body() dto: PayrollSettingsDto) {
    return this.settingsService.updatePayrollSettings(user.companyId, user.id, dto);
  }

  @Get("expenses")
  @RequirePermission(AppModule.SETTINGS, "view")
  getExpenses(@CurrentUser() user: AuthedUser) { return this.settingsService.getExpenseSettings(user.companyId); }

  @Put("expenses")
  @RequirePermission(AppModule.SETTINGS, "edit")
  updateExpenses(@CurrentUser() user: AuthedUser, @Body() dto: ExpenseSettingsDto) {
    return this.settingsService.updateExpenseSettings(user.companyId, user.id, dto);
  }

  @Get("revenue")
  @RequirePermission(AppModule.SETTINGS, "view")
  getRevenue(@CurrentUser() user: AuthedUser) { return this.settingsService.getRevenueSettings(user.companyId); }

  @Put("revenue")
  @RequirePermission(AppModule.SETTINGS, "edit")
  updateRevenue(@CurrentUser() user: AuthedUser, @Body() dto: RevenueSettingsDto) {
    return this.settingsService.updateRevenueSettings(user.companyId, user.id, dto);
  }

  // ---- Email / SMS ----
  @Get("email")
  @RequirePermission(AppModule.SETTINGS, "view")
  getEmail(@CurrentUser() user: AuthedUser) { return this.settingsService.getEmailSettings(user.companyId); }

  @Put("email")
  @RequirePermission(AppModule.SETTINGS, "edit")
  updateEmail(@CurrentUser() user: AuthedUser, @Body() dto: EmailSettingsDto) {
    return this.settingsService.updateEmailSettings(user.companyId, user.id, dto);
  }

  @Post("email/test")
  @RequirePermission(AppModule.SETTINGS, "edit")
  testEmail(@CurrentUser() user: AuthedUser) {
    return this.mailService.verify(user.companyId);
  }

  @Get("sms")
  @RequirePermission(AppModule.SETTINGS, "view")
  getSms(@CurrentUser() user: AuthedUser) { return this.settingsService.getSmsSettings(user.companyId); }

  @Put("sms")
  @RequirePermission(AppModule.SETTINGS, "edit")
  updateSms(@CurrentUser() user: AuthedUser, @Body() dto: SmsSettingsDto) {
    return this.settingsService.updateSmsSettings(user.companyId, user.id, dto);
  }

  // ---- Notifications ----
  @Get("notifications")
  @RequirePermission(AppModule.SETTINGS, "view")
  getNotifications(@CurrentUser() user: AuthedUser) { return this.settingsService.getNotifications(user.companyId); }

  @Put("notifications/:key")
  @RequirePermission(AppModule.SETTINGS, "edit")
  toggleNotification(@CurrentUser() user: AuthedUser, @Param("key") key: string, @Body("enabled") enabled: boolean) {
    return this.settingsService.toggleNotification(user.companyId, user.id, key, enabled);
  }

  // ---- Roles & permissions ----
  @Get("roles/modules")
  @RequirePermission(AppModule.SETTINGS, "view")
  listModules() {
    // Derived from the Prisma enum, so a new module appears in the permission
    // matrix automatically rather than needing a UI change.
    return Object.values(AppModule).map((key) => ({
      key,
      label: key.split("_").map((w) => w.charAt(0) + w.slice(1).toLowerCase()).join(" "),
    }));
  }

  @Get("roles")
  @RequirePermission(AppModule.SETTINGS, "view")
  getRoles(@CurrentUser() user: AuthedUser) { return this.settingsService.getRoles(user.companyId); }

  @Post("roles")
  @RequirePermission(AppModule.SETTINGS, "edit")
  createRole(@CurrentUser() user: AuthedUser, @Body() dto: UpsertRoleDto) {
    return this.settingsService.createRole(user.companyId, user.id, dto);
  }

  @Put("roles/:id")
  @RequirePermission(AppModule.SETTINGS, "edit")
  updateRole(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpsertRoleDto) {
    return this.settingsService.updateRole(user.companyId, user.id, id, dto);
  }

  @Delete("roles/:id")
  @RequirePermission(AppModule.SETTINGS, "delete")
  deleteRole(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.settingsService.deleteRole(user.companyId, user.id, id);
  }

  @Put("roles/:id/permissions")
  @RequirePermission(AppModule.SETTINGS, "edit")
  updatePermissions(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpdateRolePermissionsDto) {
    return this.settingsService.updateRolePermissions(user.companyId, user.id, id, dto.permissions);
  }

  // ---- User accounts ----
  // Gated on "edit" (not "view") for the whole section, including the list:
  // account emails and last-login are more sensitive than ordinary settings,
  // and onboarding logins is a bundle only a SETTINGS-edit admin should see.
  @Get("users")
  @RequirePermission(AppModule.SETTINGS, "edit")
  listUsers(
    @CurrentUser() user: AuthedUser,
    @Query("search") search?: string,
    @Query("roleId") roleId?: string,
    @Query("status") status?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.settingsService.listUsers(user.companyId, {
      search, roleId, status,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Post("users")
  @RequirePermission(AppModule.SETTINGS, "edit")
  createUser(@CurrentUser() user: AuthedUser, @Body() dto: CreateUserAccountDto) {
    return this.settingsService.createUser(user.companyId, user.id, dto);
  }

  @Put("users/:id/role")
  @RequirePermission(AppModule.SETTINGS, "edit")
  changeUserRole(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: ChangeUserRoleDto) {
    return this.settingsService.changeUserRole(user.companyId, user.id, id, dto.roleId);
  }

  @Post("users/:id/status")
  @RequirePermission(AppModule.SETTINGS, "edit")
  setUserActive(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: SetUserActiveDto) {
    return this.settingsService.setUserActive(user.companyId, user.id, id, dto.isActive);
  }

  @Post("users/:id/reset-password")
  @RequirePermission(AppModule.SETTINGS, "edit")
  resetUserPassword(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: ResetUserPasswordDto) {
    return this.settingsService.resetUserPassword(user.companyId, user.id, id, dto.password);
  }

  @Put("users/:id/employee-link")
  @RequirePermission(AppModule.SETTINGS, "edit")
  linkUserEmployee(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: LinkUserEmployeeDto) {
    return this.settingsService.linkUserEmployee(user.companyId, user.id, id, dto.employeeId);
  }

  // ---- Security ----
  @Get("security")
  @RequirePermission(AppModule.SETTINGS, "view")
  getSecurity(@CurrentUser() user: AuthedUser) { return this.settingsService.getSecuritySettings(user.companyId); }

  @Put("security")
  @RequirePermission(AppModule.SETTINGS, "edit")
  updateSecurity(@CurrentUser() user: AuthedUser, @Body() dto: SecuritySettingsDto) {
    return this.settingsService.updateSecuritySettings(user.companyId, user.id, dto);
  }

  // ---- Backups ----
  @Get("backups")
  @RequirePermission(AppModule.SETTINGS, "view")
  getBackups(@CurrentUser() user: AuthedUser) { return this.settingsService.getBackups(user.companyId); }

  @Post("backups")
  @RequirePermission(AppModule.SETTINGS, "edit")
  createBackup(@CurrentUser() user: AuthedUser) { return this.settingsService.createBackup(user.companyId, user.id); }

  // ---- Logs ----
  @Get("system-logs")
  @RequirePermission(AppModule.SETTINGS, "view")
  getSystemLogs(@CurrentUser() user: AuthedUser, @Query("level") level?: string, @Query("page") page?: string) {
    return this.settingsService.getSystemLogs(user.companyId, level, page ? Number(page) : undefined);
  }

  @Get("audit-logs")
  @RequirePermission(AppModule.SETTINGS, "view")
  getAuditLogs(@CurrentUser() user: AuthedUser, @Query("module") module?: string, @Query("page") page?: string) {
    return this.settingsService.getAuditLogs(user.companyId, module, page ? Number(page) : undefined);
  }
}

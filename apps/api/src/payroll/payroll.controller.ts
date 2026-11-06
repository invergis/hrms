import { Body, Controller, Delete, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { PayrollService } from "./payroll.service";
import { UpsertPayrollDto } from "./dto/payroll.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

@ApiTags("payroll")
@Controller("payroll")
export class PayrollController {
  constructor(private payrollService: PayrollService) {}

  @Get()
  @RequirePermission(AppModule.PAYROLL, "view")
  list(
    @CurrentUser() user: AuthedUser,
    @Query("search") search?: string,
    @Query("department") department?: string,
    @Query("employeeId") employeeId?: string,
    @Query("status") status?: string,
    @Query("method") method?: string,
    @Query("periodStart") periodStart?: string,
    @Query("periodEnd") periodEnd?: string,
    @Query("checkDate") checkDate?: string,
    @Query("sort") sort?: "newest" | "oldest" | "grossHigh" | "netHigh",
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.payrollService.list(user.companyId, {
      search, department, employeeId, status, method, periodStart, periodEnd, checkDate, sort,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get("summary")
  @RequirePermission(AppModule.PAYROLL, "view")
  summary(@CurrentUser() user: AuthedUser) {
    return this.payrollService.summary(user.companyId);
  }

  @Get("periods")
  @RequirePermission(AppModule.PAYROLL, "view")
  periods(@CurrentUser() user: AuthedUser) {
    return this.payrollService.periods(user.companyId);
  }

  @Get("report")
  @RequirePermission(AppModule.PAYROLL, "view")
  report(
    @CurrentUser() user: AuthedUser,
    @Query("groupBy") groupBy?: string,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("employeeId") employeeId?: string,
  ) {
    return this.payrollService.report(user.companyId, { groupBy, from, to, employeeId });
  }

  @Post("employer-liability/pay")
  @RequirePermission(AppModule.PAYROLL, "edit")
  payEmployerLiability(
    @CurrentUser() user: AuthedUser,
    @Body() body: { ids?: string[]; periodStart?: string; periodEnd?: string },
  ) {
    return this.payrollService.payEmployerLiability(user.companyId, user.id, body ?? {});
  }

  @Post("approve")
  @RequirePermission(AppModule.PAYROLL, "edit")
  approve(@CurrentUser() user: AuthedUser, @Body() body: { ids: string[] }) {
    return this.payrollService.approve(user.companyId, user.id, body?.ids ?? []);
  }

  @Get(":id")
  @RequirePermission(AppModule.PAYROLL, "view")
  findOne(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.payrollService.findOne(user.companyId, id);
  }

  @Post()
  @RequirePermission(AppModule.PAYROLL, "edit")
  create(@CurrentUser() user: AuthedUser, @Body() dto: UpsertPayrollDto) {
    return this.payrollService.create(user.companyId, user.id, dto);
  }

  @Put(":id")
  @RequirePermission(AppModule.PAYROLL, "edit")
  update(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpsertPayrollDto) {
    return this.payrollService.update(user.companyId, user.id, id, dto);
  }

  @Post(":id/duplicate")
  @RequirePermission(AppModule.PAYROLL, "edit")
  duplicate(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.payrollService.duplicate(user.companyId, user.id, id);
  }

  @Delete(":id")
  @RequirePermission(AppModule.PAYROLL, "delete")
  delete(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.payrollService.delete(user.companyId, user.id, id);
  }
}

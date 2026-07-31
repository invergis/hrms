import { Body, Controller, Delete, Get, Param, Post, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { ReportsService, REPORT_TYPES } from "./reports.service";
import { UpsertReportDto } from "./dto/report.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

@ApiTags("reports")
@Controller("reports")
export class ReportsController {
  constructor(private reportsService: ReportsService) {}

  @Get()
  @RequirePermission(AppModule.REPORTS, "view")
  list(
    @CurrentUser() user: AuthedUser,
    @Query("search") search?: string,
    @Query("type") type?: string,
    @Query("status") status?: string,
    @Query("sort") sort?: "newest" | "oldest" | "alphabetical",
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.reportsService.list(user.companyId, {
      search, type, status, sort,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get("types")
  @RequirePermission(AppModule.REPORTS, "view")
  types() {
    return REPORT_TYPES;
  }

  @Post("preview")
  @RequirePermission(AppModule.REPORTS, "view")
  preview(@CurrentUser() user: AuthedUser, @Body() dto: UpsertReportDto) {
    return this.reportsService.generate(user.companyId, dto);
  }

  @Get(":id")
  @RequirePermission(AppModule.REPORTS, "view")
  findOne(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.reportsService.findOne(user.companyId, id);
  }

  @Get(":id/export")
  @RequirePermission(AppModule.REPORTS, "view")
  exportCsv(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.reportsService.exportCsv(user.companyId, id);
  }

  @Post()
  @RequirePermission(AppModule.REPORTS, "edit")
  create(@CurrentUser() user: AuthedUser, @Body() dto: UpsertReportDto) {
    return this.reportsService.create(user.companyId, user.id, dto);
  }

  @Delete(":id")
  @RequirePermission(AppModule.REPORTS, "delete")
  delete(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.reportsService.delete(user.companyId, user.id, id);
  }
}

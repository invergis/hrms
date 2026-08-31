import { Body, Controller, Delete, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { C2CConsultantsService } from "./c2c-consultants.service";
import { UpsertC2CConsultantDto } from "./dto/consultant.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

@ApiTags("c2c")
@Controller("c2c/consultants")
export class C2CConsultantsController {
  constructor(private consultants: C2CConsultantsService) {}

  @Get()
  @RequirePermission(AppModule.EMPLOYEES, "view")
  list(
    @CurrentUser() user: AuthedUser,
    @Query("search") search?: string,
    @Query("employerVendorId") employerVendorId?: string,
    @Query("clientId") clientId?: string,
    @Query("project") project?: string,
    @Query("status") status?: string,
    @Query("sortBy") sortBy?: "name" | "startDate" | "profit",
    @Query("sortDir") sortDir?: "asc" | "desc",
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.consultants.list(user.companyId, {
      search, employerVendorId, clientId, project, status, sortBy, sortDir,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get("facets")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  facets(@CurrentUser() user: AuthedUser) {
    return this.consultants.facets(user.companyId);
  }

  @Get(":id")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  findOne(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.consultants.findOne(user.companyId, id);
  }

  @Post()
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  create(@CurrentUser() user: AuthedUser, @Body() dto: UpsertC2CConsultantDto) {
    return this.consultants.create(user.companyId, user.id, dto);
  }

  @Put(":id")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  update(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpsertC2CConsultantDto) {
    return this.consultants.update(user.companyId, user.id, id, dto);
  }

  @Delete(":id")
  @RequirePermission(AppModule.EMPLOYEES, "delete")
  delete(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.consultants.delete(user.companyId, user.id, id);
  }
}

import { Body, Controller, Delete, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { C2CVendorsService } from "./c2c-vendors.service";
import { UpsertC2CVendorDto } from "./dto/vendor.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

@ApiTags("c2c")
@Controller("c2c/vendors")
export class C2CVendorsController {
  constructor(private vendors: C2CVendorsService) {}

  @Get()
  @RequirePermission(AppModule.EMPLOYEES, "view")
  list(
    @CurrentUser() user: AuthedUser,
    @Query("search") search?: string,
    @Query("status") status?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.vendors.list(user.companyId, {
      search, status,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get(":id")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  findOne(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.vendors.findOne(user.companyId, id);
  }

  @Post()
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  create(@CurrentUser() user: AuthedUser, @Body() dto: UpsertC2CVendorDto) {
    return this.vendors.create(user.companyId, user.id, dto);
  }

  @Put(":id")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  update(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpsertC2CVendorDto) {
    return this.vendors.update(user.companyId, user.id, id, dto);
  }

  @Delete(":id")
  @RequirePermission(AppModule.EMPLOYEES, "delete")
  delete(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.vendors.delete(user.companyId, user.id, id);
  }
}

import { Body, Controller, Delete, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { C2CTimesheetsService } from "./c2c-timesheets.service";
import {
  CreateC2CTimesheetDto, CreateC2CTimesheetEntryDto, RejectC2CTimesheetDto, UpdateC2CTimesheetDto, UpdateC2CTimesheetEntryDto,
} from "./dto/timesheet.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string; role: string };

@ApiTags("c2c")
@Controller("c2c/timesheets")
export class C2CTimesheetsController {
  constructor(private timesheets: C2CTimesheetsService) {}

  @Get()
  @RequirePermission(AppModule.EMPLOYEES, "view")
  list(
    @CurrentUser() user: AuthedUser,
    @Query("consultantId") consultantId?: string,
    @Query("clientId") clientId?: string,
    @Query("status") status?: string,
    @Query("periodStart") periodStart?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.timesheets.list(user.companyId, {
      consultantId, clientId, status, periodStart,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get(":id")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  get(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.timesheets.get(user.companyId, id);
  }

  @Post()
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  create(@CurrentUser() user: AuthedUser, @Body() dto: CreateC2CTimesheetDto) {
    return this.timesheets.create(user.companyId, user.id, dto, user.role);
  }

  @Put(":id")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  update(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpdateC2CTimesheetDto) {
    return this.timesheets.update(user.companyId, user.id, id, dto, user.role);
  }

  @Delete(":id")
  @RequirePermission(AppModule.EMPLOYEES, "delete")
  remove(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.timesheets.remove(user.companyId, user.id, id, user.role);
  }

  @Post(":id/submit")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  submit(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.timesheets.submit(user.companyId, user.id, id, user.role);
  }

  @Post(":id/approve")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  approve(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.timesheets.approve(user.companyId, user.id, id, user.role);
  }

  @Post(":id/reject")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  reject(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: RejectC2CTimesheetDto) {
    return this.timesheets.reject(user.companyId, user.id, id, dto, user.role);
  }

  @Post(":id/entries")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  addEntry(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: CreateC2CTimesheetEntryDto) {
    return this.timesheets.addEntry(user.companyId, user.id, id, dto, user.role);
  }

  @Put(":id/entries/:entryId")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  updateEntry(
    @CurrentUser() user: AuthedUser, @Param("id") id: string, @Param("entryId") entryId: string, @Body() dto: UpdateC2CTimesheetEntryDto,
  ) {
    return this.timesheets.updateEntry(user.companyId, user.id, id, entryId, dto, user.role);
  }

  @Delete(":id/entries/:entryId")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  removeEntry(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Param("entryId") entryId: string) {
    return this.timesheets.removeEntry(user.companyId, user.id, id, entryId, user.role);
  }
}

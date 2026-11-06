import { BadRequestException, Body, Controller, Delete, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { TimesheetsService } from "./timesheets.service";
import { ListTimesheetsQuery, RejectTimesheetDto, TimesheetIdsDto, UpsertTimesheetDto } from "./dto/timesheet.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string; role: string };

// Fixed paths (grid, people, vendors, person, submit, approve) are declared
// before `:id` so they can't be swallowed by it.
@ApiTags("timesheets")
@Controller("timesheets")
export class TimesheetsController {
  constructor(private timesheets: TimesheetsService) {}

  @Get()
  @RequirePermission(AppModule.TIMESHEETS, "view")
  list(@CurrentUser() user: AuthedUser, @Query() q: ListTimesheetsQuery) {
    return this.timesheets.list(user.companyId, q);
  }

  @Get("grid")
  @RequirePermission(AppModule.TIMESHEETS, "view")
  grid(@CurrentUser() user: AuthedUser, @Query() q: ListTimesheetsQuery) {
    return this.timesheets.grid(user.companyId, q);
  }

  @Get("people")
  @RequirePermission(AppModule.TIMESHEETS, "view")
  people(@CurrentUser() user: AuthedUser) {
    return this.timesheets.people(user.companyId);
  }

  @Get("vendors")
  @RequirePermission(AppModule.TIMESHEETS, "view")
  vendors(@CurrentUser() user: AuthedUser) {
    return this.timesheets.vendors(user.companyId);
  }

  /** Read-only monthly history for an employee or consultant profile. */
  @Get("person/:type/:id")
  @RequirePermission(AppModule.TIMESHEETS, "view")
  personSummary(@CurrentUser() user: AuthedUser, @Param("type") type: string, @Param("id") id: string) {
    if (type !== "W2" && type !== "C2C") throw new BadRequestException("Person type must be W2 or C2C.");
    return this.timesheets.personSummary(user.companyId, type, id);
  }

  @Post()
  @RequirePermission(AppModule.TIMESHEETS, "edit")
  create(@CurrentUser() user: AuthedUser, @Body() dto: UpsertTimesheetDto) {
    return this.timesheets.create(user.companyId, user.id, dto, user.role);
  }

  @Post("submit")
  @RequirePermission(AppModule.TIMESHEETS, "edit")
  submit(@CurrentUser() user: AuthedUser, @Body() dto: TimesheetIdsDto) {
    return this.timesheets.submit(user.companyId, user.id, dto.ids, user.role);
  }

  @Post("approve")
  @RequirePermission(AppModule.TIMESHEETS, "edit")
  approve(@CurrentUser() user: AuthedUser, @Body() dto: TimesheetIdsDto) {
    return this.timesheets.approve(user.companyId, user.id, dto.ids, user.role);
  }

  @Get(":id")
  @RequirePermission(AppModule.TIMESHEETS, "view")
  get(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.timesheets.get(user.companyId, id);
  }

  @Put(":id")
  @RequirePermission(AppModule.TIMESHEETS, "edit")
  update(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpsertTimesheetDto) {
    return this.timesheets.update(user.companyId, user.id, id, dto, user.role);
  }

  @Post(":id/reject")
  @RequirePermission(AppModule.TIMESHEETS, "edit")
  reject(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: RejectTimesheetDto) {
    return this.timesheets.reject(user.companyId, user.id, id, dto.reason, user.role);
  }

  @Delete(":id")
  @RequirePermission(AppModule.TIMESHEETS, "delete")
  remove(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.timesheets.remove(user.companyId, user.id, id, user.role);
  }
}

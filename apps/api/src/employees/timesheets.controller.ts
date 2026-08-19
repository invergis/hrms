import {
  BadRequestException, Body, Controller, Delete, Get, Param, Post, Put, Query,
  UploadedFile, UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiConsumes, ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { TimesheetsService } from "./timesheets.service";
import {
  CreateTimesheetDto, CreateTimesheetEntryDto, RejectTimesheetDto, UpdateTimesheetDto, UpdateTimesheetEntryDto,
} from "./dto/timesheet.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

const ALLOWED_EXTENSIONS = [".csv", ".xlsx", ".xls"];
const MAX_BYTES = 5 * 1024 * 1024;

@ApiTags("employees")
@Controller("employees/timesheets")
export class TimesheetsController {
  constructor(private timesheets: TimesheetsService) {}

  @Get()
  @RequirePermission(AppModule.EMPLOYEES, "view")
  list(
    @CurrentUser() user: AuthedUser,
    @Query("employeeId") employeeId?: string,
    @Query("vendorId") vendorId?: string,
    @Query("status") status?: string,
    @Query("periodStart") periodStart?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.timesheets.list(user.companyId, {
      employeeId, vendorId, status, periodStart,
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
  create(@CurrentUser() user: AuthedUser, @Body() dto: CreateTimesheetDto) {
    return this.timesheets.create(user.companyId, user.id, dto);
  }

  @Put(":id")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  update(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpdateTimesheetDto) {
    return this.timesheets.update(user.companyId, user.id, id, dto);
  }

  @Delete(":id")
  @RequirePermission(AppModule.EMPLOYEES, "delete")
  remove(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.timesheets.remove(user.companyId, user.id, id);
  }

  @Post(":id/submit")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  submit(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.timesheets.submit(user.companyId, user.id, id);
  }

  @Post(":id/approve")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  approve(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.timesheets.approve(user.companyId, user.id, id);
  }

  @Post(":id/reject")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  reject(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: RejectTimesheetDto) {
    return this.timesheets.reject(user.companyId, user.id, id, dto);
  }

  @Post(":id/entries")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  addEntry(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: CreateTimesheetEntryDto) {
    return this.timesheets.addEntry(user.companyId, user.id, id, dto);
  }

  @Put(":id/entries/:entryId")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  updateEntry(
    @CurrentUser() user: AuthedUser, @Param("id") id: string, @Param("entryId") entryId: string, @Body() dto: UpdateTimesheetEntryDto,
  ) {
    return this.timesheets.updateEntry(user.companyId, user.id, id, entryId, dto);
  }

  @Delete(":id/entries/:entryId")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  removeEntry(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Param("entryId") entryId: string) {
    return this.timesheets.removeEntry(user.companyId, user.id, id, entryId);
  }

  @Post("import")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  @ApiConsumes("multipart/form-data")
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: MAX_BYTES } }))
  async importFile(@CurrentUser() user: AuthedUser, @UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException("No file was uploaded.");
    const ext = file.originalname.slice(file.originalname.lastIndexOf(".")).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      throw new BadRequestException(`Unsupported file type "${ext}". Use CSV or Excel.`);
    }
    return this.timesheets.importFile(user.companyId, user.id, file.buffer);
  }
}

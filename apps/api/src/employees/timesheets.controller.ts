import {
  BadRequestException, Body, Controller, Delete, Get, Param, Post, Put, Query,
  UploadedFile, UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiConsumes, ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { TimesheetsService } from "./timesheets.service";
import { UpsertTimesheetEntryDto } from "./dto/timesheet.dto";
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
    @Query("dateFrom") dateFrom?: string,
    @Query("dateTo") dateTo?: string,
    @Query("unbilledOnly") unbilledOnly?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.timesheets.list(user.companyId, {
      employeeId, vendorId, dateFrom, dateTo, unbilledOnly: unbilledOnly === "true",
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Post()
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  create(@CurrentUser() user: AuthedUser, @Body() dto: UpsertTimesheetEntryDto) {
    return this.timesheets.create(user.companyId, user.id, dto);
  }

  @Put(":id")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  update(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: Partial<UpsertTimesheetEntryDto>) {
    return this.timesheets.update(user.companyId, user.id, id, dto);
  }

  @Delete(":id")
  @RequirePermission(AppModule.EMPLOYEES, "delete")
  delete(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.timesheets.delete(user.companyId, user.id, id);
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

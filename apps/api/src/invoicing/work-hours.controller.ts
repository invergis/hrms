import {
  BadRequestException, Body, Controller, Delete, Get, Param, Post, Put, Query,
  UploadedFile, UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiConsumes, ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { WorkHoursService } from "./work-hours.service";
import { UpsertWorkHourEntryDto } from "./dto/invoicing.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

const ALLOWED_EXTENSIONS = [".csv", ".xlsx", ".xls"];
const MAX_BYTES = 5 * 1024 * 1024;

@ApiTags("invoicing")
@Controller("invoicing/work-hours")
export class WorkHoursController {
  constructor(private workHours: WorkHoursService) {}

  @Get()
  @RequirePermission(AppModule.INVOICING, "view")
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
    return this.workHours.list(user.companyId, {
      employeeId, vendorId, dateFrom, dateTo, unbilledOnly: unbilledOnly === "true",
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Post()
  @RequirePermission(AppModule.INVOICING, "edit")
  create(@CurrentUser() user: AuthedUser, @Body() dto: UpsertWorkHourEntryDto) {
    return this.workHours.create(user.companyId, user.id, dto);
  }

  @Put(":id")
  @RequirePermission(AppModule.INVOICING, "edit")
  update(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: Partial<UpsertWorkHourEntryDto>) {
    return this.workHours.update(user.companyId, user.id, id, dto);
  }

  @Delete(":id")
  @RequirePermission(AppModule.INVOICING, "delete")
  delete(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.workHours.delete(user.companyId, user.id, id);
  }

  @Post("import")
  @RequirePermission(AppModule.INVOICING, "edit")
  @ApiConsumes("multipart/form-data")
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: MAX_BYTES } }))
  async importFile(@CurrentUser() user: AuthedUser, @UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException("No file was uploaded.");
    const ext = file.originalname.slice(file.originalname.lastIndexOf(".")).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      throw new BadRequestException(`Unsupported file type "${ext}". Use CSV or Excel.`);
    }
    return this.workHours.importFile(user.companyId, user.id, file.buffer);
  }
}

import { Body, Controller, Get, Param, Post, Put, Query, Delete } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { EmployeesService } from "./employees.service";
import { PhotoService } from "./photo.service";
import { UpsertEmployeeDto, DeleteEmployeeDto, BulkDeleteEmployeesDto } from "./dto/employee.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

@ApiTags("employees")
@Controller("employees")
export class EmployeesController {
  constructor(private employeesService: EmployeesService, private photoService: PhotoService) {}

  @Get()
  @RequirePermission(AppModule.EMPLOYEES, "view")
  list(
    @CurrentUser() user: AuthedUser,
    @Query("search") search?: string,
    @Query("department") department?: string,
    @Query("status") status?: string,
    @Query("includeDeleted") includeDeleted?: string,
    @Query("sortBy") sortBy?: "name" | "department" | "startDate" | "profit",
    @Query("sortDir") sortDir?: "asc" | "desc",
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.employeesService.list(user.companyId, {
      search,
      department,
      status,
      includeDeleted: includeDeleted === "true",
      sortBy,
      sortDir,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get(":id")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  findOne(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.employeesService.findOne(user.companyId, id);
  }

  @Get(":id/related-counts")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  relatedCounts(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.employeesService.relatedRecordCounts(user.companyId, id);
  }

  @Post()
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  create(@CurrentUser() user: AuthedUser, @Body() dto: UpsertEmployeeDto) {
    return this.employeesService.create(user.companyId, user.id, dto);
  }

  @Put(":id")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  update(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpsertEmployeeDto) {
    return this.employeesService.update(user.companyId, user.id, id, dto);
  }

  @Post(":id/delete")
  @RequirePermission(AppModule.EMPLOYEES, "delete")
  delete(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: DeleteEmployeeDto) {
    return this.employeesService.delete(user.companyId, user.id, id, dto);
  }

  @Post("bulk-delete")
  @RequirePermission(AppModule.EMPLOYEES, "delete")
  bulkDelete(@CurrentUser() user: AuthedUser, @Body() dto: BulkDeleteEmployeesDto) {
    return this.employeesService.bulkDelete(user.companyId, user.id, dto.ids, dto);
  }

  @Post(":id/restore")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  restore(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.employeesService.restore(user.companyId, user.id, id);
  }

  @Post(":id/photo-presign")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  presignPhoto(
    @Param("id") id: string,
    @Body() body: { contentType: string; sizeBytes?: number; fileName?: string },
  ) {
    return this.photoService.presignUpload(id, body.contentType || "image/jpeg", body.sizeBytes ?? 0, body.fileName);
  }

  @Put(":id/photo")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  savePhotoKey(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body("photoS3Key") photoS3Key: string) {
    return this.employeesService.savePhotoKey(user.companyId, user.id, id, photoS3Key);
  }
}

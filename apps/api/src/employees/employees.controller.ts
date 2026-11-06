import { Body, Controller, Get, Param, Post, Put, Query, Delete } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { EmployeesService } from "./employees.service";
import { StorageService } from "../common/storage/storage.service";
import { UpsertEmployeeDto, DeleteEmployeeDto, BulkDeleteEmployeesDto } from "./dto/employee.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

@ApiTags("employees")
@Controller("employees")
export class EmployeesController {
  constructor(private employeesService: EmployeesService, private storage: StorageService) {}

  @Get()
  @RequirePermission(AppModule.EMPLOYEES, "view")
  list(
    @CurrentUser() user: AuthedUser,
    @Query("search") search?: string,
    @Query("department") department?: string,
    @Query("employment") employment?: string,
    @Query("status") status?: string,
    @Query("includeDeleted") includeDeleted?: string,
    @Query("sortBy") sortBy?: "name" | "title" | "department" | "startDate" | "profit",
    @Query("sortDir") sortDir?: "asc" | "desc",
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.employeesService.list(user.companyId, {
      search,
      department,
      employment,
      status,
      includeDeleted: includeDeleted === "true",
      sortBy,
      sortDir,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get("summary")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  summary(@CurrentUser() user: AuthedUser) {
    return this.employeesService.summary(user.companyId);
  }

  @Get(":id")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  findOne(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.employeesService.findOne(user.companyId, id);
  }

  @Get(":id/cash-surplus")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  cashSurplus(
    @CurrentUser() user: { companyId: string },
    @Param("id") id: string,
    @Query("from") from?: string,
    @Query("to") to?: string,
  ) {
    return this.employeesService.cashSurplus(user.companyId, id, { from, to });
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

  @Get(":id/documents")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  listDocuments(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.employeesService.listDocuments(user.companyId, id);
  }

  @Post(":id/documents/presign")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  presignDocument(
    @Param("id") id: string,
    @Body() body: { fileName: string; contentType: string; sizeBytes: number },
  ) {
    return this.storage.presignUpload({
      folder: `employee-documents/${id}`,
      fileName: body.fileName,
      contentType: body.contentType,
      sizeBytes: body.sizeBytes,
      kind: "document",
    });
  }

  @Post(":id/documents")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  addDocument(
    @CurrentUser() user: AuthedUser,
    @Param("id") id: string,
    @Body() body: { docType: string; fileName: string; s3Key: string; sizeBytes?: number },
  ) {
    return this.employeesService.addDocument(user.companyId, user.id, id, body);
  }

  @Put(":id/documents/:docId/status")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  setDocumentStatus(
    @CurrentUser() user: AuthedUser,
    @Param("id") id: string,
    @Param("docId") docId: string,
    @Body() body: { status: string },
  ) {
    return this.employeesService.setDocumentStatus(user.companyId, user.id, id, docId, body.status);
  }

  @Get(":id/documents/:docId/download")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  async downloadDocument(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Param("docId") docId: string) {
    const doc = await this.employeesService.findDocument(user.companyId, id, docId);
    return this.storage.presignDownload(doc.s3Key, doc.fileName);
  }

  @Delete(":id/documents/:docId")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  deleteDocument(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Param("docId") docId: string) {
    return this.employeesService.deleteDocument(user.companyId, user.id, id, docId);
  }

  @Get(":id/activity")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  listActivity(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.employeesService.listActivity(user.companyId, id);
  }

  @Post(":id/restore")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  restore(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.employeesService.restore(user.companyId, user.id, id);
  }

}

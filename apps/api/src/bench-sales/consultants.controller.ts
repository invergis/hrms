import { Body, Controller, Delete, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { ConsultantsService } from "./consultants.service";
import { StorageService } from "../common/storage/storage.service";
import { UpsertConsultantDto, BulkImportConsultantsDto } from "./dto/consultant.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

@ApiTags("bench-sales")
@Controller("bench-sales/consultants")
export class ConsultantsController {
  constructor(private consultants: ConsultantsService, private storage: StorageService) {}

  @Get()
  @RequirePermission(AppModule.BENCH_SALES, "view")
  list(
    @CurrentUser() user: AuthedUser,
    @Query("search") search?: string,
    @Query("marketingStatus") marketingStatus?: string,
    @Query("visaType") visaType?: string,
    @Query("primarySkill") primarySkill?: string,
    @Query("skill") skill?: string,
    @Query("location") location?: string,
    @Query("recruiterId") recruiterId?: string,
    @Query("accountManagerId") accountManagerId?: string,
    @Query("availableOnly") availableOnly?: string,
    @Query("visaExpiringDays") visaExpiringDays?: string,
    @Query("benchAgingBucket") benchAgingBucket?: "0-30" | "31-60" | "61-90" | "90+",
    @Query("minExperience") minExperience?: string,
    @Query("includeArchived") includeArchived?: string,
    @Query("sortBy") sortBy?: "name" | "benchSince" | "availableFrom" | "experience" | "updatedAt",
    @Query("sortDir") sortDir?: "asc" | "desc",
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.consultants.list(user.companyId, {
      search, marketingStatus, visaType, primarySkill, skill, location,
      recruiterId, accountManagerId, benchAgingBucket, sortBy, sortDir,
      availableOnly: availableOnly === "true",
      includeArchived: includeArchived === "true",
      visaExpiringDays: visaExpiringDays ? Number(visaExpiringDays) : undefined,
      minExperience: minExperience ? Number(minExperience) : undefined,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get("summary")
  @RequirePermission(AppModule.BENCH_SALES, "view")
  summary(@CurrentUser() user: AuthedUser) {
    return this.consultants.summary(user.companyId);
  }

  @Get("facets")
  @RequirePermission(AppModule.BENCH_SALES, "view")
  facets(@CurrentUser() user: AuthedUser) {
    return this.consultants.facets(user.companyId);
  }

  @Get(":id")
  @RequirePermission(AppModule.BENCH_SALES, "view")
  findOne(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.consultants.findOne(user.companyId, id);
  }

  @Post()
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  create(@CurrentUser() user: AuthedUser, @Body() dto: UpsertConsultantDto) {
    return this.consultants.create(user.companyId, user.id, dto);
  }

  @Post("bulk-import")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  bulkImport(@CurrentUser() user: AuthedUser, @Body() dto: BulkImportConsultantsDto) {
    return this.consultants.bulkImport(user.companyId, user.id, dto.consultants);
  }

  @Put(":id")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  update(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpsertConsultantDto) {
    return this.consultants.update(user.companyId, user.id, id, dto);
  }

  @Post(":id/status")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  setStatus(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() body: { marketingStatus: string; note?: string }) {
    return this.consultants.setStatus(user.companyId, user.id, id, body.marketingStatus, body.note);
  }

  @Post(":id/archive")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  archive(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() body: { archived: boolean }) {
    return this.consultants.archive(user.companyId, user.id, id, body.archived);
  }

  @Post(":id/documents/presign")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  presignDocument(
    @Param("id") id: string,
    @Body() body: { fileName: string; contentType: string; sizeBytes: number },
  ) {
    return this.storage.presignUpload({
      folder: `consultant-documents/${id}`,
      fileName: body.fileName,
      contentType: body.contentType,
      sizeBytes: body.sizeBytes,
      kind: "document",
    });
  }

  @Get(":id/documents/:docId/download")
  @RequirePermission(AppModule.BENCH_SALES, "view")
  async downloadDocument(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Param("docId") docId: string) {
    const doc = await this.consultants.findDocument(user.companyId, id, docId);
    return this.storage.presignDownload(doc.s3Key, doc.fileName);
  }

  @Post(":id/documents")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  addDocument(
    @CurrentUser() user: AuthedUser,
    @Param("id") id: string,
    @Body() body: { docType: string; fileName: string; s3Key: string; sizeBytes?: number },
  ) {
    return this.consultants.addDocument(user.companyId, user.id, id, body);
  }

  @Delete(":id/documents/:docId")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  deleteDocument(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Param("docId") docId: string) {
    return this.consultants.deleteDocument(user.companyId, user.id, id, docId);
  }

  @Delete(":id")
  @RequirePermission(AppModule.BENCH_SALES, "delete")
  remove(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.consultants.remove(user.companyId, user.id, id);
  }
}

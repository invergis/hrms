import {
  Body, Controller, Delete, Get, Param, Post, Put, Query,
  UploadedFile, UseInterceptors, BadRequestException,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { Res } from "@nestjs/common";
import type { Response } from "express";
import { ApiTags, ApiConsumes } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { PayrollImportService } from "./payroll-import.service";
import { CurrentUser } from "../../auth/decorators/current-user.decorator";
import { RequirePermission } from "../../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string; email: string; name?: string };

const ALLOWED_EXTENSIONS = [".xlsx", ".xls", ".csv"];
const MAX_BYTES = 10 * 1024 * 1024;

@ApiTags("payroll-import")
@Controller("payroll/imports")
export class PayrollImportController {
  constructor(private importService: PayrollImportService) {}

  @Get()
  @RequirePermission(AppModule.PAYROLL, "view")
  list(
    @CurrentUser() user: AuthedUser,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.importService.list(user.companyId, page ? Number(page) : 1, pageSize ? Number(pageSize) : 20);
  }

  @Get("employees")
  @RequirePermission(AppModule.PAYROLL, "view")
  employees(@CurrentUser() user: AuthedUser) {
    return this.importService.matchCandidates(user.companyId);
  }

  @Get("template")
  @RequirePermission(AppModule.PAYROLL, "view")
  template(@Res() res: Response) {
    const csv = this.importService.buildTemplateCsv();
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="payroll-import-template.csv"');
    res.send(csv);
  }

  @Get(":id")
  @RequirePermission(AppModule.PAYROLL, "view")
  findOne(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.importService.findOne(user.companyId, id);
  }

  @Post()
  @RequirePermission(AppModule.PAYROLL, "edit")
  @ApiConsumes("multipart/form-data")
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: MAX_BYTES } }))
  async upload(
    @CurrentUser() user: AuthedUser,
    @UploadedFile() file: Express.Multer.File,
    @Body() body: { periodStart?: string; periodEnd?: string },
  ) {
    if (!file) throw new BadRequestException("No file was uploaded.");

    // Extension check on top of the size limit — the parser will reject
    // anything it can't read, but failing early gives a clearer message.
    const ext = file.originalname.slice(file.originalname.lastIndexOf(".")).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      throw new BadRequestException(
        `Unsupported file type "${ext}". Upload an .xlsx, .xls or .csv file.`,
      );
    }

    return this.importService.upload(
      user.companyId, user.id, user.name ?? user.email, file, body ?? {},
    );
  }

  @Put(":id/items/:itemId")
  @RequirePermission(AppModule.PAYROLL, "edit")
  updateItem(
    @CurrentUser() user: AuthedUser,
    @Param("id") id: string,
    @Param("itemId") itemId: string,
    @Body() body: Record<string, any>,
  ) {
    return this.importService.updateItem(user.companyId, user.id, id, itemId, body);
  }

  @Post(":id/commit")
  @RequirePermission(AppModule.PAYROLL, "edit")
  commit(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.importService.commit(user.companyId, user.id, id);
  }

  @Delete(":id")
  @RequirePermission(AppModule.PAYROLL, "edit")
  cancel(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.importService.cancel(user.companyId, user.id, id);
  }
}

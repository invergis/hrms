import { Body, Controller, Delete, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { C2CInvoicesService } from "./c2c-invoices.service";
import { GenerateC2CInvoiceDto, UpdateC2CInvoiceDto } from "./dto/invoice.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

@ApiTags("c2c")
@Controller("c2c/invoices")
export class C2CInvoicesController {
  constructor(private invoices: C2CInvoicesService) {}

  @Get()
  @RequirePermission(AppModule.EMPLOYEES, "view")
  list(
    @CurrentUser() user: AuthedUser,
    @Query("clientId") clientId?: string,
    @Query("status") status?: string,
    @Query("periodStart") periodStart?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.invoices.list(user.companyId, {
      clientId, status, periodStart,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get("consultant/:consultantId")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  historyByConsultant(@CurrentUser() user: AuthedUser, @Param("consultantId") consultantId: string) {
    return this.invoices.historyByConsultant(user.companyId, consultantId);
  }

  @Get("client/:clientId")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  historyByClient(@CurrentUser() user: AuthedUser, @Param("clientId") clientId: string) {
    return this.invoices.historyByClient(user.companyId, clientId);
  }

  @Get(":id")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  findOne(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.invoices.findOne(user.companyId, id);
  }

  @Post("generate")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  generate(@CurrentUser() user: AuthedUser, @Body() dto: GenerateC2CInvoiceDto) {
    return this.invoices.generate(user.companyId, user.id, dto);
  }

  @Put(":id")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  update(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpdateC2CInvoiceDto) {
    return this.invoices.update(user.companyId, user.id, id, dto);
  }

  @Delete(":id")
  @RequirePermission(AppModule.EMPLOYEES, "delete")
  delete(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.invoices.delete(user.companyId, user.id, id);
  }
}

import { Body, Controller, Delete, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { InvoicesService } from "./invoices.service";
import { GenerateInvoiceDto, UpdateInvoiceDto } from "./dto/invoicing.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

@ApiTags("invoicing")
@Controller("invoicing/invoices")
export class InvoicesController {
  constructor(private invoices: InvoicesService) {}

  @Get()
  @RequirePermission(AppModule.INVOICING, "view")
  list(
    @CurrentUser() user: AuthedUser,
    @Query("vendorId") vendorId?: string,
    @Query("status") status?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.invoices.list(user.companyId, {
      vendorId, status,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get("employee/:employeeId")
  @RequirePermission(AppModule.INVOICING, "view")
  historyByEmployee(@CurrentUser() user: AuthedUser, @Param("employeeId") employeeId: string) {
    return this.invoices.historyByEmployee(user.companyId, employeeId);
  }

  @Get("vendor/:vendorId")
  @RequirePermission(AppModule.INVOICING, "view")
  historyByVendor(@CurrentUser() user: AuthedUser, @Param("vendorId") vendorId: string) {
    return this.invoices.historyByVendor(user.companyId, vendorId);
  }

  @Get(":id")
  @RequirePermission(AppModule.INVOICING, "view")
  findOne(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.invoices.findOne(user.companyId, id);
  }

  @Post("generate")
  @RequirePermission(AppModule.INVOICING, "edit")
  generate(@CurrentUser() user: AuthedUser, @Body() dto: GenerateInvoiceDto) {
    return this.invoices.generate(user.companyId, user.id, dto);
  }

  @Put(":id")
  @RequirePermission(AppModule.INVOICING, "edit")
  update(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpdateInvoiceDto) {
    return this.invoices.update(user.companyId, user.id, id, dto);
  }

  @Delete(":id")
  @RequirePermission(AppModule.INVOICING, "delete")
  delete(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.invoices.delete(user.companyId, user.id, id);
  }
}

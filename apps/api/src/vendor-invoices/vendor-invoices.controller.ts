import { Body, Controller, Delete, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { VendorInvoicesService } from "./vendor-invoices.service";
import {
  CreateVendorInvoicesDto, InvoiceIdsDto, ListVendorInvoicesQuery, MarkPaidDto, MonthlyQuery, RecordPaymentDto,
  UpdateVendorInvoiceDto, VendorQuery,
} from "./dto/vendor-invoice.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

// Fixed paths (summary, monthly, vendor) are declared before `:id` so they can't be
// swallowed by it.
@ApiTags("vendor-invoices")
@Controller("vendor-invoices")
export class VendorInvoicesController {
  constructor(private invoices: VendorInvoicesService) {}

  @Get()
  @RequirePermission(AppModule.INVOICES, "view")
  list(@CurrentUser() user: AuthedUser, @Query() q: ListVendorInvoicesQuery) {
    return this.invoices.list(user.companyId, q);
  }

  /** All vendors: billed, received and outstanding — who owes us money. */
  @Get("summary")
  @RequirePermission(AppModule.INVOICES, "view")
  summary(@CurrentUser() user: AuthedUser) {
    return this.invoices.summary(user.companyId);
  }

  /** Each month of a year — invoices raised, sent and paid, payments
   *  recorded, amounts — for the company and for each person. */
  @Get("monthly")
  @RequirePermission(AppModule.INVOICES, "view")
  monthly(@CurrentUser() user: AuthedUser, @Query() q: MonthlyQuery) {
    return this.invoices.monthly(user.companyId, q.year);
  }

  /** One vendor, by name (a query param, since vendor names are free text). */
  @Get("vendor")
  @RequirePermission(AppModule.INVOICES, "view")
  vendor(@CurrentUser() user: AuthedUser, @Query() q: VendorQuery) {
    return this.invoices.vendor(user.companyId, q.name);
  }

  /** Raise invoices from approved timesheets — one per vendor per period. */
  @Post()
  @RequirePermission(AppModule.INVOICES, "edit")
  create(@CurrentUser() user: AuthedUser, @Body() dto: CreateVendorInvoicesDto) {
    return this.invoices.create(user.companyId, user.id, dto);
  }

  /** Logs a payment reminder on each sent, unpaid invoice. The email itself
   *  is drafted in the user's mail app from what this returns. */
  @Post("remind")
  @RequirePermission(AppModule.INVOICES, "edit")
  remind(@CurrentUser() user: AuthedUser, @Body() dto: InvoiceIdsDto) {
    return this.invoices.remind(user.companyId, user.id, dto.ids);
  }

  /** Pays off the full balance of each selected sent invoice. */
  @Post("mark-paid")
  @RequirePermission(AppModule.INVOICES, "edit")
  markPaid(@CurrentUser() user: AuthedUser, @Body() dto: MarkPaidDto) {
    return this.invoices.markPaid(user.companyId, user.id, dto);
  }

  @Get(":id")
  @RequirePermission(AppModule.INVOICES, "view")
  get(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.invoices.get(user.companyId, id);
  }

  @Put(":id")
  @RequirePermission(AppModule.INVOICES, "edit")
  update(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpdateVendorInvoiceDto) {
    return this.invoices.update(user.companyId, user.id, id, dto);
  }

  @Post(":id/send")
  @RequirePermission(AppModule.INVOICES, "edit")
  send(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.invoices.send(user.companyId, user.id, id);
  }

  @Post(":id/payments")
  @RequirePermission(AppModule.INVOICES, "edit")
  recordPayment(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: RecordPaymentDto) {
    return this.invoices.recordPayment(user.companyId, user.id, id, dto);
  }

  @Delete(":id/payments/:paymentId")
  @RequirePermission(AppModule.INVOICES, "delete")
  removePayment(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Param("paymentId") paymentId: string) {
    return this.invoices.removePayment(user.companyId, user.id, id, paymentId);
  }

  @Delete(":id")
  @RequirePermission(AppModule.INVOICES, "delete")
  remove(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.invoices.remove(user.companyId, user.id, id);
  }
}

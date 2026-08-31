import { Body, Controller, Delete, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { C2CPaymentsService } from "./c2c-payments.service";
import { GenerateC2CPaymentDto, UpdateC2CPaymentDto } from "./dto/payment.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

@ApiTags("c2c")
@Controller("c2c/payments")
export class C2CPaymentsController {
  constructor(private payments: C2CPaymentsService) {}

  @Get()
  @RequirePermission(AppModule.EMPLOYEES, "view")
  list(
    @CurrentUser() user: AuthedUser,
    @Query("employerName") employerName?: string,
    @Query("status") status?: string,
    @Query("periodStart") periodStart?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.payments.list(user.companyId, {
      employerName, status, periodStart,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get("consultant/:consultantId")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  historyByConsultant(@CurrentUser() user: AuthedUser, @Param("consultantId") consultantId: string) {
    return this.payments.historyByConsultant(user.companyId, consultantId);
  }

  @Get("employer/:employerName")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  historyByEmployer(@CurrentUser() user: AuthedUser, @Param("employerName") employerName: string) {
    return this.payments.historyByEmployer(user.companyId, employerName);
  }

  @Get(":id")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  findOne(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.payments.findOne(user.companyId, id);
  }

  @Post("generate")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  generate(@CurrentUser() user: AuthedUser, @Body() dto: GenerateC2CPaymentDto) {
    return this.payments.generate(user.companyId, user.id, dto);
  }

  @Put(":id")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  update(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpdateC2CPaymentDto) {
    return this.payments.update(user.companyId, user.id, id, dto);
  }

  @Delete(":id")
  @RequirePermission(AppModule.EMPLOYEES, "delete")
  delete(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.payments.delete(user.companyId, user.id, id);
  }
}

import { Body, Controller, Delete, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { RevenueService } from "./revenue.service";
import { UpsertRevenueDto } from "./dto/revenue.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

@ApiTags("revenue")
@Controller("revenue")
export class RevenueController {
  constructor(private revenueService: RevenueService) {}

  @Get()
  @RequirePermission(AppModule.REVENUE, "view")
  list(
    @CurrentUser() user: AuthedUser,
    @Query("search") search?: string,
    @Query("department") department?: string,
    @Query("employeeId") employeeId?: string,
    @Query("client") client?: string,
    @Query("paymentStatus") paymentStatus?: string,
    @Query("personType") personType?: "W2" | "C2C",
    @Query("sort") sort?: "newest" | "oldest" | "amountHigh" | "outstandingHigh",
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.revenueService.list(user.companyId, {
      search, department, employeeId, client, paymentStatus, sort,
      personType: personType === "W2" || personType === "C2C" ? personType : undefined,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get("summary")
  @RequirePermission(AppModule.REVENUE, "view")
  summary(@CurrentUser() user: AuthedUser) {
    return this.revenueService.summary(user.companyId);
  }

  @Get("clients")
  @RequirePermission(AppModule.REVENUE, "view")
  clients(@CurrentUser() user: AuthedUser) {
    return this.revenueService.clients(user.companyId);
  }

  @Get(":id")
  @RequirePermission(AppModule.REVENUE, "view")
  findOne(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.revenueService.findOne(user.companyId, id);
  }

  @Post()
  @RequirePermission(AppModule.REVENUE, "edit")
  create(@CurrentUser() user: AuthedUser, @Body() dto: UpsertRevenueDto) {
    return this.revenueService.create(user.companyId, user.id, dto);
  }

  @Put(":id")
  @RequirePermission(AppModule.REVENUE, "edit")
  update(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpsertRevenueDto) {
    return this.revenueService.update(user.companyId, user.id, id, dto);
  }

  @Delete(":id")
  @RequirePermission(AppModule.REVENUE, "delete")
  delete(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.revenueService.delete(user.companyId, user.id, id);
  }
}

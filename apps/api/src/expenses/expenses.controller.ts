import { Body, Controller, Delete, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { ExpensesService } from "./expenses.service";
import { UpsertExpenseDto } from "./dto/expense.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

@ApiTags("expenses")
@Controller("expenses")
export class ExpensesController {
  constructor(private expensesService: ExpensesService) {}

  @Get()
  @RequirePermission(AppModule.EXPENSES, "view")
  list(
    @CurrentUser() user: AuthedUser,
    @Query("search") search?: string,
    @Query("department") department?: string,
    @Query("employeeId") employeeId?: string,
    @Query("category") category?: string,
    @Query("approvalStatus") approvalStatus?: string,
    @Query("sort") sort?: "newest" | "oldest" | "amountHigh" | "amountLow",
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.expensesService.list(user.companyId, {
      search, department, employeeId, category, approvalStatus, sort,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get("summary")
  @RequirePermission(AppModule.EXPENSES, "view")
  summary(@CurrentUser() user: AuthedUser) {
    return this.expensesService.summary(user.companyId);
  }

  @Get(":id")
  @RequirePermission(AppModule.EXPENSES, "view")
  findOne(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.expensesService.findOne(user.companyId, id);
  }

  @Post()
  @RequirePermission(AppModule.EXPENSES, "edit")
  create(@CurrentUser() user: AuthedUser, @Body() dto: UpsertExpenseDto) {
    return this.expensesService.create(user.companyId, user.id, dto);
  }

  @Put(":id")
  @RequirePermission(AppModule.EXPENSES, "edit")
  update(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpsertExpenseDto) {
    return this.expensesService.update(user.companyId, user.id, id, dto);
  }

  @Post(":id/approval")
  @RequirePermission(AppModule.EXPENSES, "edit")
  setApproval(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body("approvalStatus") approvalStatus: "APPROVED" | "REJECTED" | "PAID") {
    return this.expensesService.setApproval(user.companyId, user.id, id, approvalStatus);
  }

  @Delete(":id")
  @RequirePermission(AppModule.EXPENSES, "delete")
  delete(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.expensesService.delete(user.companyId, user.id, id);
  }
}

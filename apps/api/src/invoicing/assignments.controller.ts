import { Body, Controller, Delete, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { AssignmentsService } from "./assignments.service";
import { UpsertVendorAssignmentDto } from "./dto/invoicing.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

@ApiTags("invoicing")
@Controller("invoicing/assignments")
export class AssignmentsController {
  constructor(private assignments: AssignmentsService) {}

  @Get()
  @RequirePermission(AppModule.INVOICING, "view")
  list(
    @CurrentUser() user: AuthedUser,
    @Query("employeeId") employeeId?: string,
    @Query("vendorId") vendorId?: string,
    @Query("activeOnly") activeOnly?: string,
  ) {
    return this.assignments.list(user.companyId, { employeeId, vendorId, activeOnly: activeOnly === "true" });
  }

  @Post()
  @RequirePermission(AppModule.INVOICING, "edit")
  create(@CurrentUser() user: AuthedUser, @Body() dto: UpsertVendorAssignmentDto) {
    return this.assignments.create(user.companyId, user.id, dto);
  }

  @Put(":id")
  @RequirePermission(AppModule.INVOICING, "edit")
  update(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: Partial<UpsertVendorAssignmentDto>) {
    return this.assignments.update(user.companyId, user.id, id, dto);
  }

  @Post(":id/end")
  @RequirePermission(AppModule.INVOICING, "edit")
  end(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body("endDate") endDate: string) {
    return this.assignments.end(user.companyId, user.id, id, endDate);
  }

  @Delete(":id")
  @RequirePermission(AppModule.INVOICING, "delete")
  delete(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.assignments.delete(user.companyId, user.id, id);
  }
}

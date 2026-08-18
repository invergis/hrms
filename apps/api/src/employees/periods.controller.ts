import { Controller, Get, Param, Post } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { PeriodsService } from "./periods.service";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

@ApiTags("employees")
@Controller("employees/timesheets/periods")
export class PeriodsController {
  constructor(private periods: PeriodsService) {}

  @Get("current")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  current(@CurrentUser() user: AuthedUser) {
    return this.periods.current(user.companyId);
  }

  @Get()
  @RequirePermission(AppModule.EMPLOYEES, "view")
  list(@CurrentUser() user: AuthedUser) {
    return this.periods.list(user.companyId);
  }

  @Post(":id/close")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  close(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.periods.close(user.companyId, user.id, id);
  }
}

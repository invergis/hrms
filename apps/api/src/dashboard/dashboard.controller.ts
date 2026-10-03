import { Controller, Get } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { DashboardService } from "./dashboard.service";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";
import { AppModule } from "@prisma/client";

/** Permissions come from the JWT strategy, which re-reads them per request. */
type AuthedUser = {
  companyId: string;
  permissions: { module: string; canView: boolean; canEdit: boolean; canDelete: boolean }[];
};

@ApiTags("dashboard")
@Controller("dashboard")
export class DashboardController {
  constructor(private dashboardService: DashboardService) {}

  @Get("summary")
  @RequirePermission(AppModule.DASHBOARD, "view")
  summary(@CurrentUser() user: AuthedUser) {
    return this.dashboardService.summary(user.companyId, user.permissions);
  }

  @Get("monthly-performance")
  @RequirePermission(AppModule.DASHBOARD, "view")
  monthlyPerformance(@CurrentUser() user: AuthedUser) {
    return this.dashboardService.monthlyPerformance(user.companyId, user.permissions);
  }

  @Get("operations-checklist")
  @RequirePermission(AppModule.DASHBOARD, "view")
  operationsChecklist(@CurrentUser() user: AuthedUser) {
    return this.dashboardService.operationsChecklist(user.companyId, user.permissions);
  }

  @Get("top-performers")
  @RequirePermission(AppModule.DASHBOARD, "view")
  topPerformers(@CurrentUser() user: AuthedUser) {
    return this.dashboardService.topPerformers(user.companyId, user.permissions);
  }
}

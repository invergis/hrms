import { Controller, Get } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { DashboardService } from "./dashboard.service";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";
import { AppModule } from "@prisma/client";

@ApiTags("dashboard")
@Controller("dashboard")
export class DashboardController {
  constructor(private dashboardService: DashboardService) {}

  @Get("summary")
  @RequirePermission(AppModule.DASHBOARD, "view")
  summary(@CurrentUser() user: { companyId: string }) {
    return this.dashboardService.summary(user.companyId);
  }

  @Get("monthly-performance")
  @RequirePermission(AppModule.DASHBOARD, "view")
  monthlyPerformance(@CurrentUser() user: { companyId: string }) {
    return this.dashboardService.monthlyPerformance(user.companyId);
  }

  @Get("top-performers")
  @RequirePermission(AppModule.DASHBOARD, "view")
  topPerformers(@CurrentUser() user: { companyId: string }) {
    return this.dashboardService.topPerformers(user.companyId);
  }
}

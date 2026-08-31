import { Controller, Get, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { C2CAnalyticsService } from "./c2c-analytics.service";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

@ApiTags("c2c")
@Controller("c2c")
export class C2CAnalyticsController {
  constructor(private analytics: C2CAnalyticsService) {}

  @Get("dashboard")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  dashboard(
    @CurrentUser() user: AuthedUser,
    @Query("clientId") clientId?: string,
    @Query("employerVendorId") employerVendorId?: string,
    @Query("project") project?: string,
    @Query("status") status?: string,
    @Query("dateFrom") dateFrom?: string,
    @Query("dateTo") dateTo?: string,
  ) {
    return this.analytics.dashboard(user.companyId, { clientId, employerVendorId, project, status, dateFrom, dateTo });
  }
}

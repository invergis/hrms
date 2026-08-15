import { Controller, Get } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { InvoicingAnalyticsService } from "./analytics.service";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

@ApiTags("invoicing")
@Controller("invoicing")
export class InvoicingAnalyticsController {
  constructor(private analytics: InvoicingAnalyticsService) {}

  @Get("employees-dashboard")
  @RequirePermission(AppModule.INVOICING, "view")
  employeesDashboard(@CurrentUser() user: AuthedUser) {
    return this.analytics.employeesDashboard(user.companyId);
  }

  @Get("vendors-dashboard")
  @RequirePermission(AppModule.INVOICING, "view")
  vendorsDashboard(@CurrentUser() user: AuthedUser) {
    return this.analytics.vendorsDashboard(user.companyId);
  }
}

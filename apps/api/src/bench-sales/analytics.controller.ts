import { Controller, Get, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { BenchAnalyticsService, BENCH_REPORTS } from "./analytics.service";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

@ApiTags("bench-sales")
@Controller("bench-sales")
export class BenchAnalyticsController {
  constructor(private analytics: BenchAnalyticsService) {}

  @Get("dashboard")
  @RequirePermission(AppModule.BENCH_SALES, "view")
  dashboard(@CurrentUser() user: AuthedUser) {
    return this.analytics.dashboard(user.companyId);
  }

  @Get("reports/catalog")
  @RequirePermission(AppModule.BENCH_SALES, "view")
  catalog() {
    return BENCH_REPORTS;
  }

  @Get("reports/run")
  @RequirePermission(AppModule.BENCH_SALES, "view")
  run(
    @CurrentUser() user: AuthedUser,
    @Query("type") type: string,
    @Query("dateFrom") dateFrom?: string,
    @Query("dateTo") dateTo?: string,
    @Query("search") search?: string,
  ) {
    return this.analytics.report(user.companyId, type, { dateFrom, dateTo, search });
  }
}

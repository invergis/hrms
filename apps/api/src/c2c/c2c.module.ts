import { Module } from "@nestjs/common";
import { C2CVendorsService } from "./c2c-vendors.service";
import { C2CVendorsController } from "./c2c-vendors.controller";
import { C2CConsultantsService } from "./c2c-consultants.service";
import { C2CConsultantsController } from "./c2c-consultants.controller";
import { C2CTimesheetsService } from "./c2c-timesheets.service";
import { C2CTimesheetsController } from "./c2c-timesheets.controller";
import { C2CInvoicesService } from "./c2c-invoices.service";
import { C2CInvoicesController } from "./c2c-invoices.controller";
import { C2CPaymentsService } from "./c2c-payments.service";
import { C2CPaymentsController } from "./c2c-payments.controller";
import { C2CAnalyticsService } from "./c2c-analytics.service";
import { C2CAnalyticsController } from "./c2c-analytics.controller";
import { AuditModule } from "../audit/audit.module";

@Module({
  imports: [AuditModule],
  providers: [
    C2CVendorsService, C2CConsultantsService, C2CTimesheetsService, C2CInvoicesService, C2CPaymentsService, C2CAnalyticsService,
  ],
  // C2CConsultantsController's `GET /c2c/consultants/:id` only collides with
  // its own `GET /c2c/consultants/facets`, handled by declaring `facets`
  // before `:id` in that controller — the other controllers live under
  // distinct c2c/* sub-paths so registration order doesn't matter between
  // them the way it does for EmployeesModule's timesheets/invoices vs.
  // EmployeesController's `GET /:id`.
  controllers: [
    C2CVendorsController, C2CConsultantsController, C2CTimesheetsController, C2CInvoicesController, C2CPaymentsController, C2CAnalyticsController,
  ],
})
export class C2CModule {}

import { Module } from "@nestjs/common";
import { EmployeesService } from "./employees.service";
import { EmployeesController } from "./employees.controller";
import { TimesheetsService } from "./timesheets.service";
import { TimesheetsController } from "./timesheets.controller";
import { InvoicesService } from "./invoices.service";
import { InvoicesController } from "./invoices.controller";
import { PeriodsService } from "./periods.service";
import { PeriodsController } from "./periods.controller";
import { AuditModule } from "../audit/audit.module";

@Module({
  imports: [AuditModule],
  providers: [EmployeesService, TimesheetsService, InvoicesService, PeriodsService],
  // TimesheetsController, InvoicesController, and PeriodsController must be
  // registered before EmployeesController — Nest/Express matches routes in
  // registration order, and EmployeesController's `GET /:id` would otherwise
  // swallow `GET /employees/timesheets` and `GET /employees/invoices`
  // (id="timesheets"/"invoices").
  controllers: [PeriodsController, TimesheetsController, InvoicesController, EmployeesController],
})
export class EmployeesModule {}

import { Module } from "@nestjs/common";
import { AssignmentsService } from "./assignments.service";
import { AssignmentsController } from "./assignments.controller";
import { WorkHoursService } from "./work-hours.service";
import { WorkHoursController } from "./work-hours.controller";
import { InvoicesService } from "./invoices.service";
import { InvoicesController } from "./invoices.controller";
import { InvoicingAnalyticsService } from "./analytics.service";
import { InvoicingAnalyticsController } from "./analytics.controller";
import { AuditModule } from "../audit/audit.module";

@Module({
  imports: [AuditModule],
  providers: [AssignmentsService, WorkHoursService, InvoicesService, InvoicingAnalyticsService],
  controllers: [AssignmentsController, WorkHoursController, InvoicesController, InvoicingAnalyticsController],
})
export class InvoicingModule {}

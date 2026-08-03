import { Module } from "@nestjs/common";
import { PartnersService } from "./partners.service";
import { PartnersController } from "./partners.controller";
import { ConsultantsService } from "./consultants.service";
import { ConsultantsController } from "./consultants.controller";
import { SubmissionsService } from "./submissions.service";
import { InterviewsService } from "./interviews.service";
import { SubmissionsController } from "./submissions.controller";
import { BenchAnalyticsService } from "./analytics.service";
import { BenchAnalyticsController } from "./analytics.controller";
import { AuditModule } from "../audit/audit.module";

@Module({
  imports: [AuditModule],
  providers: [PartnersService, ConsultantsService, SubmissionsService, InterviewsService, BenchAnalyticsService],
  controllers: [PartnersController, ConsultantsController, SubmissionsController, BenchAnalyticsController],
})
export class BenchSalesModule {}

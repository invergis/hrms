import { Module } from "@nestjs/common";
import { RecruitmentService, CandidateProfileService } from "./recruitment.service";
import { RecruiterTasksService } from "./tasks.service";
import { RecruitmentAnalyticsService } from "./analytics.service";
import { RecruitmentController } from "./recruitment.controller";
import { AuditModule } from "../audit/audit.module";

@Module({
  imports: [AuditModule],
  providers: [RecruitmentService, CandidateProfileService, RecruiterTasksService, RecruitmentAnalyticsService],
  controllers: [RecruitmentController],
})
export class RecruitmentModule {}

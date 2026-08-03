import { Body, Controller, Delete, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { SubmissionsService, SUBMISSION_STATUSES } from "./submissions.service";
import { InterviewsService } from "./interviews.service";
import { UpsertSubmissionDto, MoveSubmissionStatusDto, UpsertInterviewDto } from "./dto/submission.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

@ApiTags("bench-sales")
@Controller("bench-sales")
export class SubmissionsController {
  constructor(private submissions: SubmissionsService, private interviews: InterviewsService) {}

  // ------------------------------ Submissions ------------------------------

  @Get("submissions/statuses")
  @RequirePermission(AppModule.BENCH_SALES, "view")
  statuses() {
    return SUBMISSION_STATUSES;
  }

  @Get("submissions/summary")
  @RequirePermission(AppModule.BENCH_SALES, "view")
  submissionSummary(@CurrentUser() user: AuthedUser) {
    return this.submissions.summary(user.companyId);
  }

  @Get("submissions")
  @RequirePermission(AppModule.BENCH_SALES, "view")
  listSubmissions(
    @CurrentUser() user: AuthedUser,
    @Query("search") search?: string,
    @Query("status") status?: string,
    @Query("consultantId") consultantId?: string,
    @Query("vendorId") vendorId?: string,
    @Query("clientId") clientId?: string,
    @Query("recruiterId") recruiterId?: string,
    @Query("requirementId") requirementId?: string,
    @Query("dateFrom") dateFrom?: string,
    @Query("dateTo") dateTo?: string,
    @Query("followUpDue") followUpDue?: string,
    @Query("sortBy") sortBy?: "newest" | "oldest" | "followUp",
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.submissions.list(user.companyId, {
      search, status, consultantId, vendorId, clientId, recruiterId, requirementId,
      dateFrom, dateTo, sortBy,
      followUpDue: followUpDue === "true",
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get("submissions/:id")
  @RequirePermission(AppModule.BENCH_SALES, "view")
  findSubmission(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.submissions.findOne(user.companyId, id);
  }

  @Post("submissions")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  createSubmission(@CurrentUser() user: AuthedUser, @Body() dto: UpsertSubmissionDto) {
    return this.submissions.create(user.companyId, user.id, dto);
  }

  @Put("submissions/:id")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  updateSubmission(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpsertSubmissionDto) {
    return this.submissions.update(user.companyId, user.id, id, dto);
  }

  @Post("submissions/:id/move")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  moveSubmission(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: MoveSubmissionStatusDto) {
    return this.submissions.moveStatus(user.companyId, user.id, id, dto);
  }

  @Post("submissions/:id/attachments")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  addAttachment(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() body: { fileName: string; s3Key: string; sizeBytes?: number }) {
    return this.submissions.addAttachment(user.companyId, user.id, id, body);
  }

  @Delete("submissions/:id/attachments/:attachmentId")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  deleteAttachment(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Param("attachmentId") attachmentId: string) {
    return this.submissions.deleteAttachment(user.companyId, id, attachmentId);
  }

  @Delete("submissions/:id")
  @RequirePermission(AppModule.BENCH_SALES, "delete")
  removeSubmission(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.submissions.remove(user.companyId, user.id, id);
  }

  // ------------------------------ Interviews ------------------------------

  @Get("interviews/summary")
  @RequirePermission(AppModule.BENCH_SALES, "view")
  interviewSummary(@CurrentUser() user: AuthedUser) {
    return this.interviews.summary(user.companyId);
  }

  @Get("interviews/calendar")
  @RequirePermission(AppModule.BENCH_SALES, "view")
  calendar(@CurrentUser() user: AuthedUser, @Query("year") year: string, @Query("month") month: string) {
    const now = new Date();
    return this.interviews.calendar(
      user.companyId,
      year ? Number(year) : now.getFullYear(),
      month ? Number(month) : now.getMonth() + 1,
    );
  }

  @Get("interviews")
  @RequirePermission(AppModule.BENCH_SALES, "view")
  listInterviews(
    @CurrentUser() user: AuthedUser,
    @Query("search") search?: string,
    @Query("consultantId") consultantId?: string,
    @Query("clientId") clientId?: string,
    @Query("vendorId") vendorId?: string,
    @Query("result") result?: string,
    @Query("interviewType") interviewType?: string,
    @Query("dateFrom") dateFrom?: string,
    @Query("dateTo") dateTo?: string,
    @Query("upcoming") upcoming?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.interviews.list(user.companyId, {
      search, consultantId, clientId, vendorId, result, interviewType, dateFrom, dateTo,
      upcoming: upcoming === "true",
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get("interviews/:id")
  @RequirePermission(AppModule.BENCH_SALES, "view")
  findInterview(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.interviews.findOne(user.companyId, id);
  }

  @Post("interviews")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  createInterview(@CurrentUser() user: AuthedUser, @Body() dto: UpsertInterviewDto) {
    return this.interviews.create(user.companyId, user.id, dto);
  }

  @Put("interviews/:id")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  updateInterview(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpsertInterviewDto) {
    return this.interviews.update(user.companyId, user.id, id, dto);
  }

  @Post("interviews/:id/result")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  recordResult(
    @CurrentUser() user: AuthedUser,
    @Param("id") id: string,
    @Body() body: { result: string; feedback?: string; recruiterNotes?: string; nextRoundDate?: string },
  ) {
    return this.interviews.recordResult(user.companyId, user.id, id, body);
  }

  @Delete("interviews/:id")
  @RequirePermission(AppModule.BENCH_SALES, "delete")
  removeInterview(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.interviews.remove(user.companyId, user.id, id);
  }
}

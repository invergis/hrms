import { Body, Controller, Delete, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { RecruitmentService, CANDIDATE_STAGES, CANDIDATE_SOURCES } from "./recruitment.service";
import { UpsertJobPostingDto, UpsertCandidateDto, MoveStageDto, HireCandidateDto } from "./dto/recruitment.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

// Recruitment reuses the EMPLOYEES permission module — hiring is an
// HR function, so anyone who can manage employees can manage recruitment.
@ApiTags("recruitment")
@Controller("recruitment")
export class RecruitmentController {
  constructor(private recruitmentService: RecruitmentService) {}

  @Get("meta")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  meta() {
    return { stages: CANDIDATE_STAGES, sources: CANDIDATE_SOURCES };
  }

  @Get("summary")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  summary(@CurrentUser() user: AuthedUser) {
    return this.recruitmentService.jobSummary(user.companyId);
  }

  // ---- Jobs ----
  @Get("jobs")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  listJobs(
    @CurrentUser() user: AuthedUser,
    @Query("search") search?: string,
    @Query("department") department?: string,
    @Query("status") status?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.recruitmentService.listJobs(user.companyId, {
      search, department, status,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get("jobs/:id")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  findJob(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.recruitmentService.findJob(user.companyId, id);
  }

  @Post("jobs")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  createJob(@CurrentUser() user: AuthedUser, @Body() dto: UpsertJobPostingDto) {
    return this.recruitmentService.createJob(user.companyId, user.id, dto);
  }

  @Put("jobs/:id")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  updateJob(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpsertJobPostingDto) {
    return this.recruitmentService.updateJob(user.companyId, user.id, id, dto);
  }

  @Delete("jobs/:id")
  @RequirePermission(AppModule.EMPLOYEES, "delete")
  deleteJob(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.recruitmentService.deleteJob(user.companyId, user.id, id);
  }

  // ---- Candidates ----
  @Get("candidates")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  listCandidates(
    @CurrentUser() user: AuthedUser,
    @Query("search") search?: string,
    @Query("jobPostingId") jobPostingId?: string,
    @Query("stage") stage?: string,
    @Query("source") source?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.recruitmentService.listCandidates(user.companyId, {
      search, jobPostingId, stage, source,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get("pipeline")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  pipeline(@CurrentUser() user: AuthedUser, @Query("jobPostingId") jobPostingId?: string) {
    return this.recruitmentService.pipeline(user.companyId, jobPostingId);
  }

  @Get("candidates/:id")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  findCandidate(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.recruitmentService.findCandidate(user.companyId, id);
  }

  @Post("candidates")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  createCandidate(@CurrentUser() user: AuthedUser, @Body() dto: UpsertCandidateDto) {
    return this.recruitmentService.createCandidate(user.companyId, user.id, dto);
  }

  @Put("candidates/:id")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  updateCandidate(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpsertCandidateDto) {
    return this.recruitmentService.updateCandidate(user.companyId, user.id, id, dto);
  }

  @Post("candidates/:id/move")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  moveStage(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: MoveStageDto) {
    return this.recruitmentService.moveStage(user.companyId, user.id, id, dto);
  }

  @Post("candidates/:id/hire")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  hire(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: HireCandidateDto) {
    return this.recruitmentService.hire(user.companyId, user.id, id, dto);
  }

  @Delete("candidates/:id")
  @RequirePermission(AppModule.EMPLOYEES, "delete")
  deleteCandidate(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.recruitmentService.deleteCandidate(user.companyId, user.id, id);
  }
}

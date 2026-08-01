import { Body, Controller, Delete, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { RecruitmentService, CandidateProfileService, CANDIDATE_STAGES, CANDIDATE_SOURCES } from "./recruitment.service";
import { RecruiterTasksService } from "./tasks.service";
import { RecruitmentAnalyticsService } from "./analytics.service";
import { UpsertJobPostingDto, UpsertCandidateDto, MoveStageDto, HireCandidateDto, UpsertRecruiterTaskDto, CandidateEducationDto, CandidateExperienceDto, CandidateCertificationDto } from "./dto/recruitment.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

// Recruitment reuses the EMPLOYEES permission module — hiring is an
// HR function, so anyone who can manage employees can manage recruitment.
@ApiTags("recruitment")
@Controller("recruitment")
export class RecruitmentController {
  constructor(
    private recruitmentService: RecruitmentService,
    private profileService: CandidateProfileService,
    private tasksService: RecruiterTasksService,
    private analyticsService: RecruitmentAnalyticsService,
  ) {}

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
    @Query("skill") skill?: string,
    @Query("tag") tag?: string,
    @Query("recruiterId") recruiterId?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.recruitmentService.listCandidates(user.companyId, {
      search, jobPostingId, stage, source, skill, tag, recruiterId,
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

  // ---- Candidate profile sub-records ----
  @Get("facets")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  facets(@CurrentUser() user: AuthedUser) {
    return this.profileService.facets(user.companyId);
  }

  @Post("candidates/:id/education")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  addEducation(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: CandidateEducationDto) {
    return this.profileService.addEducation(user.companyId, id, dto);
  }

  @Delete("candidates/:id/education/:eduId")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  deleteEducation(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Param("eduId") eduId: string) {
    return this.profileService.deleteEducation(user.companyId, id, eduId);
  }

  @Post("candidates/:id/experience")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  addExperience(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: CandidateExperienceDto) {
    return this.profileService.addExperience(user.companyId, id, dto);
  }

  @Delete("candidates/:id/experience/:expId")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  deleteExperience(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Param("expId") expId: string) {
    return this.profileService.deleteExperience(user.companyId, id, expId);
  }

  @Post("candidates/:id/certifications")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  addCertification(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: CandidateCertificationDto) {
    return this.profileService.addCertification(user.companyId, id, dto);
  }

  @Delete("candidates/:id/certifications/:certId")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  deleteCertification(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Param("certId") certId: string) {
    return this.profileService.deleteCertification(user.companyId, id, certId);
  }

  // ---- Recruiter tasks ----
  @Get("tasks")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  listTasks(
    @CurrentUser() user: AuthedUser,
    @Query("status") status?: string,
    @Query("type") type?: string,
    @Query("assigneeId") assigneeId?: string,
    @Query("candidateId") candidateId?: string,
    @Query("due") due?: string,
  ) {
    return this.tasksService.list(user.companyId, { status, type, assigneeId, candidateId, due });
  }

  @Get("tasks/summary")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  taskSummary(@CurrentUser() user: AuthedUser) {
    return this.tasksService.summary(user.companyId);
  }

  @Post("tasks")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  createTask(@CurrentUser() user: AuthedUser, @Body() dto: UpsertRecruiterTaskDto) {
    return this.tasksService.create(user.companyId, user.id, dto);
  }

  @Put("tasks/:id")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  updateTask(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpsertRecruiterTaskDto) {
    return this.tasksService.update(user.companyId, user.id, id, dto);
  }

  @Post("tasks/:id/complete")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  completeTask(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.tasksService.complete(user.companyId, user.id, id);
  }

  @Delete("tasks/:id")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  deleteTask(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.tasksService.delete(user.companyId, user.id, id);
  }

  // ---- Analytics dashboard ----
  @Get("analytics")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  analytics(@CurrentUser() user: AuthedUser) {
    return this.analyticsService.dashboard(user.companyId);
  }
}

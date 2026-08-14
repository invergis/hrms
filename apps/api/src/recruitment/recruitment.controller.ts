import { Body, Controller, Delete, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { RecruitmentService, CandidateProfileService, CANDIDATE_STAGES, CANDIDATE_SOURCES } from "./recruitment.service";
import { RecruiterTasksService } from "./tasks.service";
import { RecruitmentAnalyticsService } from "./analytics.service";
import { UpsertCandidateDto, MoveStageDto, HireCandidateDto, UpsertRecruiterTaskDto, CandidateEducationDto, CandidateExperienceDto, CandidateCertificationDto } from "./dto/recruitment.dto";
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
  @RequirePermission(AppModule.RECRUITMENT, "view")
  meta() {
    return { stages: CANDIDATE_STAGES, sources: CANDIDATE_SOURCES };
  }

  @Get("summary")
  @RequirePermission(AppModule.RECRUITMENT, "view")
  summary(@CurrentUser() user: AuthedUser, @Query("days") days?: string) {
    return this.recruitmentService.jobSummary(user.companyId, days ? parseInt(days, 10) : undefined);
  }

  // ---- Candidates ----
  @Get("candidates")
  @RequirePermission(AppModule.RECRUITMENT, "view")
  listCandidates(
    @CurrentUser() user: AuthedUser,
    @Query("search") search?: string,
    @Query("requirementId") requirementId?: string,
    @Query("stage") stage?: string,
    @Query("source") source?: string,
    @Query("skill") skill?: string,
    @Query("tag") tag?: string,
    @Query("recruiterId") recruiterId?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.recruitmentService.listCandidates(user.companyId, {
      search, requirementId, stage, source, skill, tag, recruiterId,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get("pipeline")
  @RequirePermission(AppModule.RECRUITMENT, "view")
  pipeline(@CurrentUser() user: AuthedUser, @Query("requirementId") requirementId?: string) {
    return this.recruitmentService.pipeline(user.companyId, requirementId);
  }

  @Get("candidates/:id")
  @RequirePermission(AppModule.RECRUITMENT, "view")
  findCandidate(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.recruitmentService.findCandidate(user.companyId, id);
  }

  @Post("candidates")
  @RequirePermission(AppModule.RECRUITMENT, "edit")
  createCandidate(@CurrentUser() user: AuthedUser, @Body() dto: UpsertCandidateDto) {
    return this.recruitmentService.createCandidate(user.companyId, user.id, dto);
  }

  @Put("candidates/:id")
  @RequirePermission(AppModule.RECRUITMENT, "edit")
  updateCandidate(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpsertCandidateDto) {
    return this.recruitmentService.updateCandidate(user.companyId, user.id, id, dto);
  }

  @Post("candidates/:id/move")
  @RequirePermission(AppModule.RECRUITMENT, "edit")
  moveStage(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: MoveStageDto) {
    return this.recruitmentService.moveStage(user.companyId, user.id, id, dto);
  }

  @Post("candidates/:id/hire")
  @RequirePermission(AppModule.RECRUITMENT, "edit")
  hire(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: HireCandidateDto) {
    return this.recruitmentService.hire(user.companyId, user.id, id, dto);
  }

  @Delete("candidates/:id")
  @RequirePermission(AppModule.RECRUITMENT, "delete")
  deleteCandidate(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.recruitmentService.deleteCandidate(user.companyId, user.id, id);
  }

  // ---- Candidate profile sub-records ----
  @Get("facets")
  @RequirePermission(AppModule.RECRUITMENT, "view")
  facets(@CurrentUser() user: AuthedUser) {
    return this.profileService.facets(user.companyId);
  }

  @Post("candidates/:id/education")
  @RequirePermission(AppModule.RECRUITMENT, "edit")
  addEducation(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: CandidateEducationDto) {
    return this.profileService.addEducation(user.companyId, id, dto);
  }

  @Delete("candidates/:id/education/:eduId")
  @RequirePermission(AppModule.RECRUITMENT, "edit")
  deleteEducation(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Param("eduId") eduId: string) {
    return this.profileService.deleteEducation(user.companyId, id, eduId);
  }

  @Post("candidates/:id/experience")
  @RequirePermission(AppModule.RECRUITMENT, "edit")
  addExperience(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: CandidateExperienceDto) {
    return this.profileService.addExperience(user.companyId, id, dto);
  }

  @Delete("candidates/:id/experience/:expId")
  @RequirePermission(AppModule.RECRUITMENT, "edit")
  deleteExperience(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Param("expId") expId: string) {
    return this.profileService.deleteExperience(user.companyId, id, expId);
  }

  @Post("candidates/:id/certifications")
  @RequirePermission(AppModule.RECRUITMENT, "edit")
  addCertification(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: CandidateCertificationDto) {
    return this.profileService.addCertification(user.companyId, id, dto);
  }

  @Delete("candidates/:id/certifications/:certId")
  @RequirePermission(AppModule.RECRUITMENT, "edit")
  deleteCertification(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Param("certId") certId: string) {
    return this.profileService.deleteCertification(user.companyId, id, certId);
  }

  // ---- Recruiter tasks ----
  @Get("tasks")
  @RequirePermission(AppModule.RECRUITMENT, "view")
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
  @RequirePermission(AppModule.RECRUITMENT, "view")
  taskSummary(@CurrentUser() user: AuthedUser) {
    return this.tasksService.summary(user.companyId);
  }

  @Post("tasks")
  @RequirePermission(AppModule.RECRUITMENT, "edit")
  createTask(@CurrentUser() user: AuthedUser, @Body() dto: UpsertRecruiterTaskDto) {
    return this.tasksService.create(user.companyId, user.id, dto);
  }

  @Put("tasks/:id")
  @RequirePermission(AppModule.RECRUITMENT, "edit")
  updateTask(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpsertRecruiterTaskDto) {
    return this.tasksService.update(user.companyId, user.id, id, dto);
  }

  @Post("tasks/:id/complete")
  @RequirePermission(AppModule.RECRUITMENT, "edit")
  completeTask(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.tasksService.complete(user.companyId, user.id, id);
  }

  @Delete("tasks/:id")
  @RequirePermission(AppModule.RECRUITMENT, "edit")
  deleteTask(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.tasksService.delete(user.companyId, user.id, id);
  }

  // ---- Analytics dashboard ----
  @Get("analytics")
  @RequirePermission(AppModule.RECRUITMENT, "view")
  analytics(@CurrentUser() user: AuthedUser, @Query("days") days?: string) {
    return this.analyticsService.dashboard(user.companyId, days ? parseInt(days, 10) : undefined);
  }
}

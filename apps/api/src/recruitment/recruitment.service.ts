import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { UpsertJobPostingDto, UpsertCandidateDto, MoveStageDto, HireCandidateDto, CandidateEducationDto, CandidateExperienceDto, CandidateCertificationDto } from "./dto/recruitment.dto";
import { CandidateStage, Prisma } from "@prisma/client";

export const CANDIDATE_STAGES: CandidateStage[] = ["APPLIED", "SCREENING", "INTERVIEW", "OFFER", "HIRED", "REJECTED"];
export const CANDIDATE_SOURCES = ["Referral", "LinkedIn", "Job Board", "Careers Page", "Agency", "Other"];

@Injectable()
export class RecruitmentService {
  constructor(private prisma: PrismaService, private auditService: AuditService) {}

  // ---------------- Job postings ----------------

  async listJobs(companyId: string, query: { search?: string; department?: string; status?: string; page?: number; pageSize?: number }) {
    const { search, department, status, page = 1, pageSize = 10 } = query;
    const where: Prisma.JobPostingWhereInput = {
      companyId,
      ...(department ? { department } : {}),
      ...(status ? { status: status as any } : {}),
      ...(search ? { OR: [{ title: { contains: search, mode: "insensitive" } }, { jobCode: { contains: search, mode: "insensitive" } }] } : {}),
    };

    const [total, jobs] = await Promise.all([
      this.prisma.client.jobPosting.count({ where }),
      this.prisma.client.jobPosting.findMany({
        where,
        orderBy: { postedDate: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          hiringManager: { select: { id: true, name: true } },
          _count: { select: { candidates: true } },
        },
      }),
    ]);

    // Per-job hired count, so the list can show progress against openings.
    const hiredCounts = await this.prisma.client.candidate.groupBy({
      by: ["jobPostingId"],
      where: { jobPostingId: { in: jobs.map((j) => j.id) }, stage: "HIRED" },
      _count: { _all: true },
    });
    const hiredMap = new Map(hiredCounts.map((h) => [h.jobPostingId, h._count._all]));

    return {
      items: jobs.map((j) => ({ ...j, hiredCount: hiredMap.get(j.id) ?? 0 })),
      total, page, pageSize,
    };
  }

  async jobSummary(companyId: string) {
    const [jobs, candidates] = await Promise.all([
      this.prisma.client.jobPosting.findMany({ where: { companyId }, select: { status: true, openings: true } }),
      this.prisma.client.candidate.findMany({ where: { companyId }, select: { stage: true } }),
    ]);
    const openJobs = jobs.filter((j) => j.status === "OPEN");
    return {
      totalJobs: jobs.length,
      openJobs: openJobs.length,
      totalOpenings: openJobs.reduce((s, j) => s + j.openings, 0),
      totalCandidates: candidates.length,
      inPipeline: candidates.filter((c) => !["HIRED", "REJECTED"].includes(c.stage)).length,
      hired: candidates.filter((c) => c.stage === "HIRED").length,
    };
  }

  async findJob(companyId: string, id: string) {
    const job = await this.prisma.client.jobPosting.findFirst({
      where: { id, companyId },
      include: { hiringManager: { select: { id: true, name: true } }, candidates: { orderBy: { appliedDate: "desc" } } },
    });
    if (!job) throw new NotFoundException("Job posting not found.");
    return job;
  }

  async createJob(companyId: string, actorId: string, dto: UpsertJobPostingDto) {
    const job = await this.prisma.client.jobPosting.create({
      data: {
        companyId,
        jobCode: dto.jobCode || `JOB-${Date.now().toString().slice(-6)}`,
        title: dto.title,
        department: dto.department,
        location: dto.location,
        employment: dto.employment,
        openings: dto.openings,
        salaryMin: dto.salaryMin,
        salaryMax: dto.salaryMax,
        description: dto.description,
        requirements: dto.requirements,
        status: dto.status,
        closingDate: dto.closingDate ? new Date(dto.closingDate) : null,
        hiringManagerId: dto.hiringManagerId || null,
      },
    });
    await this.auditService.log({ companyId, userId: actorId, action: "Created", module: "Recruitment", details: `Created job posting ${job.title} (${job.jobCode})` });
    return job;
  }

  async updateJob(companyId: string, actorId: string, id: string, dto: UpsertJobPostingDto) {
    await this.findJob(companyId, id);
    const job = await this.prisma.client.jobPosting.update({
      where: { id },
      data: {
        title: dto.title,
        department: dto.department,
        location: dto.location,
        employment: dto.employment,
        openings: dto.openings,
        salaryMin: dto.salaryMin,
        salaryMax: dto.salaryMax,
        description: dto.description,
        requirements: dto.requirements,
        status: dto.status,
        closingDate: dto.closingDate ? new Date(dto.closingDate) : null,
        hiringManagerId: dto.hiringManagerId || null,
      },
    });
    await this.auditService.log({ companyId, userId: actorId, action: "Updated", module: "Recruitment", details: `Updated job posting ${job.jobCode}` });
    return job;
  }

  async deleteJob(companyId: string, actorId: string, id: string) {
    const job = await this.findJob(companyId, id);
    if (job.candidates.length > 0) {
      throw new BadRequestException(`Cannot delete "${job.title}" — ${job.candidates.length} candidate(s) are attached. Close the posting instead.`);
    }
    await this.prisma.client.jobPosting.delete({ where: { id } });
    await this.auditService.log({ companyId, userId: actorId, action: "Deleted", module: "Recruitment", details: `Deleted job posting ${job.jobCode}` });
    return { deleted: true };
  }

  // ---------------- Candidates ----------------

  async listCandidates(companyId: string, query: { search?: string; jobPostingId?: string; stage?: string; source?: string; skill?: string; tag?: string; recruiterId?: string; page?: number; pageSize?: number }) {
    const { search, jobPostingId, stage, source, skill, tag, recruiterId, page = 1, pageSize = 20 } = query;
    const where: Prisma.CandidateWhereInput = {
      companyId,
      ...(jobPostingId ? { jobPostingId } : {}),
      ...(stage ? { stage: stage as any } : {}),
      ...(source ? { source } : {}),
      ...(skill ? { skills: { has: skill } } : {}),
      ...(tag ? { tags: { has: tag } } : {}),
      ...(recruiterId ? { recruiterId } : {}),
      ...(search
        ? { OR: [
            { name: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
            { candidateCode: { contains: search, mode: "insensitive" } },
            { currentEmployer: { contains: search, mode: "insensitive" } },
          ] }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.client.candidate.count({ where }),
      this.prisma.client.candidate.findMany({
        where,
        orderBy: { appliedDate: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          jobPosting: { select: { id: true, title: true, jobCode: true, department: true } },
          recruiter: { select: { id: true, name: true } },
        },
      }),
    ]);

    return { items, total, page, pageSize };
  }

  /** Candidates bucketed by stage — powers the kanban pipeline view. */
  async pipeline(companyId: string, jobPostingId?: string) {
    const candidates = await this.prisma.client.candidate.findMany({
      where: { companyId, ...(jobPostingId ? { jobPostingId } : {}) },
      orderBy: { stageUpdatedAt: "desc" },
      include: { jobPosting: { select: { id: true, title: true } } },
    });

    return CANDIDATE_STAGES.map((stage) => ({
      stage,
      candidates: candidates.filter((c) => c.stage === stage),
      count: candidates.filter((c) => c.stage === stage).length,
    }));
  }

  async findCandidate(companyId: string, id: string) {
    const candidate = await this.prisma.client.candidate.findFirst({
      where: { id, companyId },
      include: {
        jobPosting: { select: { id: true, title: true, jobCode: true, department: true, employment: true } },
        stageHistory: { orderBy: { createdAt: "desc" } },
        hiredEmployee: { select: { id: true, name: true, employeeCode: true } },
        recruiter: { select: { id: true, name: true } },
        education: { orderBy: { endYear: "desc" } },
        experience: { orderBy: { startDate: "desc" } },
        certifications: { orderBy: { issuedDate: "desc" } },
        tasks: { where: { status: "OPEN" }, orderBy: { dueDate: "asc" } },
      },
    });
    if (!candidate) throw new NotFoundException("Candidate not found.");
    return candidate;
  }

  async createCandidate(companyId: string, actorId: string, dto: UpsertCandidateDto) {
    await this.assertJob(companyId, dto.jobPostingId);
    const candidate = await this.prisma.client.candidate.create({
      data: {
        companyId,
        candidateCode: dto.candidateCode || `CAND-${Date.now().toString().slice(-6)}`,
        jobPostingId: dto.jobPostingId,
        name: dto.name,
        initials: initialsOf(dto.name),
        email: dto.email,
        phone: dto.phone,
        location: dto.location,
        source: dto.source,
        currentTitle: dto.currentTitle,
        currentEmployer: dto.currentEmployer,
        yearsExperience: dto.yearsExperience,
        expectedSalary: dto.expectedSalary,
        noticePeriod: dto.noticePeriod,
        linkedinUrl: dto.linkedinUrl,
        notes: dto.notes,
        rating: dto.rating,
        stage: dto.stage ?? "APPLIED",
        resumeS3Key: dto.resumeS3Key,
        resumeFileName: dto.resumeFileName,
        currentSalary: dto.currentSalary,
        portfolioUrl: dto.portfolioUrl,
        skills: dto.skills ?? [],
        tags: dto.tags ?? [],
        visaStatus: dto.visaStatus,
        workAuthorized: dto.workAuthorized,
        recruiterId: dto.recruiterId || null,
      },
    });
    await this.prisma.client.candidateStageEvent.create({
      data: { candidateId: candidate.id, fromStage: null, toStage: candidate.stage, movedById: actorId, note: "Application received" },
    });
    await this.auditService.log({ companyId, userId: actorId, action: "Created", module: "Recruitment", details: `Added candidate ${candidate.name} (${candidate.candidateCode})` });
    return candidate;
  }

  async updateCandidate(companyId: string, actorId: string, id: string, dto: UpsertCandidateDto) {
    await this.findCandidate(companyId, id);
    await this.assertJob(companyId, dto.jobPostingId);
    const candidate = await this.prisma.client.candidate.update({
      where: { id },
      data: {
        jobPostingId: dto.jobPostingId,
        name: dto.name,
        initials: initialsOf(dto.name),
        email: dto.email,
        phone: dto.phone,
        location: dto.location,
        source: dto.source,
        currentTitle: dto.currentTitle,
        currentEmployer: dto.currentEmployer,
        yearsExperience: dto.yearsExperience,
        expectedSalary: dto.expectedSalary,
        noticePeriod: dto.noticePeriod,
        linkedinUrl: dto.linkedinUrl,
        notes: dto.notes,
        rating: dto.rating,
        currentSalary: dto.currentSalary,
        portfolioUrl: dto.portfolioUrl,
        skills: dto.skills ?? [],
        tags: dto.tags ?? [],
        visaStatus: dto.visaStatus,
        workAuthorized: dto.workAuthorized,
        recruiterId: dto.recruiterId || null,
        ...(dto.resumeS3Key ? { resumeS3Key: dto.resumeS3Key, resumeFileName: dto.resumeFileName } : {}),
      },
    });
    await this.auditService.log({ companyId, userId: actorId, action: "Updated", module: "Recruitment", details: `Updated candidate ${candidate.candidateCode}` });
    return candidate;
  }

  /** Moves a candidate through the pipeline and records the transition. */
  async moveStage(companyId: string, actorId: string, id: string, dto: MoveStageDto) {
    const candidate = await this.findCandidate(companyId, id);
    if (candidate.stage === dto.toStage) return candidate;

    if (dto.toStage === "REJECTED" && !dto.rejectedReason?.trim()) {
      throw new BadRequestException("A reason is required when rejecting a candidate.");
    }
    if (dto.toStage === "HIRED") {
      throw new BadRequestException('Use the "hire" action to move a candidate to Hired — it also creates their employee record.');
    }

    const updated = await this.prisma.client.candidate.update({
      where: { id },
      data: {
        stage: dto.toStage,
        stageUpdatedAt: new Date(),
        rejectedReason: dto.toStage === "REJECTED" ? dto.rejectedReason : null,
      },
    });
    await this.prisma.client.candidateStageEvent.create({
      data: { candidateId: id, fromStage: candidate.stage, toStage: dto.toStage, note: dto.note ?? dto.rejectedReason, movedById: actorId },
    });
    await this.auditService.log({
      companyId, userId: actorId, action: "Moved stage", module: "Recruitment",
      details: `${candidate.name}: ${candidate.stage} → ${dto.toStage}`,
    });
    return updated;
  }

  /** Hires a candidate: creates a real Employee record and links it back. */
  async hire(companyId: string, actorId: string, id: string, dto: HireCandidateDto) {
    const candidate = await this.findCandidate(companyId, id);
    if (candidate.hiredEmployeeId) throw new BadRequestException("This candidate has already been hired.");

    const existing = await this.prisma.client.employee.findFirst({ where: { companyId, employeeCode: dto.employeeCode } });
    if (existing) throw new BadRequestException(`Employee ID "${dto.employeeCode}" is already in use.`);

    const employee = await this.prisma.client.employee.create({
      data: {
        companyId,
        employeeCode: dto.employeeCode,
        name: candidate.name,
        initials: candidate.initials,
        title: dto.title ?? candidate.jobPosting.title,
        department: candidate.jobPosting.department,
        employment: candidate.jobPosting.employment,
        email: candidate.email,
        phone: candidate.phone,
        address: candidate.location,
        startDate: new Date(dto.startDate),
        status: "ACTIVE",
        annualSalary: dto.annualSalary,
      },
    });

    const updated = await this.prisma.client.candidate.update({
      where: { id },
      data: { stage: "HIRED", stageUpdatedAt: new Date(), hiredEmployeeId: employee.id },
    });
    await this.prisma.client.candidateStageEvent.create({
      data: { candidateId: id, fromStage: candidate.stage, toStage: "HIRED", note: `Hired as ${employee.employeeCode}`, movedById: actorId },
    });
    await this.auditService.log({
      companyId, userId: actorId, action: "Hired", module: "Recruitment",
      details: `${candidate.name} hired as employee ${employee.employeeCode}`,
    });

    return { candidate: updated, employee };
  }

  async deleteCandidate(companyId: string, actorId: string, id: string) {
    const candidate = await this.findCandidate(companyId, id);
    await this.prisma.client.candidate.delete({ where: { id } });
    await this.auditService.log({ companyId, userId: actorId, action: "Deleted", module: "Recruitment", details: `Deleted candidate ${candidate.candidateCode}` });
    return { deleted: true };
  }

  private async assertJob(companyId: string, jobPostingId: string) {
    const job = await this.prisma.client.jobPosting.findFirst({ where: { id: jobPostingId, companyId } });
    if (!job) throw new NotFoundException("Job posting not found.");
    return job;
  }
}

function initialsOf(name: string) {
  return name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
}

// ---------------------------------------------------------------------------
// Candidate sub-records (education / experience / certifications)
// Kept in a separate injectable so the main service stays readable.
// ---------------------------------------------------------------------------


@Injectable()
export class CandidateProfileService {
  constructor(private prisma: PrismaService) {}

  private async assertCandidate(companyId: string, candidateId: string) {
    const c = await this.prisma.client.candidate.findFirst({ where: { id: candidateId, companyId } });
    if (!c) throw new NotFoundException("Candidate not found.");
    return c;
  }

  // ---- Education ----
  async addEducation(companyId: string, candidateId: string, dto: CandidateEducationDto) {
    await this.assertCandidate(companyId, candidateId);
    return this.prisma.client.candidateEducation.create({
      data: {
        candidateId,
        institution: dto.institution,
        degree: dto.degree,
        fieldOfStudy: dto.fieldOfStudy,
        startYear: dto.startYear,
        endYear: dto.endYear,
        grade: dto.grade,
      },
    });
  }

  async deleteEducation(companyId: string, candidateId: string, id: string) {
    await this.assertCandidate(companyId, candidateId);
    await this.prisma.client.candidateEducation.delete({ where: { id } });
    return { deleted: true };
  }

  // ---- Experience ----
  async addExperience(companyId: string, candidateId: string, dto: CandidateExperienceDto) {
    await this.assertCandidate(companyId, candidateId);
    return this.prisma.client.candidateExperience.create({
      data: {
        candidateId,
        company: dto.company,
        title: dto.title,
        location: dto.location,
        startDate: dto.startDate ? new Date(dto.startDate) : null,
        endDate: dto.isCurrent ? null : dto.endDate ? new Date(dto.endDate) : null,
        isCurrent: dto.isCurrent ?? false,
        description: dto.description,
      },
    });
  }

  async deleteExperience(companyId: string, candidateId: string, id: string) {
    await this.assertCandidate(companyId, candidateId);
    await this.prisma.client.candidateExperience.delete({ where: { id } });
    return { deleted: true };
  }

  // ---- Certifications ----
  async addCertification(companyId: string, candidateId: string, dto: CandidateCertificationDto) {
    await this.assertCandidate(companyId, candidateId);
    return this.prisma.client.candidateCertification.create({
      data: {
        candidateId,
        name: dto.name,
        issuer: dto.issuer,
        issuedDate: dto.issuedDate ? new Date(dto.issuedDate) : null,
        expiryDate: dto.expiryDate ? new Date(dto.expiryDate) : null,
        credentialId: dto.credentialId,
        credentialUrl: dto.credentialUrl,
      },
    });
  }

  async deleteCertification(companyId: string, candidateId: string, id: string) {
    await this.assertCandidate(companyId, candidateId);
    await this.prisma.client.candidateCertification.delete({ where: { id } });
    return { deleted: true };
  }

  /** Distinct skills and tags across all candidates — powers filter dropdowns. */
  async facets(companyId: string) {
    const rows = await this.prisma.client.candidate.findMany({
      where: { companyId },
      select: { skills: true, tags: true },
    });
    const skills = new Set<string>();
    const tags = new Set<string>();
    rows.forEach((r) => {
      r.skills.forEach((s) => skills.add(s));
      r.tags.forEach((t) => tags.add(t));
    });
    return { skills: [...skills].sort(), tags: [...tags].sort() };
  }
}

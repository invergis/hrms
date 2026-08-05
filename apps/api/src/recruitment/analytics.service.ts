import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CandidateStage } from "@prisma/client";

const PIPELINE_ORDER: CandidateStage[] = ["APPLIED", "SCREENING", "INTERVIEW", "OFFER", "HIRED"];

@Injectable()
export class RecruitmentAnalyticsService {
  constructor(private prisma: PrismaService) {}

  /** Everything the recruitment dashboard needs, in one round trip. */
  async dashboard(companyId: string) {
    const [requirements, candidates, stageEvents, employees] = await Promise.all([
      // Requirements replaced job postings as the unit of open work.
      this.prisma.client.requirement.findMany({
        where: { companyId },
        select: { id: true, title: true, status: true, positions: true, receivedDate: true },
      }),
      this.prisma.client.candidate.findMany({
        where: { companyId },
        select: {
          id: true, stage: true, source: true, appliedDate: true, recruiterId: true,
          recruiter: { select: { id: true, name: true } },
        },
      }),
      this.prisma.client.candidateStageEvent.findMany({
        where: { candidate: { companyId } },
        select: { candidateId: true, fromStage: true, toStage: true, createdAt: true },
        orderBy: { createdAt: "asc" },
      }),
      this.prisma.client.employee.count({ where: { companyId, deleted: "NONE" } }),
    ]);

    return {
      positions: this.positions(requirements),
      candidatesByStage: this.candidatesByStage(candidates),
      funnel: this.funnel(candidates, stageEvents),
      timeToHire: this.timeToHire(stageEvents),
      offerAcceptance: this.offerAcceptance(stageEvents),
      sourcePerformance: this.sourcePerformance(candidates),
      recruiterPerformance: this.recruiterPerformance(candidates),
      monthlyTrend: this.monthlyTrend(candidates, stageEvents),
    };
  }

  private positions(requirements: any[]) {
    return {
      open: requirements.filter((r) => r.status === "OPEN").length,
      closed: requirements.filter((r) => ["CLOSED", "FILLED"].includes(r.status)).length,
      onHold: requirements.filter((r) => r.status === "ON_HOLD").length,
      draft: requirements.filter((r) => r.status === "SUBMITTED").length,
      totalOpenings: requirements.filter((r) => r.status === "OPEN").reduce((s, r) => s + r.positions, 0),
    };
  }

  private candidatesByStage(candidates: any[]) {
    const stages: CandidateStage[] = ["APPLIED", "SCREENING", "INTERVIEW", "OFFER", "HIRED", "REJECTED"];
    return stages.map((stage) => ({ stage, count: candidates.filter((c) => c.stage === stage).length }));
  }

  /** Funnel counts how many candidates ever *reached* each stage, not just
   *  where they sit now — so conversion rates between stages make sense. */
  private funnel(candidates: any[], events: any[]) {
    const reached = new Map<CandidateStage, Set<string>>();
    PIPELINE_ORDER.forEach((s) => reached.set(s, new Set()));

    // A candidate at a later stage must have passed through the earlier ones,
    // whether or not every transition was recorded. Counting only logged
    // events produced impossible funnels — 8 hires from 4 offers — because
    // records created directly at a later stage had no intermediate history.
    const stageIndex = (stage: CandidateStage) => PIPELINE_ORDER.indexOf(stage);

    const markUpTo = (candidateId: string, stage: CandidateStage) => {
      const idx = stageIndex(stage);
      if (idx === -1) return; // REJECTED and other off-pipeline stages
      for (let i = 0; i <= idx; i++) {
        reached.get(PIPELINE_ORDER[i])!.add(candidateId);
      }
    };

    candidates.forEach((c) => {
      reached.get("APPLIED")!.add(c.id);
      markUpTo(c.id, c.stage);
    });
    events.forEach((e) => markUpTo(e.candidateId, e.toStage));

    const rows = PIPELINE_ORDER.map((stage) => ({ stage, count: reached.get(stage)!.size }));
    return rows.map((r, i) => ({
      ...r,
      conversionFromPrevious:
        i === 0 || rows[i - 1].count === 0
          ? null
          // Each stage is a subset of the one before it now, so this can no
          // longer exceed 100%.
          : (r.count / rows[i - 1].count) * 100,
    }));
  }

  /** Median and average days from application to hire. */
  private timeToHire(events: any[]) {
    const firstSeen = new Map<string, Date>();
    const hiredAt = new Map<string, Date>();

    events.forEach((e) => {
      if (!firstSeen.has(e.candidateId)) firstSeen.set(e.candidateId, e.createdAt);
      if (e.toStage === "HIRED") hiredAt.set(e.candidateId, e.createdAt);
    });

    const durations: number[] = [];
    hiredAt.forEach((hired, candidateId) => {
      const start = firstSeen.get(candidateId);
      if (start) durations.push((hired.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    });

    if (durations.length === 0) return { averageDays: null, medianDays: null, sampleSize: 0 };

    const sorted = [...durations].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return {
      averageDays: durations.reduce((s, d) => s + d, 0) / durations.length,
      medianDays: sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2,
      sampleSize: durations.length,
    };
  }

  /** Of candidates who reached OFFER, how many went on to HIRED. */
  private offerAcceptance(events: any[]) {
    const reachedOffer = new Set(events.filter((e) => e.toStage === "OFFER").map((e) => e.candidateId));
    const hired = new Set(events.filter((e) => e.toStage === "HIRED").map((e) => e.candidateId));
    const accepted = [...reachedOffer].filter((id) => hired.has(id)).length;
    const rejectedAfterOffer = events.filter(
      (e) => e.toStage === "REJECTED" && reachedOffer.has(e.candidateId),
    ).length;

    return {
      offersMade: reachedOffer.size,
      accepted,
      declined: rejectedAfterOffer,
      acceptanceRate: reachedOffer.size ? (accepted / reachedOffer.size) * 100 : null,
    };
  }

  private sourcePerformance(candidates: any[]) {
    const map = new Map<string, { source: string; total: number; hired: number; inPipeline: number }>();
    candidates.forEach((c) => {
      const key = c.source || "Unspecified";
      if (!map.has(key)) map.set(key, { source: key, total: 0, hired: 0, inPipeline: 0 });
      const row = map.get(key)!;
      row.total++;
      if (c.stage === "HIRED") row.hired++;
      if (!["HIRED", "REJECTED"].includes(c.stage)) row.inPipeline++;
    });
    return [...map.values()]
      .map((r) => ({ ...r, hireRate: r.total ? (r.hired / r.total) * 100 : 0 }))
      .sort((a, b) => b.total - a.total);
  }

  private recruiterPerformance(candidates: any[]) {
    const map = new Map<string, { recruiterId: string; name: string; assigned: number; hired: number; inPipeline: number }>();
    candidates.forEach((c) => {
      if (!c.recruiterId) return;
      if (!map.has(c.recruiterId)) {
        map.set(c.recruiterId, { recruiterId: c.recruiterId, name: c.recruiter?.name ?? "Unknown", assigned: 0, hired: 0, inPipeline: 0 });
      }
      const row = map.get(c.recruiterId)!;
      row.assigned++;
      if (c.stage === "HIRED") row.hired++;
      if (!["HIRED", "REJECTED"].includes(c.stage)) row.inPipeline++;
    });
    return [...map.values()]
      .map((r) => ({ ...r, hireRate: r.assigned ? (r.hired / r.assigned) * 100 : 0 }))
      .sort((a, b) => b.hired - a.hired);
  }

  /** Applications vs hires by month, last 6 months. */
  private monthlyTrend(candidates: any[], events: any[]) {
    const buckets = new Map<string, { month: string; applications: number; hires: number }>();
    const bucket = (d: Date) => {
      const key = d.toISOString().slice(0, 7);
      if (!buckets.has(key)) buckets.set(key, { month: key, applications: 0, hires: 0 });
      return buckets.get(key)!;
    };

    candidates.forEach((c) => bucket(c.appliedDate).applications++);
    events.filter((e) => e.toStage === "HIRED").forEach((e) => bucket(e.createdAt).hires++);

    return [...buckets.values()]
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6)
      .map((b) => ({
        ...b,
        label: new Date(`${b.month}-01T00:00:00`).toLocaleDateString("en-US", { month: "short" }),
      }));
  }
}

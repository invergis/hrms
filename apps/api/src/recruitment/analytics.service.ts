import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CandidateStage } from "@prisma/client";

const REACHED_INTERVIEW: CandidateStage[] = ["INTERVIEW", "OFFER", "HIRED"];

@Injectable()
export class RecruitmentAnalyticsService {
  constructor(private prisma: PrismaService) {}

  /** Everything the recruitment dashboard needs, in one round trip.
   *  `days` is the dashboard date filter — when set, it scopes candidate-facing
   *  breakdowns to candidates who applied in that window and offer outcomes to
   *  offers made in that window. Recruiter "interviewed" lookups and the
   *  monthly trend chart always consider full history, since they're
   *  inherently longer-range views. Omitting `days` preserves the original
   *  all-time behaviour. */
  async dashboard(companyId: string, days?: number) {
    const [allCandidates, allEvents] = await Promise.all([
      this.prisma.client.candidate.findMany({
        where: { companyId },
        select: {
          id: true, stage: true, source: true, recruiterId: true, appliedDate: true,
          recruiter: { select: { id: true, name: true } },
        },
      }),
      this.prisma.client.candidateStageEvent.findMany({
        where: { candidate: { companyId } },
        select: { candidateId: true, toStage: true, createdAt: true },
        orderBy: { createdAt: "asc" },
      }),
    ]);

    const cutoff = days ? new Date(Date.now() - days * 24 * 60 * 60 * 1000) : null;
    const candidates = cutoff ? allCandidates.filter((c) => c.appliedDate >= cutoff) : allCandidates;
    const eventsInWindow = cutoff ? allEvents.filter((e) => e.createdAt >= cutoff) : allEvents;

    return {
      candidatesByStage: this.candidatesByStage(candidates),
      offerOutcomes: this.offerOutcomes(eventsInWindow),
      sourcePerformance: this.sourcePerformance(candidates),
      recruiterPerformance: this.recruiterPerformance(candidates, allEvents),
      monthlyHiringTrend: this.monthlyHiringTrend(allEvents),
    };
  }

  private candidatesByStage(candidates: any[]) {
    const stages: CandidateStage[] = ["APPLIED", "SCREENING", "INTERVIEW", "OFFER", "HIRED", "REJECTED"];
    return stages.map((stage) => ({ stage, count: candidates.filter((c) => c.stage === stage).length }));
  }

  /** Of candidates who reached OFFER, how many went on to HIRED vs REJECTED. */
  private offerOutcomes(events: any[]) {
    const reachedOffer = new Set(events.filter((e) => e.toStage === "OFFER").map((e) => e.candidateId));
    const hired = new Set(events.filter((e) => e.toStage === "HIRED").map((e) => e.candidateId));
    const accepted = [...reachedOffer].filter((id) => hired.has(id)).length;
    const declined = events.filter(
      (e) => e.toStage === "REJECTED" && reachedOffer.has(e.candidateId),
    ).length;

    return { offersMade: reachedOffer.size, accepted, declined };
  }

  private sourcePerformance(candidates: any[]) {
    const map = new Map<string, number>();
    candidates.forEach((c) => {
      const key = c.source || "Unspecified";
      map.set(key, (map.get(key) ?? 0) + 1);
    });
    return [...map.entries()]
      .map(([source, total]) => ({ source, total }))
      .sort((a, b) => b.total - a.total);
  }

  private recruiterPerformance(candidates: any[], events: any[]) {
    const reachedInterview = new Set(
      events.filter((e) => REACHED_INTERVIEW.includes(e.toStage as CandidateStage)).map((e) => e.candidateId),
    );

    const map = new Map<string, { recruiterId: string; name: string; candidates: number; interviewed: number; placements: number }>();
    candidates.forEach((c) => {
      if (!c.recruiterId) return;
      if (!map.has(c.recruiterId)) {
        map.set(c.recruiterId, { recruiterId: c.recruiterId, name: c.recruiter?.name ?? "Unknown", candidates: 0, interviewed: 0, placements: 0 });
      }
      const row = map.get(c.recruiterId)!;
      row.candidates++;
      if (reachedInterview.has(c.id) || REACHED_INTERVIEW.includes(c.stage)) row.interviewed++;
      if (c.stage === "HIRED") row.placements++;
    });

    return [...map.values()].sort((a, b) => b.placements - a.placements);
  }

  /** Hires per month, last 6 calendar months (zero-filled). */
  private monthlyHiringTrend(events: any[]) {
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      return { key: d.toISOString().slice(0, 7), label: d.toLocaleDateString("en-US", { month: "short" }) };
    });

    const counts = new Map<string, number>();
    events.filter((e) => e.toStage === "HIRED").forEach((e) => {
      const key = new Date(e.createdAt).toISOString().slice(0, 7);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });

    return months.map((m) => ({ month: m.label, hires: counts.get(m.key) ?? 0 }));
  }
}

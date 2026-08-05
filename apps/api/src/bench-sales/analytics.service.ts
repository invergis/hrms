import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

const DAY = 86400000;
const daysBetween = (a: Date, b: Date) => Math.floor((b.getTime() - a.getTime()) / DAY);

/** Aggregations for the Bench Sales dashboard and report suite. Everything is
 *  computed from live records rather than stored counters, so numbers can
 *  never drift out of sync with the underlying data. */
@Injectable()
export class BenchAnalyticsService {
  constructor(private prisma: PrismaService) {}

  private async loadAll(companyId: string) {
    const [consultants, submissions, interviews, statusEvents, vendors, clients, requirements] = await Promise.all([
      this.prisma.client.consultant.findMany({
        where: { companyId, isArchived: false },
        include: {
          recruiter: { select: { id: true, name: true } },
          accountManager: { select: { id: true, name: true } },
        },
      }),
      this.prisma.client.submission.findMany({
        where: { companyId },
        include: {
          consultant: { select: { id: true, firstName: true, lastName: true, primarySkill: true } },
          vendor: { select: { id: true, name: true } },
          client: { select: { id: true, name: true } },
          recruiter: { select: { id: true, name: true } },
        },
      }),
      this.prisma.client.interview.findMany({
        where: { companyId },
        include: {
          consultant: { select: { id: true, firstName: true, lastName: true } },
          client: { select: { id: true, name: true } },
          vendor: { select: { id: true, name: true } },
        },
      }),
      this.prisma.client.submissionStatusEvent.findMany({
        where: { submission: { companyId } },
        orderBy: { createdAt: "asc" },
      }),
      this.prisma.client.vendor.findMany({ where: { companyId } }),
      this.prisma.client.client.findMany({ where: { companyId } }),
      this.prisma.client.requirement.findMany({ where: { companyId } }),
    ]);
    return { consultants, submissions, interviews, statusEvents, vendors, clients, requirements };
  }

  async dashboard(companyId: string) {
    const now = new Date();
    const startOfDay = new Date(now.toDateString());
    const { consultants, submissions, interviews, statusEvents } = await this.loadAll(companyId);

    const since = (days: number) => new Date(now.getTime() - days * DAY);
    const group = <T>(rows: T[], key: (r: T) => string | null | undefined) => {
      const m = new Map<string, number>();
      rows.forEach((r) => {
        const k = key(r) || "Unspecified";
        m.set(k, (m.get(k) ?? 0) + 1);
      });
      return [...m.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
    };

    const benchBucket = (min: number, max?: number) =>
      consultants.filter((c) => {
        if (!c.benchSince) return false;
        const d = daysBetween(c.benchSince, now);
        return d >= min && (max === undefined || d <= max);
      }).length;

    const placedSubs = submissions.filter((s) => s.status === "PLACED");
    const offersReceived = submissions.filter((s) => ["OFFER_RECEIVED", "OFFER_ACCEPTED", "PLACED"].includes(s.status));
    const offersAccepted = submissions.filter((s) => ["OFFER_ACCEPTED", "PLACED"].includes(s.status));

    // Top-N helper over a keyed aggregate with submissions + placements.
    const performance = <T>(rows: typeof submissions, key: (s: (typeof submissions)[number]) => { id: string; name: string } | null | undefined) => {
      const m = new Map<string, { id: string; name: string; submissions: number; placements: number; interviews: number }>();
      rows.forEach((s) => {
        const k = key(s);
        if (!k) return;
        if (!m.has(k.id)) m.set(k.id, { id: k.id, name: k.name, submissions: 0, placements: 0, interviews: 0 });
        const row = m.get(k.id)!;
        row.submissions++;
        if (s.status === "PLACED") row.placements++;
        if (["INTERVIEW_SCHEDULED", "INTERVIEW_COMPLETED", "SELECTED", "OFFER_RECEIVED", "OFFER_ACCEPTED", "PLACED"].includes(s.status)) {
          row.interviews++;
        }
      });
      return [...m.values()]
        .map((r) => ({ ...r, placementRate: r.submissions ? (r.placements / r.submissions) * 100 : 0 }))
        .sort((a, b) => b.placements - a.placements || b.submissions - a.submissions);
    };

    return {
      consultantMetrics: {
        total: consultants.length,
        activeBench: consultants.filter((c) => ["ACTIVE", "MARKETING", "SUBMITTED", "INTERVIEW"].includes(c.marketingStatus)).length,
        marketing: consultants.filter((c) => c.marketingStatus === "MARKETING").length,
        availableToday: consultants.filter((c) => c.availableFrom && c.availableFrom <= now).length,
        placed: consultants.filter((c) => c.marketingStatus === "PLACED").length,
        byVisa: group(consultants, (c) => c.visaType),
        byTechnology: group(consultants, (c) => c.primarySkill),
        byLocation: group(consultants, (c) => (c.city && c.state ? `${c.city}, ${c.state}` : c.state)),
        byExperience: [
          { label: "0-3 years", count: consultants.filter((c) => Number(c.totalExperience ?? 0) <= 3).length },
          { label: "4-7 years", count: consultants.filter((c) => Number(c.totalExperience ?? 0) > 3 && Number(c.totalExperience ?? 0) <= 7).length },
          { label: "8-12 years", count: consultants.filter((c) => Number(c.totalExperience ?? 0) > 7 && Number(c.totalExperience ?? 0) <= 12).length },
          { label: "12+ years", count: consultants.filter((c) => Number(c.totalExperience ?? 0) > 12).length },
        ],
        benchAging: {
          "0-30": benchBucket(0, 30),
          "31-60": benchBucket(31, 60),
          "61-90": benchBucket(61, 90),
          "90+": benchBucket(91),
        },
      },

      marketingMetrics: {
        daily: submissions.filter((s) => s.submissionDate >= startOfDay).length,
        weekly: submissions.filter((s) => s.submissionDate >= since(7)).length,
        monthly: submissions.filter((s) => s.submissionDate >= since(30)).length,
        total: submissions.length,
        trend: this.monthlyTrend(submissions, statusEvents),
      },

      interviewMetrics: {
        scheduled: interviews.filter((i) => i.scheduledAt >= now).length,
        completed: interviews.filter((i) => i.result !== "PENDING").length,
        offersReceived: offersReceived.length,
        offersAccepted: offersAccepted.length,
        placements: placedSubs.length,
        rejections: submissions.filter((s) => s.status === "REJECTED").length,
        offerAcceptanceRate: offersReceived.length ? (offersAccepted.length / offersReceived.length) * 100 : null,
        interviewConversionRate: (() => {
          const done = interviews.filter((i) => i.result !== "PENDING");
          const sel = interviews.filter((i) => i.result === "SELECTED");
          return done.length ? (sel.length / done.length) * 100 : null;
        })(),
      },

      businessMetrics: {
        topVendors: performance(submissions, (s) => s.vendor).slice(0, 8),
        topClients: performance(submissions, (s) => s.client).slice(0, 8),
        topRecruiters: performance(submissions, (s) => s.recruiter).slice(0, 8),
        topTechnologies: (() => {
          const m = new Map<string, { label: string; submissions: number; placements: number }>();
          submissions.forEach((s) => {
            const k = s.consultant.primarySkill || "Unspecified";
            if (!m.has(k)) m.set(k, { label: k, submissions: 0, placements: 0 });
            const row = m.get(k)!;
            row.submissions++;
            if (s.status === "PLACED") row.placements++;
          });
          return [...m.values()].sort((a, b) => b.submissions - a.submissions).slice(0, 8);
        })(),
      },

      funnel: this.funnel(submissions, statusEvents),
      timeToPlace: this.timeToPlace(submissions, statusEvents),
      visaAlerts: this.visaAlerts(consultants, now),
    };
  }

  /** Submissions and placements by month, last 6 months. */
  private monthlyTrend(submissions: any[], statusEvents: any[]) {
    const buckets = new Map<string, { month: string; submissions: number; placements: number }>();
    const bucket = (d: Date) => {
      const key = d.toISOString().slice(0, 7);
      if (!buckets.has(key)) buckets.set(key, { month: key, submissions: 0, placements: 0 });
      return buckets.get(key)!;
    };
    submissions.forEach((s) => bucket(s.submissionDate).submissions++);
    statusEvents.filter((e) => e.toStatus === "PLACED").forEach((e) => bucket(e.createdAt).placements++);

    return [...buckets.values()]
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6)
      .map((b) => ({ ...b, label: new Date(`${b.month}-01T00:00:00`).toLocaleDateString("en-US", { month: "short" }) }));
  }

  /** How many submissions ever *reached* each stage — the basis for real
   *  conversion percentages rather than a snapshot of current statuses. */
  private funnel(submissions: any[], statusEvents: any[]) {
    const STAGES = ["SUBMITTED", "SHORTLISTED", "INTERVIEW_SCHEDULED", "SELECTED", "OFFER_RECEIVED", "PLACED"];
    const reached = new Map<string, Set<string>>();
    STAGES.forEach((s) => reached.set(s, new Set()));

    // A submission at a later status must have passed the earlier ones, even
    // if every transition wasn't logged. Counting recorded events alone gave
    // impossible conversion rates above 100%.
    const markUpTo = (submissionId: string, status: string) => {
      const idx = STAGES.indexOf(status);
      if (idx === -1) return; // REJECTED, ON_HOLD and similar sit outside the funnel
      for (let i = 0; i <= idx; i++) reached.get(STAGES[i])!.add(submissionId);
    };

    submissions.forEach((s) => {
      if (s.status !== "DRAFT") reached.get("SUBMITTED")!.add(s.id);
      markUpTo(s.id, s.status);
    });
    statusEvents.forEach((e) => markUpTo(e.submissionId, e.toStatus));

    const rows = STAGES.map((stage) => ({ stage, count: reached.get(stage)!.size }));
    return rows.map((r, i) => ({
      ...r,
      conversionFromPrevious: i === 0 || rows[i - 1].count === 0 ? null : (r.count / rows[i - 1].count) * 100,
    }));
  }

  /** Median/average days from submission to placement. */
  private timeToPlace(submissions: any[], statusEvents: any[]) {
    const placedAt = new Map<string, Date>();
    statusEvents.filter((e) => e.toStatus === "PLACED").forEach((e) => placedAt.set(e.submissionId, e.createdAt));

    const durations: number[] = [];
    submissions.forEach((s) => {
      const placed = placedAt.get(s.id);
      if (placed) durations.push(daysBetween(s.submissionDate, placed));
    });

    if (!durations.length) return { averageDays: null, medianDays: null, sampleSize: 0 };
    const sorted = [...durations].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return {
      averageDays: durations.reduce((a, b) => a + b, 0) / durations.length,
      medianDays: sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2,
      sampleSize: durations.length,
    };
  }

  private visaAlerts(consultants: any[], now: Date) {
    const within = (days: number) =>
      consultants.filter((c) => c.visaExpiry && c.visaExpiry >= now && c.visaExpiry <= new Date(now.getTime() + days * DAY));
    return {
      expiring30: within(30).length,
      expiring60: within(60).length,
      expiring90: within(90).length,
      expired: consultants.filter((c) => c.visaExpiry && c.visaExpiry < now).length,
    };
  }

  // ============================== REPORTS ==============================

  /** Every report is a { columns, rows } shape so one UI component can render
   *  all of them, and CSV export works uniformly. */
  async report(companyId: string, type: string, filters: { dateFrom?: string; dateTo?: string; search?: string }) {
    const { consultants, submissions, interviews, statusEvents, vendors, clients } = await this.loadAll(companyId);
    const now = new Date();
    const from = filters.dateFrom ? new Date(filters.dateFrom) : null;
    const to = filters.dateTo ? new Date(filters.dateTo) : null;
    const inRange = (d: Date) => (!from || d >= from) && (!to || d <= to);

    const subs = submissions.filter((s) => inRange(s.submissionDate));
    const ivs = interviews.filter((i) => inRange(i.scheduledAt));
    const name = (c: any) => `${c.firstName} ${c.lastName}`;
    const money = (n: any) => (n == null ? "" : Number(n));

    const R = (columns: string[], rows: unknown[][]) => ({ type, columns, rows, generatedAt: now.toISOString() });

    switch (type) {
      // ---------------- Consultant reports ----------------
      case "consultant-availability":
        return R(
          ["Consultant", "Code", "Primary skill", "Experience", "Visa", "Available from", "Status", "Location"],
          consultants
            .filter((c) => ["ACTIVE", "MARKETING", "HOLD"].includes(c.marketingStatus))
            .map((c) => [name(c), c.consultantCode, c.primarySkill ?? "", Number(c.totalExperience ?? 0),
              c.visaType ?? "", c.availableFrom?.toISOString().slice(0, 10) ?? "", c.marketingStatus,
              [c.city, c.state].filter(Boolean).join(", ")]),
        );

      case "bench-aging":
        return R(
          ["Consultant", "Code", "Bench since", "Days on bench", "Bucket", "Primary skill", "Recruiter", "Status"],
          consultants
            .filter((c) => c.benchSince)
            .map((c) => {
              const d = daysBetween(c.benchSince!, now);
              const bucket = d <= 30 ? "0-30" : d <= 60 ? "31-60" : d <= 90 ? "61-90" : "90+";
              return [name(c), c.consultantCode, c.benchSince!.toISOString().slice(0, 10), d, bucket,
                c.primarySkill ?? "", c.recruiter?.name ?? "", c.marketingStatus];
            })
            .sort((a, b) => Number(b[3]) - Number(a[3])),
        );

      case "visa-expiry":
        return R(
          ["Consultant", "Code", "Visa type", "Visa expiry", "Days remaining", "I-94", "EAD", "OPT", "Sponsorship required"],
          consultants
            .filter((c) => c.visaExpiry)
            .map((c) => [name(c), c.consultantCode, c.visaType ?? "", c.visaExpiry!.toISOString().slice(0, 10),
              daysBetween(now, c.visaExpiry!), c.i94Expiry?.toISOString().slice(0, 10) ?? "",
              c.eadExpiry?.toISOString().slice(0, 10) ?? "", c.optExpiry?.toISOString().slice(0, 10) ?? "",
              c.sponsorshipRequired ? "Yes" : "No"])
            .sort((a, b) => Number(a[4]) - Number(b[4])),
        );

      case "resume-update":
        return R(
          ["Consultant", "Code", "Resume updated", "Days since update", "Status", "Recruiter"],
          consultants.map((c) => [name(c), c.consultantCode,
            c.resumeUpdatedAt?.toISOString().slice(0, 10) ?? "Never",
            c.resumeUpdatedAt ? daysBetween(c.resumeUpdatedAt, now) : "",
            c.marketingStatus, c.recruiter?.name ?? ""])
            .sort((a, b) => (Number(b[3]) || 9999) - (Number(a[3]) || 9999)),
        );

      case "skills-inventory": {
        const m = new Map<string, { skill: string; count: number; available: number; placed: number }>();
        consultants.forEach((c) => {
          const skills = new Set([c.primarySkill, ...c.secondarySkills, ...c.technologyStack].filter(Boolean) as string[]);
          skills.forEach((sk) => {
            if (!m.has(sk)) m.set(sk, { skill: sk, count: 0, available: 0, placed: 0 });
            const row = m.get(sk)!;
            row.count++;
            if (c.availableFrom && c.availableFrom <= now) row.available++;
            if (c.marketingStatus === "PLACED") row.placed++;
          });
        });
        return R(["Skill", "Consultants", "Available now", "Placed"],
          [...m.values()].sort((a, b) => b.count - a.count).map((r) => [r.skill, r.count, r.available, r.placed]));
      }

      // ---------------- Marketing reports ----------------
      case "daily-marketing":
      case "weekly-marketing":
      case "monthly-marketing": {
        const days = type === "daily-marketing" ? 1 : type === "weekly-marketing" ? 7 : 30;
        const cutoff = new Date(now.getTime() - days * DAY);
        const scoped = submissions.filter((s) => s.submissionDate >= cutoff);
        return R(
          ["Date", "Submission", "Consultant", "Client", "Vendor", "Recruiter", "Bill rate", "Status"],
          scoped.map((s) => [s.submissionDate.toISOString().slice(0, 10), s.submissionCode, name(s.consultant),
            s.client?.name ?? "", s.vendor?.name ?? "", s.recruiter?.name ?? "", money(s.billRate), s.status]),
        );
      }

      case "submission":
        return R(
          ["Submission", "Date", "Consultant", "Requirement", "Client", "Vendor", "Prime vendor", "Recruiter", "Bill rate", "Pay rate", "Margin", "Status"],
          subs.map((s) => [s.submissionCode, s.submissionDate.toISOString().slice(0, 10), name(s.consultant),
            s.requirementId ?? "", s.client?.name ?? "", s.vendor?.name ?? "", s.primeVendorId ?? "",
            s.recruiter?.name ?? "", money(s.billRate), money(s.payRate), money(s.margin), s.status]),
        );

      case "submission-success-rate": {
        const m = new Map<string, { label: string; total: number; placed: number; rejected: number }>();
        subs.forEach((s) => {
          const k = s.recruiter?.name ?? "Unassigned";
          if (!m.has(k)) m.set(k, { label: k, total: 0, placed: 0, rejected: 0 });
          const row = m.get(k)!;
          row.total++;
          if (s.status === "PLACED") row.placed++;
          if (s.status === "REJECTED") row.rejected++;
        });
        return R(["Recruiter", "Submissions", "Placed", "Rejected", "Success rate %"],
          [...m.values()].map((r) => [r.label, r.total, r.placed, r.rejected,
            r.total ? ((r.placed / r.total) * 100).toFixed(1) : "0.0"]));
      }

      case "vendor-response": {
        const m = new Map<string, { label: string; total: number; responded: number; placed: number }>();
        subs.forEach((s) => {
          const k = s.vendor?.name ?? "No vendor";
          if (!m.has(k)) m.set(k, { label: k, total: 0, responded: 0, placed: 0 });
          const row = m.get(k)!;
          row.total++;
          if (!["DRAFT", "SUBMITTED"].includes(s.status)) row.responded++;
          if (s.status === "PLACED") row.placed++;
        });
        return R(["Vendor", "Submissions", "Responded", "Response rate %", "Placements"],
          [...m.values()].sort((a, b) => b.total - a.total).map((r) => [r.label, r.total, r.responded,
            r.total ? ((r.responded / r.total) * 100).toFixed(1) : "0.0", r.placed]));
      }

      // ---------------- Interview reports ----------------
      case "interview":
        return R(
          ["Interview", "Consultant", "Round", "Type", "Scheduled", "Client", "Vendor", "Interviewer", "Result"],
          ivs.map((i) => [i.interviewCode, name(i.consultant), i.round, i.interviewType,
            i.scheduledAt.toISOString().slice(0, 16).replace("T", " "), i.client?.name ?? "",
            i.vendor?.name ?? "", i.interviewerName ?? "", i.result]),
        );

      case "interview-conversion": {
        const done = ivs.filter((i) => i.result !== "PENDING");
        const byRound = new Map<number, { round: number; total: number; selected: number; rejected: number }>();
        done.forEach((i) => {
          if (!byRound.has(i.round)) byRound.set(i.round, { round: i.round, total: 0, selected: 0, rejected: 0 });
          const row = byRound.get(i.round)!;
          row.total++;
          if (i.result === "SELECTED") row.selected++;
          if (i.result === "REJECTED") row.rejected++;
        });
        return R(["Round", "Completed", "Selected", "Rejected", "Conversion %"],
          [...byRound.values()].sort((a, b) => a.round - b.round).map((r) => [`Round ${r.round}`, r.total, r.selected,
            r.rejected, r.total ? ((r.selected / r.total) * 100).toFixed(1) : "0.0"]));
      }

      case "offer":
        return R(
          ["Submission", "Consultant", "Client", "Vendor", "Bill rate", "Pay rate", "Margin", "Status", "Date"],
          subs.filter((s) => ["OFFER_RECEIVED", "OFFER_ACCEPTED", "PLACED"].includes(s.status))
            .map((s) => [s.submissionCode, name(s.consultant), s.client?.name ?? "", s.vendor?.name ?? "",
              money(s.billRate), money(s.payRate), money(s.margin), s.status,
              s.submissionDate.toISOString().slice(0, 10)]),
        );

      case "placement":
        return R(
          ["Submission", "Consultant", "Client", "Vendor", "Bill rate", "Pay rate", "Margin/hr", "Est. annual margin", "Placed date"],
          subs.filter((s) => s.status === "PLACED").map((s) => {
            const placedEvent = statusEvents.find((e) => e.submissionId === s.id && e.toStatus === "PLACED");
            const annual = Number(s.margin ?? 0) * 2080; // 40h × 52w
            return [s.submissionCode, name(s.consultant), s.client?.name ?? "", s.vendor?.name ?? "",
              money(s.billRate), money(s.payRate), money(s.margin), annual.toFixed(0),
              placedEvent?.createdAt.toISOString().slice(0, 10) ?? ""];
          }),
        );

      // ---------------- Financial reports ----------------
      case "revenue-by-consultant": {
        const m = new Map<string, { label: string; placements: number; billTotal: number; marginTotal: number }>();
        subs.filter((s) => s.status === "PLACED").forEach((s) => {
          const k = name(s.consultant);
          if (!m.has(k)) m.set(k, { label: k, placements: 0, billTotal: 0, marginTotal: 0 });
          const row = m.get(k)!;
          row.placements++;
          row.billTotal += Number(s.billRate ?? 0) * 2080;
          row.marginTotal += Number(s.margin ?? 0) * 2080;
        });
        return R(["Consultant", "Placements", "Est. annual billing", "Est. annual margin"],
          [...m.values()].sort((a, b) => b.marginTotal - a.marginTotal)
            .map((r) => [r.label, r.placements, r.billTotal.toFixed(0), r.marginTotal.toFixed(0)]));
      }

      case "revenue-by-vendor": {
        const m = new Map<string, { label: string; placements: number; billTotal: number; marginTotal: number }>();
        subs.filter((s) => s.status === "PLACED").forEach((s) => {
          const k = s.vendor?.name ?? "No vendor";
          if (!m.has(k)) m.set(k, { label: k, placements: 0, billTotal: 0, marginTotal: 0 });
          const row = m.get(k)!;
          row.placements++;
          row.billTotal += Number(s.billRate ?? 0) * 2080;
          row.marginTotal += Number(s.margin ?? 0) * 2080;
        });
        return R(["Vendor", "Placements", "Est. annual billing", "Est. annual margin"],
          [...m.values()].sort((a, b) => b.marginTotal - a.marginTotal)
            .map((r) => [r.label, r.placements, r.billTotal.toFixed(0), r.marginTotal.toFixed(0)]));
      }

      case "gross-margin":
        return R(
          ["Submission", "Consultant", "Client", "Bill rate", "Pay rate", "Margin/hr", "Margin %", "Status"],
          subs.filter((s) => s.billRate && s.payRate).map((s) => {
            const bill = Number(s.billRate);
            const marginPct = bill > 0 ? (Number(s.margin ?? 0) / bill) * 100 : 0;
            return [s.submissionCode, name(s.consultant), s.client?.name ?? "", money(s.billRate),
              money(s.payRate), money(s.margin), marginPct.toFixed(1), s.status];
          }),
        );

      case "bill-vs-pay":
        return R(
          ["Consultant", "Code", "Bill rate", "Pay rate", "Margin", "Margin %", "Pay type", "Status"],
          consultants.filter((c) => c.billRate || c.payRate).map((c) => {
            const bill = Number(c.billRate ?? 0);
            const marginPct = bill > 0 ? (Number(c.margin ?? 0) / bill) * 100 : 0;
            return [name(c), c.consultantCode, money(c.billRate), money(c.payRate), money(c.margin),
              marginPct.toFixed(1), c.payType === "T1099" ? "1099" : c.payType ?? "", c.marketingStatus];
          }),
        );

      case "placement-revenue": {
        const placed = subs.filter((s) => s.status === "PLACED");
        const totalBill = placed.reduce((a, s) => a + Number(s.billRate ?? 0) * 2080, 0);
        const totalMargin = placed.reduce((a, s) => a + Number(s.margin ?? 0) * 2080, 0);
        return R(["Metric", "Value"], [
          ["Total placements", placed.length],
          ["Est. annual billing", totalBill.toFixed(0)],
          ["Est. annual margin", totalMargin.toFixed(0)],
          ["Average margin per placement", placed.length ? (totalMargin / placed.length).toFixed(0) : "0"],
          ["Average bill rate", placed.length ? (placed.reduce((a, s) => a + Number(s.billRate ?? 0), 0) / placed.length).toFixed(2) : "0"],
          ["Average margin per hour", placed.length ? (placed.reduce((a, s) => a + Number(s.margin ?? 0), 0) / placed.length).toFixed(2) : "0"],
        ]);
      }

      // ---------------- Performance reports ----------------
      case "recruiter-performance":
      case "marketing-executive-performance": {
        const m = new Map<string, { label: string; submissions: number; interviews: number; offers: number; placements: number }>();
        subs.forEach((s) => {
          const k = s.recruiter?.name ?? "Unassigned";
          if (!m.has(k)) m.set(k, { label: k, submissions: 0, interviews: 0, offers: 0, placements: 0 });
          const row = m.get(k)!;
          row.submissions++;
          if (["INTERVIEW_SCHEDULED", "INTERVIEW_COMPLETED", "SELECTED", "OFFER_RECEIVED", "OFFER_ACCEPTED", "PLACED"].includes(s.status)) row.interviews++;
          if (["OFFER_RECEIVED", "OFFER_ACCEPTED", "PLACED"].includes(s.status)) row.offers++;
          if (s.status === "PLACED") row.placements++;
        });
        return R(["Name", "Submissions", "Reached interview", "Offers", "Placements", "Placement rate %"],
          [...m.values()].sort((a, b) => b.placements - a.placements)
            .map((r) => [r.label, r.submissions, r.interviews, r.offers, r.placements,
              r.submissions ? ((r.placements / r.submissions) * 100).toFixed(1) : "0.0"]));
      }

      case "vendor-performance": {
        const m = new Map<string, { label: string; requirements: number; submissions: number; interviews: number; placements: number }>();
        vendors.forEach((v) => m.set(v.name, { label: v.name, requirements: 0, submissions: 0, interviews: 0, placements: 0 }));
        subs.forEach((s) => {
          const k = s.vendor?.name;
          if (!k || !m.has(k)) return;
          const row = m.get(k)!;
          row.submissions++;
          if (s.status === "PLACED") row.placements++;
        });
        ivs.forEach((i) => {
          const k = i.vendor?.name;
          if (k && m.has(k)) m.get(k)!.interviews++;
        });
        return R(["Vendor", "Submissions", "Interviews", "Placements", "Placement rate %"],
          [...m.values()].sort((a, b) => b.placements - a.placements || b.submissions - a.submissions)
            .map((r) => [r.label, r.submissions, r.interviews, r.placements,
              r.submissions ? ((r.placements / r.submissions) * 100).toFixed(1) : "0.0"]));
      }

      case "client-performance": {
        const m = new Map<string, { label: string; submissions: number; interviews: number; placements: number }>();
        clients.forEach((c) => m.set(c.name, { label: c.name, submissions: 0, interviews: 0, placements: 0 }));
        subs.forEach((s) => {
          const k = s.client?.name;
          if (!k || !m.has(k)) return;
          const row = m.get(k)!;
          row.submissions++;
          if (s.status === "PLACED") row.placements++;
        });
        ivs.forEach((i) => {
          const k = i.client?.name;
          if (k && m.has(k)) m.get(k)!.interviews++;
        });
        return R(["Client", "Submissions", "Interviews", "Placements", "Placement rate %"],
          [...m.values()].sort((a, b) => b.placements - a.placements || b.submissions - a.submissions)
            .map((r) => [r.label, r.submissions, r.interviews, r.placements,
              r.submissions ? ((r.placements / r.submissions) * 100).toFixed(1) : "0.0"]));
      }

      default:
        return R(["Message"], [[`Unknown report type: ${type}`]]);
    }
  }
}

export const BENCH_REPORTS = [
  { group: "Consultant", items: [
    { id: "consultant-availability", name: "Consultant Availability Report" },
    { id: "bench-aging", name: "Bench Aging Report" },
    { id: "visa-expiry", name: "Visa Expiry Report" },
    { id: "resume-update", name: "Resume Update Report" },
    { id: "skills-inventory", name: "Skills Inventory Report" },
  ]},
  { group: "Marketing", items: [
    { id: "daily-marketing", name: "Daily Marketing Report" },
    { id: "weekly-marketing", name: "Weekly Marketing Report" },
    { id: "monthly-marketing", name: "Monthly Marketing Report" },
    { id: "submission", name: "Submission Report" },
    { id: "submission-success-rate", name: "Submission Success Rate" },
    { id: "vendor-response", name: "Vendor Response Report" },
  ]},
  { group: "Interview", items: [
    { id: "interview", name: "Interview Report" },
    { id: "interview-conversion", name: "Interview Conversion Rate" },
    { id: "offer", name: "Offer Report" },
    { id: "placement", name: "Placement Report" },
  ]},
  { group: "Financial", items: [
    { id: "revenue-by-consultant", name: "Revenue by Consultant" },
    { id: "revenue-by-vendor", name: "Revenue by Vendor" },
    { id: "gross-margin", name: "Gross Margin Report" },
    { id: "bill-vs-pay", name: "Bill Rate vs Pay Rate Report" },
    { id: "placement-revenue", name: "Placement Revenue Report" },
  ]},
  { group: "Performance", items: [
    { id: "recruiter-performance", name: "Recruiter Performance" },
    { id: "marketing-executive-performance", name: "Marketing Executive Performance" },
    { id: "vendor-performance", name: "Vendor Performance" },
    { id: "client-performance", name: "Client Performance" },
  ]},
];

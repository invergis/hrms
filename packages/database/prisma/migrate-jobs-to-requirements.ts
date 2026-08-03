/**
 * One-off data migration: Job Postings → Requirements.
 *
 * Recruitment previously used JobPosting; Requirements (originally in Bench
 * Sales) is now the single concept. This copies every JobPosting into a
 * Requirement and re-points its candidates, so nothing is lost when the UI
 * switches over.
 *
 * Safe to run more than once — already-migrated postings are skipped.
 *
 * Run with: pnpm --filter @invergis/database exec tsx prisma/migrate-jobs-to-requirements.ts
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const postings = await prisma.jobPosting.findMany({ include: { candidates: true } });

  if (postings.length === 0) {
    console.log("No job postings found — nothing to migrate.");
    return;
  }

  let migrated = 0;
  let skipped = 0;
  let candidatesRepointed = 0;

  for (const posting of postings) {
    // A requirement carrying this posting's code already exists → skip.
    const existing = await prisma.requirement.findFirst({
      where: { companyId: posting.companyId, requirementCode: posting.jobCode },
    });

    if (existing) {
      skipped++;
      // Still make sure candidates point at it.
      const repointed = await prisma.candidate.updateMany({
        where: { jobPostingId: posting.id, requirementId: null },
        data: { requirementId: existing.id },
      });
      candidatesRepointed += repointed.count;
      continue;
    }

    const statusMap: Record<string, "OPEN" | "ON_HOLD" | "CLOSED" | "SUBMITTED"> = {
      OPEN: "OPEN",
      ON_HOLD: "ON_HOLD",
      CLOSED: "CLOSED",
      DRAFT: "ON_HOLD",
    };

    const requirement = await prisma.requirement.create({
      data: {
        companyId: posting.companyId,
        // Reuse the job code so the mapping stays traceable.
        requirementCode: posting.jobCode,
        title: posting.title,
        location: posting.location,
        workMode: posting.location?.toLowerCase().includes("remote") ? "Remote" : "Onsite",
        positions: posting.openings,
        primarySkill: posting.department,
        skills: [],
        employmentType: posting.employment,
        priority: "MEDIUM",
        recruiterId: posting.hiringManagerId,
        description: posting.description,
        maxBillRate: posting.salaryMax,
        receivedDate: posting.postedDate,
        closingDate: posting.closingDate,
        status: statusMap[posting.status] ?? "OPEN",
        visaRestrictions: [],
      },
    });

    const repointed = await prisma.candidate.updateMany({
      where: { jobPostingId: posting.id },
      data: { requirementId: requirement.id },
    });

    migrated++;
    candidatesRepointed += repointed.count;
    console.log(`  ${posting.jobCode} "${posting.title}" → requirement (${repointed.count} candidate(s))`);
  }

  console.log(`\nMigration complete: ${migrated} created, ${skipped} already existed, ${candidatesRepointed} candidate(s) re-pointed.`);
  console.log("The job_postings table is left intact — nothing was deleted.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

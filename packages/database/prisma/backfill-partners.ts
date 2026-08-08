/**
 * Links requirements and submissions that have a null client or vendor to
 * real records, creating the vendor and client rows first if the tables are
 * empty.
 *
 * Needed because the bench-sales seed section was added after most installs
 * were already seeded, so `pnpm db:seed` never created vendors or clients —
 * and anything generated afterwards silently stored null.
 *
 * Only fills in what's missing; existing links are left alone. Safe to re-run.
 *
 * Run with:
 *   pnpm --filter @invergis/database exec tsx prisma/backfill-partners.ts
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const int = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const phone = () => `(${int(200, 989)}) 555-${String(int(100, 9999)).padStart(4, "0")}`;

const VENDOR_SEED = [
  { name: "TechBridge Staffing", contact: "Alan Reyes", city: "San Jose", state: "CA", prime: true },
  { name: "Nexus IT Partners", contact: "Maria Delgado", city: "Dallas", state: "TX", prime: true },
  { name: "Vertex Consulting Group", contact: "Sam Okafor", city: "Chicago", state: "IL", prime: false },
  { name: "BlueRiver Solutions", contact: "Nina Patel", city: "New York", state: "NY", prime: false },
  { name: "Meridian Talent", contact: "Owen Fitzgerald", city: "Atlanta", state: "GA", prime: false },
  { name: "Kestrel Technologies", contact: "Divya Menon", city: "Seattle", state: "WA", prime: true },
];

const CLIENT_SEED = [
  { name: "Northwind Retail", industry: "Retail", contact: "Grace Liu", city: "Seattle", state: "WA" },
  { name: "Summit Logistics", industry: "Logistics", contact: "Peter Novak", city: "Atlanta", state: "GA" },
  { name: "Harbor & Co", industry: "Financial Services", contact: "Ruth Bennett", city: "Boston", state: "MA" },
  { name: "Bright Path Media", industry: "Media", contact: "Diego Ramos", city: "Austin", state: "TX" },
  { name: "Cascade Health", industry: "Healthcare", contact: "Alice Tran", city: "Denver", state: "CO" },
  { name: "Ironwood Bank", industry: "Banking", contact: "Marcus Bell", city: "Charlotte", state: "NC" },
];

async function main() {
  const company = await prisma.company.findFirst();
  if (!company) {
    console.error("No company found. Run `pnpm db:seed` first.");
    process.exit(1);
  }

  // ---- Ensure vendors exist ----
  let vendors = await prisma.vendor.findMany({ where: { companyId: company.id } });
  if (vendors.length === 0) {
    console.log("No vendors found — creating them.");
    for (let i = 0; i < VENDOR_SEED.length; i++) {
      const v = VENDOR_SEED[i];
      await prisma.vendor.create({
        data: {
          companyId: company.id,
          vendorCode: `VEN-${1001 + i}`,
          name: v.name,
          contactName: v.contact,
          email: `${v.contact.split(" ")[0].toLowerCase()}@${v.name.split(" ")[0].toLowerCase()}.com`,
          phone: phone(),
          city: v.city, state: v.state, country: "USA",
          isPrimeVendor: v.prime,
          vendorType: v.prime ? "Prime" : "Sub",
          paymentTerms: "Net 30",
          status: "ACTIVE",
        },
      });
    }
    vendors = await prisma.vendor.findMany({ where: { companyId: company.id } });
  }
  console.log(`Vendors available: ${vendors.length}`);

  // ---- Ensure clients exist ----
  let clients = await prisma.client.findMany({ where: { companyId: company.id } });
  if (clients.length === 0) {
    console.log("No clients found — creating them.");
    for (let i = 0; i < CLIENT_SEED.length; i++) {
      const c = CLIENT_SEED[i];
      await prisma.client.create({
        data: {
          companyId: company.id,
          clientCode: `CLI-${1001 + i}`,
          name: c.name,
          industry: c.industry,
          contactName: c.contact,
          email: `${c.contact.split(" ")[0].toLowerCase()}@${c.name.split(" ")[0].toLowerCase()}.com`,
          phone: phone(),
          city: c.city, state: c.state, country: "USA",
          status: "ACTIVE",
        },
      });
    }
    clients = await prisma.client.findMany({ where: { companyId: company.id } });
  }
  console.log(`Clients available: ${clients.length}`);

  // ---- Backfill requirements ----
  const orphanReqs = await prisma.requirement.findMany({
    where: { companyId: company.id, OR: [{ clientId: null }, { vendorId: null }] },
    select: { id: true, clientId: true, vendorId: true },
  });

  for (const r of orphanReqs) {
    await prisma.requirement.update({
      where: { id: r.id },
      data: {
        clientId: r.clientId ?? pick(clients).id,
        vendorId: r.vendorId ?? pick(vendors).id,
      },
    });
  }
  console.log(`Requirements linked: ${orphanReqs.length}`);

  // ---- Backfill submissions ----
  const orphanSubs = await prisma.submission.findMany({
    where: { companyId: company.id, OR: [{ clientId: null }, { vendorId: null }] },
    select: { id: true, clientId: true, vendorId: true, requirementId: true },
  });

  for (const s of orphanSubs) {
    // Prefer the requirement's partners so the two records agree — a
    // submission against a Northwind requirement shouldn't show a different
    // client.
    let clientId = s.clientId;
    let vendorId = s.vendorId;

    if (s.requirementId) {
      const req = await prisma.requirement.findUnique({
        where: { id: s.requirementId },
        select: { clientId: true, vendorId: true },
      });
      clientId = clientId ?? req?.clientId ?? null;
      vendorId = vendorId ?? req?.vendorId ?? null;
    }

    await prisma.submission.update({
      where: { id: s.id },
      data: {
        clientId: clientId ?? pick(clients).id,
        vendorId: vendorId ?? pick(vendors).id,
      },
    });
  }
  console.log(`Submissions linked: ${orphanSubs.length}`);

  console.log("\nDone. Refresh the Requirements page — Client and Vendor should now be populated.");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });

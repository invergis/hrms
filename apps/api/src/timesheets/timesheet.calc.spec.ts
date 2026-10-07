import { billableAmount, payCost, sumTotals, totalsFor } from "./timesheet.calc";
import { labelFor, monthPeriods, periodFor } from "./timesheet-period";

const base = { regularHours: 0, overtimeHours: 0, ptoHours: 0, holidayHours: 0, billRate: 0, payRate: 0 };

describe("timesheet calc", () => {
  it("C2C: 160h billed at $60, passed through at $57, keeps the $3 spread", () => {
    const t = { ...base, regularHours: 160, billRate: 60, payRate: 57 };
    const totals = totalsFor(t, "C2C", 1.5);
    expect(totals.billableAmount).toBe(9600);
    expect(totals.payCost).toBe(9120);
    expect(totals.margin).toBe(480);
  });

  it("bills regular and overtime, never PTO or holiday", () => {
    const t = { ...base, regularHours: 70, overtimeHours: 5, ptoHours: 8, holidayHours: 8, billRate: 100 };
    expect(billableAmount(t)).toBe(7500);
  });

  it("W2 pay cost pays PTO and holiday, and overtime at the multiplier", () => {
    const t = { ...base, regularHours: 70, overtimeHours: 4, ptoHours: 8, holidayHours: 8, payRate: 40 };
    // (70 + 8 + 8) × 40 + 4 × 40 × 1.5
    expect(payCost(t, "W2", 1.5)).toBe(3680);
  });

  it("C2C pay cost covers billable hours only", () => {
    const t = { ...base, regularHours: 70, overtimeHours: 4, ptoHours: 8, payRate: 50 };
    expect(payCost(t, "C2C", 1.5)).toBe(3700);
  });

  it("sums a month priced at each period's own captured rate", () => {
    const first = totalsFor({ ...base, regularHours: 80, billRate: 60, payRate: 57 }, "C2C", 1.5);
    const second = totalsFor({ ...base, regularHours: 80, billRate: 65, payRate: 60 }, "C2C", 1.5);
    const month = sumTotals([first, second]);
    expect(month.regularHours).toBe(160);
    expect(month.billableAmount).toBe(80 * 60 + 80 * 65);
    expect(month.payCost).toBe(80 * 57 + 80 * 60);
    expect(month.margin).toBe(80 * 3 + 80 * 5);
  });

  it("adds decimal hours as numbers, not strings", () => {
    const month = sumTotals([
      totalsFor({ ...base, regularHours: Number("7.25"), billRate: 10 }, "W2", 1.5),
      totalsFor({ ...base, regularHours: Number("0.75"), billRate: 10 }, "W2", 1.5),
    ]);
    expect(month.regularHours).toBe(8);
    expect(month.billableAmount).toBe(80);
  });
});

describe("timesheet periods", () => {
  const iso = (d: Date) => d.toISOString().slice(0, 10);

  it("snaps any day to its whole month", () => {
    const p = periodFor("2026-10-15");
    expect([iso(p.periodStart), iso(p.periodEnd), p.label]).toEqual(["2026-10-01", "2026-10-31", "October 2026"]);
  });

  it("ends the month on its last day", () => {
    expect(iso(periodFor("2026-09-01").periodEnd)).toBe("2026-09-30");
    expect(iso(periodFor("2028-02-20").periodEnd)).toBe("2028-02-29");
    expect(iso(periodFor("2027-02-20").periodEnd)).toBe("2027-02-28");
  });

  it("returns one period for a month", () => {
    const m = monthPeriods("2026-12");
    expect(m.periods.map((p) => p.label)).toEqual(["December 2026"]);
    expect(m.label).toBe("December 2026");
  });

  it("still labels legacy half-month rows", () => {
    const d = (s: string) => new Date(`${s}T00:00:00.000Z`);
    expect(labelFor(d("2026-10-01"), d("2026-10-15"))).toBe("Oct 1–15, 2026");
    expect(labelFor(d("2026-10-16"), d("2026-10-31"))).toBe("Oct 16–31, 2026");
  });

  it("rejects malformed months", () => {
    expect(() => monthPeriods("2026-13")).toThrow();
  });
});

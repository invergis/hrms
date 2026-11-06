import { calcPayroll } from "./payroll.calc";

describe("calcPayroll", () => {
  it("computes gross pay from regular hours only", () => {
    const result = calcPayroll({
      hours: 80, overtimeHours: 0, rate: 26, bonus: 0, commission: 0, allowance: 0,
      tax: 0, insurance: 0, retirement: 0, otherDeductions: 0, employerLiability: 0,
    });
    expect(result.gross).toBe(2080); // 80 * 26
  });

  it("applies 1.5x multiplier to overtime hours", () => {
    const result = calcPayroll({
      hours: 80, overtimeHours: 10, rate: 20, bonus: 0, commission: 0, allowance: 0,
      tax: 0, insurance: 0, retirement: 0, otherDeductions: 0, employerLiability: 0,
    });
    // 80*20 + 10*20*1.5 = 1600 + 300 = 1900
    expect(result.gross).toBe(1900);
  });

  it("adds bonus, commission, and allowance to net pay", () => {
    const result = calcPayroll({
      hours: 40, overtimeHours: 0, rate: 25, bonus: 200, commission: 150, allowance: 50,
      tax: 0, insurance: 0, retirement: 0, otherDeductions: 0, employerLiability: 0,
    });
    // gross = 1000; net = 1000 + 200 + 150 + 50 = 1400
    expect(result.gross).toBe(1000);
    expect(result.net).toBe(1400);
  });

  it("subtracts tax, insurance, retirement, and other deductions from net pay", () => {
    const result = calcPayroll({
      hours: 40, overtimeHours: 0, rate: 25, bonus: 0, commission: 0, allowance: 0,
      tax: 100, insurance: 50, retirement: 30, otherDeductions: 20, employerLiability: 0,
    });
    // gross = 1000; net = 1000 - 100 - 50 - 30 - 20 = 800
    expect(result.net).toBe(800);
  });

  it("adds employer liability to expense but not to net pay", () => {
    const result = calcPayroll({
      hours: 40, overtimeHours: 0, rate: 25, bonus: 0, commission: 0, allowance: 0,
      tax: 0, insurance: 0, retirement: 0, otherDeductions: 0, employerLiability: 150,
    });
    expect(result.gross).toBe(1000);
    expect(result.net).toBe(1000); // liability doesn't touch net
    expect(result.expense).toBe(1150); // but does touch total expense
  });

  it("counts bonus, commission and allowance in total pay and expenses", () => {
    const result = calcPayroll({
      hours: 40, overtimeHours: 0, rate: 25, bonus: 200, commission: 150, allowance: 50,
      tax: 0, insurance: 0, retirement: 0, otherDeductions: 0, employerLiability: 120,
    });
    expect(result.totalPay).toBe(1400);
    expect(result.expense).toBe(1520);
  });

  it("adds other employer costs to expenses only", () => {
    const result = calcPayroll({
      hours: 40, overtimeHours: 0, rate: 25, bonus: 0, commission: 0, allowance: 0,
      tax: 0, insurance: 0, retirement: 0, otherDeductions: 0, employerLiability: 120, otherEmployerCosts: 30,
    });
    expect(result.net).toBe(1000);
    expect(result.expense).toBe(1150);
  });

  it("never adds employee tax to expenses: it is already inside total pay", () => {
    const base = {
      hours: 40, overtimeHours: 0, rate: 25, bonus: 0, commission: 0, allowance: 0,
      insurance: 0, retirement: 0, otherDeductions: 0, employerLiability: 120,
    };
    expect(calcPayroll({ ...base, tax: 400 }).expense).toBe(calcPayroll({ ...base, tax: 0 }).expense);
  });

  it("rounds to cents so stored totals add up exactly", () => {
    const result = calcPayroll({
      hours: 80.5, overtimeHours: 0, rate: 26.37, bonus: 0, commission: 0, allowance: 0,
      tax: 0, insurance: 0, retirement: 0, otherDeductions: 0, employerLiability: 0.1,
    });
    expect(result.gross).toBe(2122.79);
    expect(result.expense).toBe(2122.89);
  });

  it("can produce a negative net pay when deductions exceed earnings", () => {
    // This is a real scenario (e.g. benefits true-up) — the function should
    // not clamp it, since clamping would hide a payroll configuration error.
    const result = calcPayroll({
      hours: 10, overtimeHours: 0, rate: 10, bonus: 0, commission: 0, allowance: 0,
      tax: 500, insurance: 0, retirement: 0, otherDeductions: 0, employerLiability: 0,
    });
    expect(result.net).toBeLessThan(0);
  });

  it("handles an all-zero input without throwing", () => {
    const result = calcPayroll({
      hours: 0, overtimeHours: 0, rate: 0, bonus: 0, commission: 0, allowance: 0,
      tax: 0, insurance: 0, retirement: 0, otherDeductions: 0, employerLiability: 0,
    });
    expect(result).toEqual({ gross: 0, totalPay: 0, net: 0, expense: 0 });
  });

  it("matches the seeded PR-1001 example from the original app's demo data", () => {
    // hours: 80, overtime: 2, rate: 26, bonus: 0, allowance: 50, tax: 310,
    // insurance: 90, retirement: 60, employer: 180 (from seed.ts)
    const result = calcPayroll({
      hours: 80, overtimeHours: 2, rate: 26, bonus: 0, commission: 0, allowance: 50,
      tax: 310, insurance: 90, retirement: 60, otherDeductions: 0, employerLiability: 180,
    });
    // gross = 80*26 + 2*26*1.5 = 2080 + 78 = 2158
    expect(result.gross).toBe(2158);
    // net = 2158 + 0 + 0 + 50 - 310 - 90 - 60 - 0 = 1748
    expect(result.net).toBe(1748);
    // expense = 2158 + 180 = 2338
    expect(result.expense).toBe(2388); // total pay 2208 + liability 180
  });
});

/**
 * Regression guard for a real production bug.
 *
 * Prisma returns Decimal columns as objects, not numbers. JavaScript's `+`
 * on objects performs string concatenation, so calling calcPayroll directly
 * on a Prisma record turned a $2,158 gross into a $21,579,590 net:
 *
 *   "2158" + "0" + "0" + "50"  →  "21580050"  →  minus deductions  →  21,579,590
 *
 * Multiplication and subtraction coerce to number correctly, which is why
 * gross looked right and only net/expense were wrong — making it easy to miss.
 */
describe("calcPayroll with Decimal-like inputs", () => {
  // Mimics Prisma's Decimal: an object whose toString gives the numeric value.
  const decimal = (n: number) => ({ toString: () => String(n), valueOf: () => String(n) });

  it("concatenates instead of adding when given Decimal objects — inputs must be coerced first", () => {
    const result = calcPayroll({
      hours: decimal(80), overtimeHours: decimal(2), rate: decimal(26),
      bonus: decimal(0), commission: decimal(0), allowance: decimal(50),
      tax: decimal(310), insurance: decimal(90), retirement: decimal(60),
      otherDeductions: decimal(0), employerLiability: decimal(180),
    } as any);

    // Documents the failure mode: the result is NOT the correct 1748.
    expect(result.net).not.toBe(1748);
  });

  it("produces correct totals once inputs are coerced to numbers", () => {
    const raw = {
      hours: decimal(80), overtimeHours: decimal(2), rate: decimal(26),
      bonus: decimal(0), commission: decimal(0), allowance: decimal(50),
      tax: decimal(310), insurance: decimal(90), retirement: decimal(60),
      otherDeductions: decimal(0), employerLiability: decimal(180),
    };
    const coerced = Object.fromEntries(
      Object.entries(raw).map(([k, v]) => [k, Number(v.toString())]),
    ) as any;

    const result = calcPayroll(coerced);
    expect(result.gross).toBe(2158);
    expect(result.net).toBe(1748);
    expect(result.expense).toBe(2388); // total pay 2208 + liability 180
  });
});

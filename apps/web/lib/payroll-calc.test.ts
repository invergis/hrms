import { describe, it, expect } from "vitest";
import { calcPayroll } from "./payroll-calc";

// Mirrors apps/api/src/payroll/payroll.calc.spec.ts — the frontend live
// preview and the backend must agree on this math, or a user could see one
// total in the dialog and have a different one saved.

describe("calcPayroll (web)", () => {
  it("computes gross pay from regular hours only", () => {
    const result = calcPayroll({
      hours: 80, overtimeHours: 0, rate: 26, bonus: 0, commission: 0, allowance: 0,
      tax: 0, insurance: 0, retirement: 0, otherDeductions: 0, employerLiability: 0,
    });
    expect(result.gross).toBe(2080);
  });

  it("applies 1.5x multiplier to overtime hours", () => {
    const result = calcPayroll({
      hours: 80, overtimeHours: 10, rate: 20, bonus: 0, commission: 0, allowance: 0,
      tax: 0, insurance: 0, retirement: 0, otherDeductions: 0, employerLiability: 0,
    });
    expect(result.gross).toBe(1900);
  });

  it("matches the seeded PR-1001 example, same as the backend test", () => {
    const result = calcPayroll({
      hours: 80, overtimeHours: 2, rate: 26, bonus: 0, commission: 0, allowance: 50,
      tax: 310, insurance: 90, retirement: 60, otherDeductions: 0, employerLiability: 180,
    });
    expect(result.gross).toBe(2158);
    expect(result.net).toBe(1748);
    expect(result.expense).toBe(2388); // total pay 2208 + liability 180
  });

  it("counts bonus, commission and allowance in total pay and expenses, same as the backend", () => {
    const result = calcPayroll({
      hours: 40, overtimeHours: 0, rate: 25, bonus: 200, commission: 150, allowance: 50,
      tax: 300, insurance: 0, retirement: 0, otherDeductions: 100, employerLiability: 120, otherEmployerCosts: 30,
    });
    expect(result.totalPay).toBe(1400);
    expect(result.net).toBe(1000);
    expect(result.expense).toBe(1550); // tax is inside total pay, never added on top
  });

  it("can go negative when deductions exceed earnings, without clamping", () => {
    const result = calcPayroll({
      hours: 10, overtimeHours: 0, rate: 10, bonus: 0, commission: 0, allowance: 0,
      tax: 500, insurance: 0, retirement: 0, otherDeductions: 0, employerLiability: 0,
    });
    expect(result.net).toBeLessThan(0);
  });
});

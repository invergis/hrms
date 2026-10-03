import { payPeriodError } from "./pay-period";

const d = (s: string) => new Date(`${s}T00:00:00.000Z`);

describe("payPeriodError", () => {
  it("accepts semimonthly, biweekly, and full-month periods", () => {
    expect(payPeriodError(d("2026-09-01"), d("2026-09-15"))).toBeNull();
    expect(payPeriodError(d("2026-09-01"), d("2026-09-14"))).toBeNull();
    expect(payPeriodError(d("2026-08-01"), d("2026-08-31"))).toBeNull();
  });

  it("rejects a mistyped end year", () => {
    expect(payPeriodError(d("2026-07-01"), d("2031-07-15"))).toMatch(/maximum is 31/);
  });

  it("rejects an end before the start", () => {
    expect(payPeriodError(d("2026-09-15"), d("2026-09-01"))).toMatch(/after period end/);
  });

  it("rejects invalid dates", () => {
    expect(payPeriodError(new Date("nope"), d("2026-09-15"))).toMatch(/valid dates/);
  });
});

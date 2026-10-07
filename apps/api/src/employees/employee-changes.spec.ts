import { Prisma } from "@prisma/client";
import { describeEmployeeChanges } from "./employee-changes";

describe("describeEmployeeChanges", () => {
  const before = {
    name: "Jordan Lee", department: "Sales", title: null, employment: "FULL_TIME", status: "ACTIVE",
    startDate: new Date("2026-01-05T00:00:00Z"), dob: new Date("1990-04-02T00:00:00Z"),
    hourlyRate: new Prisma.Decimal("45.50"), vendorRate: null, workMode: "ONSITE", ssn: "enc:abc",
  };

  it("lists each changed field with its old and new value", () => {
    expect(describeEmployeeChanges(before, {
      department: "Engineering", title: "Data Engineer", employment: "CONTRACT", hourlyRate: 50, workMode: "REMOTE",
    })).toEqual([
      "Job title: (blank) → Data Engineer",
      "Department: Sales → Engineering",
      "Employment type: Full-time → Contract",
      "Work mode: Onsite → Remote",
      "Hourly pay rate: $45.50 → $50.00",
    ]);
  });

  it("treats equal values in different shapes as unchanged", () => {
    expect(describeEmployeeChanges(before, {
      name: " Jordan Lee ", startDate: "2026-01-05", hourlyRate: 45.5, title: "", vendorRate: undefined,
    })).toEqual([]);
  });

  it("skips fields the update leaves out", () => {
    expect(describeEmployeeChanges(before, { status: "ACTIVE" })).toEqual([]);
  });

  it("reports sensitive changes without their values", () => {
    expect(describeEmployeeChanges(before, { dob: "1991-04-02", ssn: "123-45-6789" }))
      .toEqual(["Date of birth changed", "SSN replaced"]);
  });

  it("ignores an empty SSN, which means leave it alone", () => {
    expect(describeEmployeeChanges(before, { ssn: "" })).toEqual([]);
  });

  it("shows a cleared value as blank", () => {
    expect(describeEmployeeChanges(before, { hourlyRate: null })).toEqual(["Hourly pay rate: $45.50 → (blank)"]);
  });
});

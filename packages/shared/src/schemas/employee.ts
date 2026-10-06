import { z } from "zod";

// Mirrors the #employeeForm / #profileEditForm required fields and types from the old app.
export const employeeSchema = z.object({
  employeeCode: z.string().min(1, "Employee ID is required."),
  name: z.string().min(1, "Full name is required."),
  gender: z.string().optional(),
  dob: z.string().optional(),
  ssn: z.string().optional(),
  title: z.string().optional(),
  department: z.string().min(1, "Department is required."),
  employment: z.enum(["FULL_TIME", "PART_TIME", "CONTRACT", "INTERN"]),
  email: z.string().email("Enter a valid email address.").optional().or(z.literal("")),
  phone: z.string().optional(),
  address: z.string().optional(),
  workLocation: z.string().optional(),
  workMode: z.enum(["ONSITE", "HYBRID", "REMOTE", "ANY"]).optional(),
  startDate: z.string().min(1, "Date of joining is required."),
  status: z.enum(["ACTIVE", "INACTIVE"]),
  // No longer entered on the employee form; kept for older records and for
  // candidates converted from recruitment.
  annualSalary: z.coerce.number().nonnegative("Salary cannot be negative.").optional(),
  visa: z.string().optional(),
  emergencyContact: z.string().optional(),
  hourlyRate: z.coerce.number().nonnegative("Hourly pay rate cannot be negative.").optional(),
  vendorRate: z.coerce.number().nonnegative("Vendor pay rate cannot be negative.").optional(),
});
export type EmployeeInput = z.infer<typeof employeeSchema>;

export const DELETE_REASONS = ["Duplicate Employee", "Resigned", "Terminated", "Incorrect Record", "Test Record", "Other"] as const;

// Mirrors the delete-employee dialog's required-reason validation, including
// the cascade-vs-keep choice shown when the employee has related payroll/
// expense/revenue/report records and "Permanent Delete" is selected.
export const employeeDeleteSchema = z
  .object({
    type: z.enum(["soft", "permanent"]),
    reason: z.string().min(1, "Please select a reason for deletion."),
    reasonOther: z.string().optional(),
    relatedMode: z.enum(["cascade", "keep"]).optional(), // only relevant when type === "permanent" and related records exist
  })
  .refine((data) => data.reason !== "Other" || !!data.reasonOther?.trim(), {
    message: "Please describe the reason for deletion.",
    path: ["reasonOther"],
  });
export type EmployeeDeleteInput = z.infer<typeof employeeDeleteSchema>;

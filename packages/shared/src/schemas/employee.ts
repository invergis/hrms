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
  startDate: z.string().min(1, "Date of joining is required."),
  status: z.enum(["ACTIVE", "INACTIVE"]),
  annualSalary: z.coerce.number().nonnegative("Salary cannot be negative."),
  visa: z.string().optional(),
  emergencyContact: z.string().optional(),
});
export type EmployeeInput = z.infer<typeof employeeSchema>;

// Mirrors the delete-employee dialog's required-reason validation.
export const employeeDeleteSchema = z
  .object({
    mode: z.enum(["SOFT", "PERMANENT"]),
    reason: z.string().min(1, "Please select a reason for deletion."),
    reasonOther: z.string().optional(),
    keepRelatedRecords: z.boolean().optional(),
  })
  .refine((data) => data.reason !== "Other" || !!data.reasonOther?.trim(), {
    message: "Please describe the reason for deletion.",
    path: ["reasonOther"],
  });
export type EmployeeDeleteInput = z.infer<typeof employeeDeleteSchema>;

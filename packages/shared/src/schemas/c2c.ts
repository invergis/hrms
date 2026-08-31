import { z } from "zod";

// A C2C consultant — a person employed and paid by another company
// (employerName, free text — we don't manage those companies as records)
// whose hours we bill to a client (from C2C's own client directory) instead
// of running payroll for them. Kept entirely separate from employeeSchema.
export const c2cConsultantSchema = z.object({
  consultantCode: z.string().min(1, "Consultant ID is required."),
  name: z.string().min(1, "Consultant name is required."),
  email: z.string().email("Enter a valid email address.").optional().or(z.literal("")),
  phone: z.string().optional(),
  employerName: z.string().min(1, "Employer / W2 company is required."),
  clientId: z.string().min(1, "Client is required."),
  project: z.string().optional(),
  startDate: z.string().min(1, "Start date is required."),
  endDate: z.string().optional(),
  billingRate: z.coerce.number().nonnegative("Billing rate cannot be negative."),
  payRate: z.coerce.number().nonnegative("Pay rate cannot be negative."),
  paymentTerms: z.string().optional(),
  status: z.enum(["ACTIVE", "INACTIVE", "COMPLETED"]),
  notes: z.string().optional(),
});
export type C2CConsultantInput = z.infer<typeof c2cConsultantSchema>;

-- Follow-up on unpaid vendor invoices: logged reminders and promised payment dates.
ALTER TABLE "vendor_invoices"
  ADD COLUMN "reminderCount" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "lastReminderAt" TIMESTAMP(3),
  ADD COLUMN "promiseDate" DATE;

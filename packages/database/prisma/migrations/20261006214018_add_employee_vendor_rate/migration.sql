-- AlterTable
ALTER TABLE "employees" ADD COLUMN     "vendorRate" DECIMAL(10,2);

-- Until now hourlyRate was entered as the vendor billing rate, so carry those
-- values over as the vendor rate. hourlyRate now means the hourly pay rate.
UPDATE "employees" SET "vendorRate" = "hourlyRate" WHERE "hourlyRate" IS NOT NULL;

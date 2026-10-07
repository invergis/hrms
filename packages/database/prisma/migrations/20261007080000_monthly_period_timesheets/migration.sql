-- Timesheets move from semi-monthly to monthly periods. New rows cover the
-- 1st to the last day of the month; rows entered as half-months before this
-- change stay valid as they are.
ALTER TABLE "period_timesheets" DROP CONSTRAINT "period_timesheets_half_month_check";

ALTER TABLE "period_timesheets" ADD CONSTRAINT "period_timesheets_period_check"
  CHECK (
    -- Whole month
    (EXTRACT(DAY FROM "periodStart") = 1
      AND "periodEnd" = (date_trunc('month', "periodStart") + INTERVAL '1 month - 1 day')::date)
    OR
    -- Legacy first half: 1st–15th
    (EXTRACT(DAY FROM "periodStart") = 1 AND EXTRACT(DAY FROM "periodEnd") = 15
      AND date_trunc('month', "periodEnd") = date_trunc('month', "periodStart"))
    OR
    -- Legacy second half: 16th–month end
    (EXTRACT(DAY FROM "periodStart") = 16
      AND "periodEnd" = (date_trunc('month', "periodStart") + INTERVAL '1 month - 1 day')::date)
  );

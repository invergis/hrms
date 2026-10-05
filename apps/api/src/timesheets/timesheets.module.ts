import { Module } from "@nestjs/common";
import { TimesheetsService } from "./timesheets.service";
import { TimesheetsController } from "./timesheets.controller";
import { AuditModule } from "../audit/audit.module";

@Module({
  imports: [AuditModule],
  providers: [TimesheetsService],
  controllers: [TimesheetsController],
  exports: [TimesheetsService],
})
export class TimesheetsModule {}

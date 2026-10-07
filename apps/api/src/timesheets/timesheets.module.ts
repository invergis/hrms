import { Module } from "@nestjs/common";
import { TimesheetsService } from "./timesheets.service";
import { TimesheetsController } from "./timesheets.controller";
import { AuditModule } from "../audit/audit.module";
import { VendorInvoicesModule } from "../vendor-invoices/vendor-invoices.module";

@Module({
  imports: [AuditModule, VendorInvoicesModule],
  providers: [TimesheetsService],
  controllers: [TimesheetsController],
  exports: [TimesheetsService],
})
export class TimesheetsModule {}

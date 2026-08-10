import { Module } from "@nestjs/common";
import { PayrollService } from "./payroll.service";
import { PayrollImportService } from "./import/payroll-import.service";
import { PayrollImportController } from "./import/payroll-import.controller";
import { PayrollController } from "./payroll.controller";
import { AuditModule } from "../audit/audit.module";

@Module({
  imports: [AuditModule],
  providers: [PayrollService, PayrollImportService],
  controllers: [PayrollController, PayrollImportController],
})
export class PayrollModule {}

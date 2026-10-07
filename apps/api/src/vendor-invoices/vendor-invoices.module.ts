import { Module } from "@nestjs/common";
import { VendorInvoicesService } from "./vendor-invoices.service";
import { VendorInvoicesController } from "./vendor-invoices.controller";
import { AuditModule } from "../audit/audit.module";

@Module({
  imports: [AuditModule],
  providers: [VendorInvoicesService],
  controllers: [VendorInvoicesController],
  exports: [VendorInvoicesService],
})
export class VendorInvoicesModule {}

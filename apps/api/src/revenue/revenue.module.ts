import { Module } from "@nestjs/common";
import { RevenueService } from "./revenue.service";
import { RevenueController } from "./revenue.controller";
import { AuditModule } from "../audit/audit.module";

@Module({
  imports: [AuditModule],
  providers: [RevenueService],
  controllers: [RevenueController],
})
export class RevenueModule {}

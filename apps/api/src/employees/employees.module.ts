import { Module } from "@nestjs/common";
import { EmployeesService } from "./employees.service";
import { EmployeesController } from "./employees.controller";
import { PhotoService } from "./photo.service";
import { AuditModule } from "../audit/audit.module";

@Module({
  imports: [AuditModule],
  providers: [EmployeesService, PhotoService],
  controllers: [EmployeesController],
})
export class EmployeesModule {}

#!/bin/bash
set -e
mkdir -p apps/api/src/employees/dto
mkdir -p 'apps/web/app/(dashboard)/employees/new'
mkdir -p 'apps/web/app/(dashboard)/employees/[id]'
mkdir -p apps/web/components apps/web/hooks

cat > 'packages/shared/src/schemas/employee.ts' << 'MODULE4EOF'
import { z } from "zod";

// Mirrors the #employeeForm / #profileEditForm required fields and types from the old app.
export const employeeSchema = z.object({
  employeeCode: z.string().min(1, "Employee ID is required."),
  name: z.string().min(1, "Full name is required."),
  gender: z.string().optional(),
  dob: z.string().optional(),
  ssn: z.string().optional(),
  title: z.string().optional(),
  department: z.string().min(1, "Department is required."),
  employment: z.enum(["FULL_TIME", "PART_TIME", "CONTRACT", "INTERN"]),
  email: z.string().email("Enter a valid email address.").optional().or(z.literal("")),
  phone: z.string().optional(),
  address: z.string().optional(),
  startDate: z.string().min(1, "Date of joining is required."),
  status: z.enum(["ACTIVE", "INACTIVE"]),
  annualSalary: z.coerce.number().nonnegative("Salary cannot be negative."),
  visa: z.string().optional(),
  emergencyContact: z.string().optional(),
});
export type EmployeeInput = z.infer<typeof employeeSchema>;

export const DELETE_REASONS = ["Duplicate Employee", "Resigned", "Terminated", "Incorrect Record", "Test Record", "Other"] as const;

// Mirrors the delete-employee dialog's required-reason validation, including
// the cascade-vs-keep choice shown when the employee has related payroll/
// expense/revenue/report records and "Permanent Delete" is selected.
export const employeeDeleteSchema = z
  .object({
    type: z.enum(["soft", "permanent"]),
    reason: z.string().min(1, "Please select a reason for deletion."),
    reasonOther: z.string().optional(),
    relatedMode: z.enum(["cascade", "keep"]).optional(), // only relevant when type === "permanent" and related records exist
  })
  .refine((data) => data.reason !== "Other" || !!data.reasonOther?.trim(), {
    message: "Please describe the reason for deletion.",
    path: ["reasonOther"],
  });
export type EmployeeDeleteInput = z.infer<typeof employeeDeleteSchema>;
MODULE4EOF

cat > 'apps/api/src/employees/dto/employee.dto.ts' << 'MODULE4EOF'
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsBoolean, IsEmail, IsEnum, IsNumber, IsOptional, IsString, Min } from "class-validator";
import { EmploymentType, EmployeeStatus } from "@prisma/client";

// Mirrors #employeeForm / #profileEditForm from the original app.
export class UpsertEmployeeDto {
  @ApiProperty() @IsString() employeeCode!: string;
  @ApiProperty() @IsString() name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() gender?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() dob?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() ssn?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() title?: string;
  @ApiProperty() @IsString() department!: string;
  @ApiProperty({ enum: EmploymentType }) @IsEnum(EmploymentType) employment!: EmploymentType;
  @ApiPropertyOptional() @IsOptional() @IsEmail() email?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() phone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() address?: string;
  @ApiProperty() @IsString() startDate!: string;
  @ApiProperty({ enum: EmployeeStatus }) @IsEnum(EmployeeStatus) status!: EmployeeStatus;
  @ApiProperty() @IsNumber() @Min(0) annualSalary!: number;
  @ApiPropertyOptional() @IsOptional() @IsString() visa?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() emergencyContact?: string;
}

export class DeleteEmployeeDto {
  @ApiProperty({ enum: ["soft", "permanent"] }) @IsEnum(["soft", "permanent"]) type!: "soft" | "permanent";
  @ApiProperty() @IsString() reason!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() reasonOther?: string;
  @ApiPropertyOptional({ enum: ["cascade", "keep"] }) @IsOptional() @IsEnum(["cascade", "keep"]) relatedMode?: "cascade" | "keep";
}

export class BulkDeleteEmployeesDto extends DeleteEmployeeDto {
  @ApiProperty({ type: [String] }) @IsString({ each: true }) ids!: string[];
}
MODULE4EOF

cat > 'apps/api/src/employees/employees.service.ts' << 'MODULE4EOF'
import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { UpsertEmployeeDto, DeleteEmployeeDto } from "./dto/employee.dto";
import { DeletionState, Prisma } from "@prisma/client";

export interface ListEmployeesQuery {
  search?: string;
  department?: string;
  status?: string;
  includeDeleted?: boolean;
  sortBy?: "name" | "department" | "startDate" | "profit";
  sortDir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

@Injectable()
export class EmployeesService {
  constructor(private prisma: PrismaService, private auditService: AuditService) {}

  /** Search + department/status filter + sort + pagination — same shape as
   *  the old app's filterEmployees()/renderEmployees(). */
  async list(companyId: string, query: ListEmployeesQuery) {
    const { search, department, status, includeDeleted, sortBy = "name", sortDir = "asc", page = 1, pageSize = 20 } = query;

    const where: Prisma.EmployeeWhereInput = {
      companyId,
      ...(includeDeleted ? {} : { deleted: DeletionState.NONE }),
      ...(department ? { department } : {}),
      ...(status ? { status: status as any } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { department: { contains: search, mode: "insensitive" } },
              { employeeCode: { contains: search, mode: "insensitive" } },
              { email: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const orderBy: Prisma.EmployeeOrderByWithRelationInput =
      sortBy === "department" ? { department: sortDir } : sortBy === "startDate" ? { startDate: sortDir } : { name: sortDir };
    // "profit" sort is computed in-memory below since it's derived from related records, not a column.

    const [total, employees] = await Promise.all([
      this.prisma.client.employee.count({ where }),
      this.prisma.client.employee.findMany({
        where,
        orderBy,
        skip: sortBy === "profit" ? undefined : (page - 1) * pageSize,
        take: sortBy === "profit" ? undefined : pageSize,
        include: { payrollRecords: true, expenseRecords: true, revenueRecords: true },
      }),
    ]);

    let items = employees.map((e) => {
      const payrollCost = e.payrollRecords.reduce((s, p) => s + Number(p.payrollExpense), 0);
      const expenseCost = e.expenseRecords.reduce((s, x) => s + Number(x.amount), 0);
      const revenue = e.revenueRecords.reduce((s, r) => s + Number(r.revenueAmount), 0);
      const profit = revenue - payrollCost - expenseCost;
      const margin = revenue ? (profit / revenue) * 100 : 0;
      const { payrollRecords, expenseRecords, revenueRecords, ssn, ...rest } = e;
      return { ...rest, payrollCost, expenseCost, revenue, profit, margin };
    });

    if (sortBy === "profit") {
      items = items.sort((a, b) => (sortDir === "asc" ? a.profit - b.profit : b.profit - a.profit));
      items = items.slice((page - 1) * pageSize, page * pageSize);
    }

    return { items, total, page, pageSize };
  }

  async findOne(companyId: string, id: string) {
    const employee = await this.prisma.client.employee.findFirst({
      where: { id, companyId },
      include: { payrollRecords: true, expenseRecords: true, revenueRecords: true },
    });
    if (!employee) throw new NotFoundException("Employee not found.");
    const payrollCost = employee.payrollRecords.reduce((s, p) => s + Number(p.payrollExpense), 0);
    const expenseCost = employee.expenseRecords.reduce((s, x) => s + Number(x.amount), 0);
    const revenue = employee.revenueRecords.reduce((s, r) => s + Number(r.revenueAmount), 0);
    const profit = revenue - payrollCost - expenseCost;
    return { ...employee, payrollCost, expenseCost, revenue, profit };
  }

  async create(companyId: string, actorId: string, dto: UpsertEmployeeDto) {
    const employee = await this.prisma.client.employee.create({
      data: {
        companyId,
        employeeCode: dto.employeeCode,
        name: dto.name,
        initials: initialsOf(dto.name),
        gender: dto.gender,
        dob: dto.dob ? new Date(dto.dob) : null,
        ssn: dto.ssn,
        title: dto.title,
        department: dto.department,
        employment: dto.employment,
        email: dto.email,
        phone: dto.phone,
        address: dto.address,
        startDate: new Date(dto.startDate),
        status: dto.status,
        annualSalary: dto.annualSalary,
        visa: dto.visa,
        emergencyContact: dto.emergencyContact,
      },
    });
    await this.auditService.log({ companyId, userId: actorId, action: "Created", module: "Employees", details: `Created employee ${employee.name} (${employee.employeeCode})` });
    return employee;
  }

  async update(companyId: string, actorId: string, id: string, dto: UpsertEmployeeDto) {
    await this.assertExists(companyId, id);
    const employee = await this.prisma.client.employee.update({
      where: { id },
      data: {
        employeeCode: dto.employeeCode,
        name: dto.name,
        initials: initialsOf(dto.name),
        gender: dto.gender,
        dob: dto.dob ? new Date(dto.dob) : null,
        ssn: dto.ssn,
        title: dto.title,
        department: dto.department,
        employment: dto.employment,
        email: dto.email,
        phone: dto.phone,
        address: dto.address,
        startDate: new Date(dto.startDate),
        status: dto.status,
        annualSalary: dto.annualSalary,
        visa: dto.visa,
        emergencyContact: dto.emergencyContact,
      },
    });
    await this.auditService.log({ companyId, userId: actorId, action: "Updated", module: "Employees", details: `Updated employee ${employee.name} (${employee.employeeCode})` });
    return employee;
  }

  async relatedRecordCounts(companyId: string, id: string) {
    await this.assertExists(companyId, id);
    const [payroll, expenses, revenue, reports] = await Promise.all([
      this.prisma.client.payrollRecord.count({ where: { employeeId: id } }),
      this.prisma.client.expenseRecord.count({ where: { employeeId: id } }),
      this.prisma.client.revenueRecord.count({ where: { employeeId: id } }),
      this.prisma.client.report.count({ where: { employeeId: id } }),
    ]);
    return { payroll, expenses, revenue, reports, hasRelated: payroll + expenses + revenue + reports > 0 };
  }

  /** Mirrors openEmployeeDeleteDialog()/executeDelete() from the old app:
   *  - soft: mark deleted, keep everything.
   *  - permanent + no related records: hard-delete the row.
   *  - permanent + related records + relatedMode "cascade": delete related
   *    records too, then hard-delete the employee.
   *  - permanent + related records + relatedMode "keep": can't truly remove
   *    the row without orphaning FKs, so it's marked deleted=PERMANENT
   *    (shown as "[Deleted Employee]" in the UI) while data is retained. */
  async delete(companyId: string, actorId: string, id: string, dto: DeleteEmployeeDto) {
    const employee = await this.assertExists(companyId, id);
    const reasonText = dto.reason === "Other" ? dto.reasonOther ?? "Other" : dto.reason;

    if (dto.type === "soft") {
      await this.prisma.client.employee.update({
        where: { id },
        data: { deleted: DeletionState.SOFT, deletionReason: reasonText, deletedAt: new Date() },
      });
      await this.auditService.log({ companyId, userId: actorId, action: "Soft-Deleted", module: "Employees", details: `${employee.name}: ${reasonText}` });
      return { mode: "soft" };
    }

    const counts = await this.relatedRecordCounts(companyId, id);
    if (!counts.hasRelated) {
      await this.prisma.client.employee.delete({ where: { id } });
      await this.auditService.log({ companyId, userId: actorId, action: "Permanently Deleted", module: "Employees", details: `${employee.name}: ${reasonText}` });
      return { mode: "permanent-removed" };
    }

    if (dto.relatedMode === "cascade") {
      await this.prisma.client.$transaction([
        this.prisma.client.payrollRecord.deleteMany({ where: { employeeId: id } }),
        this.prisma.client.expenseRecord.deleteMany({ where: { employeeId: id } }),
        this.prisma.client.revenueRecord.deleteMany({ where: { employeeId: id } }),
        this.prisma.client.report.updateMany({ where: { employeeId: id }, data: { employeeId: null } }),
        this.prisma.client.employee.delete({ where: { id } }),
      ]);
      await this.auditService.log({ companyId, userId: actorId, action: "Permanently Deleted (cascade)", module: "Employees", details: `${employee.name}: ${reasonText}` });
      return { mode: "permanent-removed" };
    }

    // relatedMode === "keep" (or unspecified with related records present)
    await this.prisma.client.employee.update({
      where: { id },
      data: { deleted: DeletionState.PERMANENT, deletionReason: reasonText, deletedAt: new Date() },
    });
    await this.auditService.log({ companyId, userId: actorId, action: "Marked Permanently Deleted (records kept)", module: "Employees", details: `${employee.name}: ${reasonText}` });
    return { mode: "permanent-kept" };
  }

  async bulkDelete(companyId: string, actorId: string, ids: string[], dto: DeleteEmployeeDto) {
    const results = [];
    for (const id of ids) {
      results.push(await this.delete(companyId, actorId, id, dto));
    }
    return results;
  }

  async restore(companyId: string, actorId: string, id: string) {
    const employee = await this.assertExists(companyId, id);
    if (employee.deleted === DeletionState.NONE) throw new BadRequestException("Employee is not deleted.");
    await this.prisma.client.employee.update({
      where: { id },
      data: { deleted: DeletionState.NONE, deletionReason: null, deletedAt: null },
    });
    await this.auditService.log({ companyId, userId: actorId, action: "Restored", module: "Employees", details: employee.name });
    return { restored: true };
  }

  async savePhotoKey(companyId: string, actorId: string, id: string, photoS3Key: string) {
    const employee = await this.assertExists(companyId, id);
    await this.prisma.client.employee.update({ where: { id }, data: { photoS3Key } });
    await this.auditService.log({ companyId, userId: actorId, action: "Updated photo", module: "Employees", details: employee.name });
    return { saved: true };
  }

  private async assertExists(companyId: string, id: string) {
    const employee = await this.prisma.client.employee.findFirst({ where: { id, companyId } });
    if (!employee) throw new NotFoundException("Employee not found.");
    return employee;
  }
}

function initialsOf(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}
MODULE4EOF

cat > 'apps/api/src/employees/photo.service.ts' << 'MODULE4EOF'
import { Injectable, InternalServerErrorException } from "@nestjs/common";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "crypto";

// Generates a short-lived presigned PUT URL so the browser can upload the
// employee photo directly to S3 — the file bytes never pass through this API.
@Injectable()
export class PhotoService {
  private client = new S3Client({ region: process.env.AWS_REGION ?? "us-east-1" });

  async presignUpload(employeeId: string, contentType: string) {
    const bucket = process.env.AWS_S3_BUCKET;
    if (!bucket || !process.env.AWS_ACCESS_KEY_ID) {
      throw new InternalServerErrorException(
        "Photo upload isn't configured yet — set AWS_S3_BUCKET, AWS_ACCESS_KEY_ID, and AWS_SECRET_ACCESS_KEY in .env.",
      );
    }
    const extension = contentType.split("/")[1] ?? "jpg";
    const key = `employee-photos/${employeeId}/${randomUUID()}.${extension}`;
    const command = new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: contentType });
    const uploadUrl = await getSignedUrl(this.client, command, { expiresIn: 300 });
    return { uploadUrl, key };
  }
}
MODULE4EOF

cat > 'apps/api/src/employees/employees.controller.ts' << 'MODULE4EOF'
import { Body, Controller, Get, Param, Post, Put, Query, Delete } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { EmployeesService } from "./employees.service";
import { PhotoService } from "./photo.service";
import { UpsertEmployeeDto, DeleteEmployeeDto, BulkDeleteEmployeesDto } from "./dto/employee.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

@ApiTags("employees")
@Controller("employees")
export class EmployeesController {
  constructor(private employeesService: EmployeesService, private photoService: PhotoService) {}

  @Get()
  @RequirePermission(AppModule.EMPLOYEES, "view")
  list(
    @CurrentUser() user: AuthedUser,
    @Query("search") search?: string,
    @Query("department") department?: string,
    @Query("status") status?: string,
    @Query("includeDeleted") includeDeleted?: string,
    @Query("sortBy") sortBy?: "name" | "department" | "startDate" | "profit",
    @Query("sortDir") sortDir?: "asc" | "desc",
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.employeesService.list(user.companyId, {
      search,
      department,
      status,
      includeDeleted: includeDeleted === "true",
      sortBy,
      sortDir,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get(":id")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  findOne(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.employeesService.findOne(user.companyId, id);
  }

  @Get(":id/related-counts")
  @RequirePermission(AppModule.EMPLOYEES, "view")
  relatedCounts(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.employeesService.relatedRecordCounts(user.companyId, id);
  }

  @Post()
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  create(@CurrentUser() user: AuthedUser, @Body() dto: UpsertEmployeeDto) {
    return this.employeesService.create(user.companyId, user.id, dto);
  }

  @Put(":id")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  update(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpsertEmployeeDto) {
    return this.employeesService.update(user.companyId, user.id, id, dto);
  }

  @Post(":id/delete")
  @RequirePermission(AppModule.EMPLOYEES, "delete")
  delete(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: DeleteEmployeeDto) {
    return this.employeesService.delete(user.companyId, user.id, id, dto);
  }

  @Post("bulk-delete")
  @RequirePermission(AppModule.EMPLOYEES, "delete")
  bulkDelete(@CurrentUser() user: AuthedUser, @Body() dto: BulkDeleteEmployeesDto) {
    return this.employeesService.bulkDelete(user.companyId, user.id, dto.ids, dto);
  }

  @Post(":id/restore")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  restore(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.employeesService.restore(user.companyId, user.id, id);
  }

  @Post(":id/photo-presign")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  presignPhoto(@Param("id") id: string, @Body("contentType") contentType: string) {
    return this.photoService.presignUpload(id, contentType || "image/jpeg");
  }

  @Put(":id/photo")
  @RequirePermission(AppModule.EMPLOYEES, "edit")
  savePhotoKey(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body("photoS3Key") photoS3Key: string) {
    return this.employeesService.savePhotoKey(user.companyId, user.id, id, photoS3Key);
  }
}
MODULE4EOF

cat > 'apps/api/src/employees/employees.module.ts' << 'MODULE4EOF'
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
MODULE4EOF

cat > 'apps/api/package.json' << 'MODULE4EOF'
{
  "name": "@invergis/api",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "build": "nest build",
    "start": "nest start",
    "dev": "nest start --watch",
    "start:prod": "node dist/main",
    "lint": "eslint \"src/**/*.ts\"",
    "test": "jest"
  },
  "dependencies": {
    "@invergis/database": "workspace:*",
    "@invergis/shared": "workspace:*",
    "@prisma/client": "^5.19.0",
    "@nestjs/common": "^10.4.0",
    "@nestjs/config": "^3.2.0",
    "@nestjs/core": "^10.4.0",
    "@nestjs/jwt": "^10.2.0",
    "@nestjs/passport": "^10.0.0",
    "@nestjs/platform-express": "^10.4.0",
    "@nestjs/swagger": "^7.4.0",
    "@nestjs/throttler": "^6.2.0",
    "@nestjs/bullmq": "^10.2.0",
    "@aws-sdk/client-s3": "^3.658.0",
    "@aws-sdk/s3-request-presigner": "^3.658.0",
    "bullmq": "^5.12.0",
    "ioredis": "^5.4.0",
    "bcrypt": "^5.1.1",
    "otplib": "^12.0.1",
    "passport": "^0.7.0",
    "passport-jwt": "^4.0.1",
    "passport-local": "^1.0.0",
    "class-transformer": "^0.5.1",
    "class-validator": "^0.14.1",
    "helmet": "^7.1.0",
    "reflect-metadata": "^0.2.2",
    "rxjs": "^7.8.1"
  },
  "devDependencies": {
    "@nestjs/cli": "^10.4.0",
    "@nestjs/testing": "^10.4.0",
    "@types/bcrypt": "^5.0.2",
    "@types/express": "^4.17.21",
    "@types/node": "^20.14.0",
    "@types/passport-jwt": "^4.0.1",
    "@types/passport-local": "^1.0.38",
    "typescript": "^5.6.0"
  }
}
MODULE4EOF

cat > 'apps/api/src/app.module.ts' << 'MODULE4EOF'
import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ConfigModule } from "@nestjs/config";
import { ThrottlerModule } from "@nestjs/throttler";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./auth/auth.module";
import { UsersModule } from "./users/users.module";
import { AuditModule } from "./audit/audit.module";
import { DashboardModule } from "./dashboard/dashboard.module";
import { EmployeesModule } from "./employees/employees.module";
import { JwtAuthGuard } from "./auth/guards/jwt-auth.guard";
import { RolesGuard } from "./auth/guards/roles.guard";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]), // global rate limit; auth endpoints tighten further
    PrismaModule,
    AuthModule,
    UsersModule,
    AuditModule,
    DashboardModule,
    EmployeesModule,
    // Next modules land here in this order, one at a time:
    // PayrollModule, ExpensesModule, RevenueModule,
    // ReportsModule, SettingsModule, AiModule
  ],
  providers: [
    // Applied globally: every route requires a valid JWT unless marked @Public(),
    // and every route enforcing @Roles(...)/@RequirePermission(...) gets checked.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
MODULE4EOF

cat > 'apps/web/lib/api-client-browser.ts' << 'MODULE4EOF'
"use client";

// Client-component API helper. Routes through /api/proxy/* (same-origin),
// which attaches the Auth.js-managed access token server-side — the browser
// never holds the raw JWT.
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/proxy${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message ?? `Request failed: ${res.status}`);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : (undefined as T);
}

export const apiFetchClient = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: "PUT", body: body ? JSON.stringify(body) : undefined }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};
MODULE4EOF

cat > 'apps/web/hooks/use-dashboard.ts' << 'MODULE4EOF'
"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

export interface DashboardSummary {
  employeeCount: number;
  activeEmployeeCount: number;
  payrollCost: number;
  expenseCost: number;
  revenueTotal: number;
  profitTotal: number;
  marginPercent: number;
}

export interface MonthlyPerformance {
  month: string;
  payroll: number;
  revenue: number;
  profit: number;
}

export interface TopPerformer {
  id: string;
  name: string;
  initials: string;
  department: string;
  profit: number;
  margin: number;
  revenue: number;
}

export function useDashboardSummary() {
  return useQuery({
    queryKey: ["dashboard", "summary"],
    queryFn: () => apiFetchClient.get<DashboardSummary>("/api/dashboard/summary"),
  });
}

export function useMonthlyPerformance() {
  return useQuery({
    queryKey: ["dashboard", "monthly-performance"],
    queryFn: () => apiFetchClient.get<MonthlyPerformance[]>("/api/dashboard/monthly-performance"),
  });
}

export function useTopPerformers() {
  return useQuery({
    queryKey: ["dashboard", "top-performers"],
    queryFn: () => apiFetchClient.get<TopPerformer[]>("/api/dashboard/top-performers"),
  });
}
MODULE4EOF

cat > 'apps/web/hooks/use-employees.ts' << 'MODULE4EOF'
"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";
import type { EmployeeInput, EmployeeDeleteInput } from "@invergis/shared";

export interface EmployeeListItem {
  id: string;
  employeeCode: string;
  name: string;
  initials: string;
  department: string;
  status: "ACTIVE" | "INACTIVE";
  employment: string;
  startDate: string;
  deleted: "NONE" | "SOFT" | "PERMANENT";
  photoS3Key: string | null;
  payrollCost: number;
  expenseCost: number;
  revenue: number;
  profit: number;
  margin: number;
}

export interface EmployeeListResult {
  items: EmployeeListItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface EmployeeListParams {
  search?: string;
  department?: string;
  status?: string;
  includeDeleted?: boolean;
  sortBy?: "name" | "department" | "startDate" | "profit";
  sortDir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

function buildQuery(params: EmployeeListParams) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== "") q.set(k, String(v));
  });
  const qs = q.toString();
  return qs ? `?${qs}` : "";
}

export function useEmployees(params: EmployeeListParams) {
  return useQuery({
    queryKey: ["employees", params],
    queryFn: () => apiFetchClient.get<EmployeeListResult>(`/api/employees${buildQuery(params)}`),
  });
}

export function useEmployee(id: string | undefined) {
  return useQuery({
    queryKey: ["employees", id],
    queryFn: () => apiFetchClient.get(`/api/employees/${id}`),
    enabled: !!id,
  });
}

export function useRelatedCounts(id: string | undefined) {
  return useQuery({
    queryKey: ["employees", id, "related-counts"],
    queryFn: () => apiFetchClient.get<{ payroll: number; expenses: number; revenue: number; reports: number; hasRelated: boolean }>(
      `/api/employees/${id}/related-counts`,
    ),
    enabled: !!id,
  });
}

export function useCreateEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: EmployeeInput) => apiFetchClient.post("/api/employees", data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["employees"] }),
  });
}

export function useUpdateEmployee(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: EmployeeInput) => apiFetchClient.put(`/api/employees/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["employees"] }),
  });
}

export function useDeleteEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: EmployeeDeleteInput & { id: string }) => apiFetchClient.post(`/api/employees/${id}/delete`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["employees"] }),
  });
}

export function useBulkDeleteEmployees() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ ids, ...data }: EmployeeDeleteInput & { ids: string[] }) => apiFetchClient.post(`/api/employees/bulk-delete`, { ids, ...data }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["employees"] }),
  });
}

export function useRestoreEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetchClient.post(`/api/employees/${id}/restore`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["employees"] }),
  });
}

export function useUploadPhoto(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (file: File) => {
      const { uploadUrl, key } = await apiFetchClient.post<{ uploadUrl: string; key: string }>(`/api/employees/${id}/photo-presign`, {
        contentType: file.type,
      });
      await fetch(uploadUrl, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
      return apiFetchClient.put(`/api/employees/${id}/photo`, { photoS3Key: key });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["employees"] });
      qc.invalidateQueries({ queryKey: ["employees", id] });
    },
  });
}
MODULE4EOF

cat > 'apps/web/components/employee-delete-dialog.tsx' << 'MODULE4EOF'
"use client";

import { useState } from "react";
import { DELETE_REASONS } from "@invergis/shared";

interface RelatedCounts {
  payroll: number;
  expenses: number;
  revenue: number;
  reports: number;
  hasRelated: boolean;
}

interface Props {
  title: string;
  targetLabel: string; // e.g. employee name, or "3 selected employees"
  relatedCounts?: RelatedCounts; // omit for bulk delete (original app doesn't show this there either)
  onCancel: () => void;
  onConfirm: (data: { type: "soft" | "permanent"; reason: string; reasonOther?: string; relatedMode?: "cascade" | "keep" }) => void;
  isPending?: boolean;
}

export function DeleteEmployeeDialog({ title, targetLabel, relatedCounts, onCancel, onConfirm, isPending }: Props) {
  const [type, setType] = useState<"soft" | "permanent">("soft");
  const [reason, setReason] = useState("");
  const [reasonOther, setReasonOther] = useState("");
  const [relatedMode, setRelatedMode] = useState<"cascade" | "keep">("cascade");
  const [error, setError] = useState<string | null>(null);

  const showRelatedChoice = type === "permanent" && relatedCounts?.hasRelated;

  function handleConfirm() {
    if (!reason) return setError("Please select a reason for deletion.");
    if (reason === "Other" && !reasonOther.trim()) return setError("Please describe the reason for deletion.");
    setError(null);
    onConfirm({ type, reason, reasonOther: reason === "Other" ? reasonOther : undefined, relatedMode: showRelatedChoice ? relatedMode : undefined });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold">{title}</h2>
          <button onClick={onCancel} className="text-slate-400 hover:text-slate-600">×</button>
        </div>

        <p className="text-sm text-slate-600">
          Are you sure you want to delete <b>{targetLabel}</b>?
        </p>

        {relatedCounts?.hasRelated && (
          <div className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
            This employee has related records — Payroll: {relatedCounts.payroll}, Expenses: {relatedCounts.expenses}, Revenue:{" "}
            {relatedCounts.revenue}, Reports: {relatedCounts.reports}.
          </div>
        )}

        {showRelatedChoice && (
          <div className="mt-3 space-y-2 text-sm">
            <label className="flex items-start gap-2">
              <input type="radio" checked={relatedMode === "cascade"} onChange={() => setRelatedMode("cascade")} className="mt-1" />
              Delete employee and all related records
            </label>
            <label className="flex items-start gap-2">
              <input type="radio" checked={relatedMode === "keep"} onChange={() => setRelatedMode("keep")} className="mt-1" />
              Keep related records but mark employee as Deleted
            </label>
          </div>
        )}

        <label className="mt-4 block text-xs font-medium text-slate-500">DELETE TYPE</label>
        <select value={type} onChange={(e) => setType(e.target.value as "soft" | "permanent")} className="mt-1 w-full rounded-md border border-border px-3 py-2 text-sm">
          <option value="soft">Soft Delete (mark as Deleted, keep all data)</option>
          <option value="permanent">Permanent Delete (remove all data)</option>
        </select>

        <label className="mt-3 block text-xs font-medium text-slate-500">REASON FOR DELETION</label>
        <select value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 w-full rounded-md border border-border px-3 py-2 text-sm">
          <option value="">Select a reason…</option>
          {DELETE_REASONS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>

        {reason === "Other" && (
          <textarea
            value={reasonOther}
            onChange={(e) => setReasonOther(e.target.value)}
            placeholder="Enter reason"
            className="mt-3 w-full rounded-md border border-border px-3 py-2 text-sm"
          />
        )}

        {error && <p className="mt-2 text-xs text-red-600">{error}</p>}

        <div className="mt-3 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">⚠ This action cannot be undone.</div>

        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onCancel} className="rounded-md border border-border px-4 py-2 text-sm">Cancel</button>
          <button
            onClick={handleConfirm}
            disabled={isPending}
            className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
          >
            {isPending ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
MODULE4EOF

cat > 'apps/web/components/employee-form.tsx' << 'MODULE4EOF'
"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { employeeSchema, type EmployeeInput } from "@invergis/shared";

const DEPARTMENTS = ["Engineering", "Operations", "Finance", "Sales"];

interface Props {
  defaultValues?: Partial<EmployeeInput>;
  onSubmit: (values: EmployeeInput) => void;
  isPending?: boolean;
  submitLabel?: string;
}

export function EmployeeForm({ defaultValues, onSubmit, isPending, submitLabel = "Save" }: Props) {
  const form = useForm<EmployeeInput>({
    resolver: zodResolver(employeeSchema),
    defaultValues: { employment: "FULL_TIME", status: "ACTIVE", ...defaultValues },
  });

  const err = (field: keyof EmployeeInput) => form.formState.errors[field]?.message as string | undefined;
  const inputClass = "mt-1 w-full rounded-md border border-border px-3 py-2 text-sm";
  const labelClass = "text-xs font-medium text-slate-500";

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <label className={labelClass}>EMPLOYEE ID
        <input className={inputClass} {...form.register("employeeCode")} />
        {err("employeeCode") && <p className="mt-1 text-xs text-red-600">{err("employeeCode")}</p>}
      </label>
      <label className={labelClass}>FULL NAME
        <input className={inputClass} {...form.register("name")} />
        {err("name") && <p className="mt-1 text-xs text-red-600">{err("name")}</p>}
      </label>
      <label className={labelClass}>GENDER
        <input className={inputClass} {...form.register("gender")} />
      </label>
      <label className={labelClass}>DATE OF BIRTH
        <input type="date" className={inputClass} {...form.register("dob")} />
      </label>
      <label className={labelClass}>TITLE
        <input className={inputClass} {...form.register("title")} />
      </label>
      <label className={labelClass}>DEPARTMENT
        <select className={inputClass} {...form.register("department")}>
          <option value="">Select…</option>
          {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        {err("department") && <p className="mt-1 text-xs text-red-600">{err("department")}</p>}
      </label>
      <label className={labelClass}>EMPLOYMENT TYPE
        <select className={inputClass} {...form.register("employment")}>
          <option value="FULL_TIME">Full-time</option>
          <option value="PART_TIME">Part-time</option>
          <option value="CONTRACT">Contract</option>
          <option value="INTERN">Intern</option>
        </select>
      </label>
      <label className={labelClass}>EMAIL
        <input type="email" className={inputClass} {...form.register("email")} />
        {err("email") && <p className="mt-1 text-xs text-red-600">{err("email")}</p>}
      </label>
      <label className={labelClass}>PHONE
        <input className={inputClass} {...form.register("phone")} />
      </label>
      <label className={labelClass}>ADDRESS
        <input className={inputClass} {...form.register("address")} />
      </label>
      <label className={labelClass}>DATE OF JOINING
        <input type="date" className={inputClass} {...form.register("startDate")} />
        {err("startDate") && <p className="mt-1 text-xs text-red-600">{err("startDate")}</p>}
      </label>
      <label className={labelClass}>STATUS
        <select className={inputClass} {...form.register("status")}>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </label>
      <label className={labelClass}>ANNUAL SALARY
        <input type="number" step="0.01" className={inputClass} {...form.register("annualSalary")} />
        {err("annualSalary") && <p className="mt-1 text-xs text-red-600">{err("annualSalary")}</p>}
      </label>
      <label className={labelClass}>VISA STATUS
        <input className={inputClass} {...form.register("visa")} />
      </label>
      <label className={`${labelClass} md:col-span-2`}>EMERGENCY CONTACT
        <input className={inputClass} {...form.register("emergencyContact")} />
      </label>

      <div className="md:col-span-2 flex justify-end gap-2 pt-2">
        <button type="submit" disabled={isPending} className="rounded-md bg-primary px-5 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60">
          {isPending ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
MODULE4EOF

cat > 'apps/web/app/(dashboard)/employees/page.tsx' << 'MODULE4EOF'
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  useEmployees,
  useDeleteEmployee,
  useBulkDeleteEmployees,
  useRestoreEmployee,
  useRelatedCounts,
  type EmployeeListItem,
} from "@/hooks/use-employees";
import { DeleteEmployeeDialog } from "@/components/employee-delete-dialog";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

const DEPARTMENTS = ["Engineering", "Operations", "Finance", "Sales"];
const PAGE_SIZE = 10;

export default function EmployeesPage() {
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [status, setStatus] = useState("");
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [sortBy, setSortBy] = useState<"name" | "department" | "startDate" | "profit">("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleteTarget, setDeleteTarget] = useState<EmployeeListItem | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const { data, isLoading } = useEmployees({ search, department, status, includeDeleted, sortBy, sortDir, page, pageSize: PAGE_SIZE });
  const { data: relatedCounts } = useRelatedCounts(deleteTarget?.id);
  const deleteEmployee = useDeleteEmployee();
  const bulkDelete = useBulkDeleteEmployees();
  const restoreEmployee = useRestoreEmployee();

  const items = data?.items ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  function toggleSort(col: typeof sortBy) {
    if (sortBy === col) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else {
      setSortBy(col);
      setSortDir("asc");
    }
  }

  function toggleSelect(id: string) {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  }

  function toggleSelectAll() {
    if (selected.size === items.length) setSelected(new Set());
    else setSelected(new Set(items.map((e) => e.id)));
  }

  const SortHeader = ({ col, children }: { col: typeof sortBy; children: React.ReactNode }) => (
    <th className="cursor-pointer select-none px-3 py-2 text-left text-xs font-medium text-slate-500" onClick={() => toggleSort(col)}>
      {children} {sortBy === col ? (sortDir === "asc" ? "↑" : "↓") : ""}
    </th>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Employees</h1>
          <p className="text-sm text-slate-500">{data ? `${data.total} employees in your organization` : "Loading…"}</p>
        </div>
        <Link href="/employees/new" className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
          + Add Employee
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search employee or department"
          className="flex-1 min-w-[200px] rounded-md border border-border px-3 py-2 text-sm"
        />
        <select value={department} onChange={(e) => { setDepartment(e.target.value); setPage(1); }} className="rounded-md border border-border px-3 py-2 text-sm">
          <option value="">All departments</option>
          {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="rounded-md border border-border px-3 py-2 text-sm">
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" checked={includeDeleted} onChange={(e) => { setIncludeDeleted(e.target.checked); setPage(1); }} />
          Show deleted
        </label>
      </div>

      {selected.size > 0 && (
        <div className="flex items-center gap-3 rounded-md bg-slate-100 px-4 py-2 text-sm">
          <span>{selected.size} selected</span>
          <button onClick={() => setBulkDeleteOpen(true)} className="rounded-md border border-red-300 px-3 py-1 text-red-600">
            Delete Selected
          </button>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-border bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-slate-50">
            <tr>
              <th className="w-10 px-3 py-2">
                <input type="checkbox" checked={items.length > 0 && selected.size === items.length} onChange={toggleSelectAll} />
              </th>
              <SortHeader col="name">Employee</SortHeader>
              <SortHeader col="department">Department</SortHeader>
              <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Payroll cost</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Revenue</th>
              <SortHeader col="profit">Profit</SortHeader>
              <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Status</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={8} className="px-3 py-8 text-center text-slate-400">Loading…</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={8} className="px-3 py-8 text-center text-slate-400">No employees match your filters.</td></tr>
            ) : (
              items.map((e) => (
                <tr key={e.id} className="border-b border-border last:border-0 hover:bg-slate-50">
                  <td className="px-3 py-2">
                    {e.deleted === "NONE" && <input type="checkbox" checked={selected.has(e.id)} onChange={() => toggleSelect(e.id)} />}
                  </td>
                  <td className="px-3 py-2">
                    {e.deleted === "PERMANENT" ? (
                      <span className="text-slate-400">[Deleted Employee]</span>
                    ) : (
                      <Link href={`/employees/${e.id}`} className="flex items-center gap-2 hover:underline">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-xs font-medium">{e.initials}</span>
                        {e.name}
                      </Link>
                    )}
                  </td>
                  <td className="px-3 py-2">{e.department}</td>
                  <td className="px-3 py-2">{money(e.payrollCost)}</td>
                  <td className="px-3 py-2">{money(e.revenue)}</td>
                  <td className={`px-3 py-2 font-medium ${e.profit < 0 ? "text-red-600" : ""}`}>{money(e.profit)}</td>
                  <td className="px-3 py-2">
                    {e.deleted !== "NONE" ? (
                      <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs">Deleted</span>
                    ) : (
                      <span className={`rounded-full px-2 py-0.5 text-xs ${e.status === "ACTIVE" ? "bg-green-100 text-green-700" : "bg-slate-200 text-slate-600"}`}>
                        {e.status === "ACTIVE" ? "Active" : "Inactive"}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    {e.deleted !== "NONE" ? (
                      <button onClick={() => restoreEmployee.mutate(e.id)} className="text-xs text-primary hover:underline">↺ Restore</button>
                    ) : (
                      <button onClick={() => setDeleteTarget(e)} className="text-xs text-red-600 hover:underline">🗑 Delete</button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm text-slate-500">
        <span>Showing {items.length} of {data?.total ?? 0} employees</span>
        <div className="flex items-center gap-2">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-md border border-border px-3 py-1 disabled:opacity-40">‹ Previous</button>
          <span>{page} / {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="rounded-md border border-border px-3 py-1 disabled:opacity-40">Next ›</button>
        </div>
      </div>

      {deleteTarget && (
        <DeleteEmployeeDialog
          title="Delete Employee"
          targetLabel={deleteTarget.name}
          relatedCounts={relatedCounts}
          isPending={deleteEmployee.isPending}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={(data) => {
            deleteEmployee.mutate({ id: deleteTarget.id, ...data }, { onSuccess: () => setDeleteTarget(null) });
          }}
        />
      )}

      {bulkDeleteOpen && (
        <DeleteEmployeeDialog
          title="Delete Selected Employees"
          targetLabel={`${selected.size} selected employees`}
          isPending={bulkDelete.isPending}
          onCancel={() => setBulkDeleteOpen(false)}
          onConfirm={(data) => {
            bulkDelete.mutate({ ids: Array.from(selected), ...data }, {
              onSuccess: () => { setBulkDeleteOpen(false); setSelected(new Set()); },
            });
          }}
        />
      )}
    </div>
  );
}
MODULE4EOF

cat > 'apps/web/app/(dashboard)/employees/new/page.tsx' << 'MODULE4EOF'
"use client";

import { useRouter } from "next/navigation";
import { useCreateEmployee } from "@/hooks/use-employees";
import { EmployeeForm } from "@/components/employee-form";
import type { EmployeeInput } from "@invergis/shared";

export default function NewEmployeePage() {
  const router = useRouter();
  const createEmployee = useCreateEmployee();

  function handleSubmit(values: EmployeeInput) {
    createEmployee.mutate(values, {
      onSuccess: () => router.push("/employees"),
    });
  }

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-lg font-semibold">Add Employee</h1>
      {createEmployee.isError && (
        <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{(createEmployee.error as Error).message}</div>
      )}
      <div className="rounded-xl border border-border bg-white p-6">
        <EmployeeForm onSubmit={handleSubmit} isPending={createEmployee.isPending} submitLabel="Add Employee" />
      </div>
    </div>
  );
}
MODULE4EOF

cat > 'apps/web/app/(dashboard)/employees/[id]/page.tsx' << 'MODULE4EOF'
"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  useEmployee,
  useUpdateEmployee,
  useDeleteEmployee,
  useRelatedCounts,
  useUploadPhoto,
} from "@/hooks/use-employees";
import { EmployeeForm } from "@/components/employee-form";
import { DeleteEmployeeDialog } from "@/components/employee-delete-dialog";
import type { EmployeeInput } from "@invergis/shared";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

export default function EmployeeProfilePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const { data: employee, isLoading } = useEmployee(id);
  const { data: relatedCounts } = useRelatedCounts(id);
  const updateEmployee = useUpdateEmployee(id);
  const deleteEmployee = useDeleteEmployee();
  const uploadPhoto = useUploadPhoto(id);

  if (isLoading || !employee) return <div className="text-sm text-slate-400">Loading…</div>;

  const e = employee as any;

  function handleSave(values: EmployeeInput) {
    updateEmployee.mutate(values, { onSuccess: () => setEditing(false) });
  }

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="relative">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-lg font-medium">{e.initials}</span>
            <label className="absolute -bottom-1 -right-1 cursor-pointer rounded-full bg-primary px-1.5 py-1 text-[10px] text-primary-foreground">
              📷
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(ev) => {
                  const file = ev.target.files?.[0];
                  if (file) uploadPhoto.mutate(file);
                }}
              />
            </label>
          </div>
          <div>
            <h1 className="text-lg font-semibold">{e.name}</h1>
            <p className="text-sm text-slate-500">{e.title || e.department} · {e.employeeCode}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {!editing && (
            <>
              <button onClick={() => setEditing(true)} className="rounded-md border border-border px-4 py-2 text-sm">Edit</button>
              {e.deleted === "NONE" && (
                <button onClick={() => setDeleteOpen(true)} className="rounded-md border border-red-300 px-4 py-2 text-sm text-red-600">Delete</button>
              )}
            </>
          )}
        </div>
      </div>

      {uploadPhoto.isError && <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{(uploadPhoto.error as Error).message}</div>}

      {editing ? (
        <div className="rounded-xl border border-border bg-white p-6">
          <EmployeeForm
            defaultValues={{
              ...e,
              dob: e.dob ? e.dob.slice(0, 10) : undefined,
              startDate: e.startDate ? e.startDate.slice(0, 10) : undefined,
              annualSalary: Number(e.annualSalary),
            }}
            onSubmit={handleSave}
            isPending={updateEmployee.isPending}
            submitLabel="Save Changes"
          />
          <button onClick={() => setEditing(false)} className="mt-2 text-sm text-slate-500 hover:underline">Cancel</button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-border bg-white p-4">
              <div className="text-xs text-slate-500">Payroll cost</div>
              <div className="mt-1 text-xl font-semibold">{money(e.payrollCost)}</div>
            </div>
            <div className="rounded-xl border border-border bg-white p-4">
              <div className="text-xs text-slate-500">Revenue</div>
              <div className="mt-1 text-xl font-semibold">{money(e.revenue)}</div>
            </div>
            <div className="rounded-xl border border-border bg-white p-4">
              <div className="text-xs text-slate-500">Other expenses</div>
              <div className="mt-1 text-xl font-semibold">{money(e.expenseCost)}</div>
            </div>
            <div className="rounded-xl border border-border bg-white p-4">
              <div className="text-xs text-slate-500">Profit</div>
              <div className={`mt-1 text-xl font-semibold ${e.profit < 0 ? "text-red-600" : ""}`}>{money(e.profit)}</div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-white p-6">
            <h2 className="mb-3 text-sm font-medium">Profile details</h2>
            <div className="grid grid-cols-2 gap-y-2 text-sm">
              <span className="text-slate-500">Department</span><span>{e.department}</span>
              <span className="text-slate-500">Employment type</span><span>{e.employment.replace("_", " ")}</span>
              <span className="text-slate-500">Email</span><span>{e.email || "—"}</span>
              <span className="text-slate-500">Phone</span><span>{e.phone || "—"}</span>
              <span className="text-slate-500">Address</span><span>{e.address || "—"}</span>
              <span className="text-slate-500">Date of joining</span><span>{e.startDate ? new Date(e.startDate).toLocaleDateString() : "—"}</span>
              <span className="text-slate-500">Status</span><span>{e.status}</span>
              <span className="text-slate-500">Annual salary</span><span>{money(Number(e.annualSalary))}</span>
              <span className="text-slate-500">Visa status</span><span>{e.visa || "—"}</span>
              <span className="text-slate-500">Emergency contact</span><span>{e.emergencyContact || "—"}</span>
            </div>
          </div>
        </>
      )}

      {deleteOpen && (
        <DeleteEmployeeDialog
          title="Delete Employee"
          targetLabel={e.name}
          relatedCounts={relatedCounts}
          isPending={deleteEmployee.isPending}
          onCancel={() => setDeleteOpen(false)}
          onConfirm={(data) => {
            deleteEmployee.mutate({ id, ...data }, { onSuccess: () => router.push("/employees") });
          }}
        />
      )}
    </div>
  );
}
MODULE4EOF

cat > 'apps/web/app/(dashboard)/layout.tsx' << 'MODULE4EOF'
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

// Shell for the protected app area. Full Sidebar navigation (Employees,
// Payroll, Expenses, Revenue, Reports, Settings) fills in as each of those
// modules lands — for now it links only to what's built.
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session) redirect("/login");

  return (
    <div className="flex min-h-screen">
      <aside className="w-60 border-r border-border bg-white p-4">
        <div className="mb-6 text-sm font-semibold">Invergis HRMS</div>
        <nav className="space-y-1 text-sm">
          <a href="/dashboard" className="block rounded-md px-3 py-2 font-medium text-slate-600 hover:bg-slate-50">
            Dashboard
          </a>
          <a href="/employees" className="block rounded-md px-3 py-2 font-medium text-slate-600 hover:bg-slate-50">
            Employees
          </a>
          <span className="block cursor-not-allowed rounded-md px-3 py-2 text-slate-300">Payroll</span>
          <span className="block cursor-not-allowed rounded-md px-3 py-2 text-slate-300">Expenses</span>
          <span className="block cursor-not-allowed rounded-md px-3 py-2 text-slate-300">Revenue</span>
          <span className="block cursor-not-allowed rounded-md px-3 py-2 text-slate-300">Reports</span>
          <span className="block cursor-not-allowed rounded-md px-3 py-2 text-slate-300">Settings</span>
        </nav>
      </aside>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}
MODULE4EOF

echo "Module 4 files written."

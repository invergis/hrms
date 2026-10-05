import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ConfigModule } from "@nestjs/config";
import { ThrottlerModule, ThrottlerGuard } from "@nestjs/throttler";
import { PrismaModule } from "./prisma/prisma.module";
import { CryptoModule } from "./common/crypto/crypto.module";
import { MailModule } from "./common/mail/mail.module";
import { StorageModule } from "./common/storage/storage.module";
import { StorageController } from "./common/storage/storage.controller";
import { AuthModule } from "./auth/auth.module";
import { UsersModule } from "./users/users.module";
import { AuditModule } from "./audit/audit.module";
import { DashboardModule } from "./dashboard/dashboard.module";
import { EmployeesModule } from "./employees/employees.module";
import { C2CModule } from "./c2c/c2c.module";
import { PayrollModule } from "./payroll/payroll.module";
import { ExpensesModule } from "./expenses/expenses.module";
import { RevenueModule } from "./revenue/revenue.module";
import { TimesheetsModule } from "./timesheets/timesheets.module";
import { VendorInvoicesModule } from "./vendor-invoices/vendor-invoices.module";
import { ReportsModule } from "./reports/reports.module";
import { SettingsModule } from "./settings/settings.module";
import { RecruitmentModule } from "./recruitment/recruitment.module";
import { HealthModule } from "./health/health.module";
import { BenchSalesModule } from "./bench-sales/bench-sales.module";
import { RecruitersModule } from "./recruiters/recruiters.module";
import { JwtAuthGuard } from "./auth/guards/jwt-auth.guard";
import { RolesGuard } from "./auth/guards/roles.guard";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]), // global rate limit; auth endpoints tighten further
    PrismaModule,
    CryptoModule,
    MailModule,
    StorageModule,
    AuthModule,
    UsersModule,
    AuditModule,
    DashboardModule,
    EmployeesModule,
    C2CModule,
    PayrollModule,
    ExpensesModule,
    RevenueModule,
    TimesheetsModule,
    VendorInvoicesModule,
    ReportsModule,
    SettingsModule,
    RecruitmentModule,
    HealthModule,
    BenchSalesModule,
    RecruitersModule,
    // Next modules land here in this order, one at a time:
    // AiModule
  ],
  controllers: [StorageController],
  providers: [
    // Applied globally, in order: the throttler counts every request first
    // (including @Public() ones like login — that's the whole point), then
    // every route requires a valid JWT unless marked @Public(), and every
    // route enforcing @Roles(...)/@RequirePermission(...) gets checked.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}

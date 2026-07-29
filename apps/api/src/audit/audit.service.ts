import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

// Mirrors the auditLogs[] feature from the old app (Settings > Audit Log tab):
// every create/update/delete/approve/login action gets recorded here.
@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  log(params: { companyId: string; userId: string; action: string; module: string; details: string; ipAddress?: string }) {
    return this.prisma.client.auditLog.create({ data: params });
  }
}

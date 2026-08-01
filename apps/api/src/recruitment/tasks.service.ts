import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { UpsertRecruiterTaskDto } from "./dto/recruitment.dto";
import { Prisma } from "@prisma/client";

@Injectable()
export class RecruiterTasksService {
  constructor(private prisma: PrismaService, private auditService: AuditService) {}

  async list(companyId: string, query: { status?: string; type?: string; assigneeId?: string; candidateId?: string; due?: string }) {
    const { status, type, assigneeId, candidateId, due } = query;

    const now = new Date();
    const endOfToday = new Date(now); endOfToday.setHours(23, 59, 59, 999);
    const endOfWeek = new Date(now); endOfWeek.setDate(now.getDate() + 7);

    const where: Prisma.RecruiterTaskWhereInput = {
      companyId,
      ...(status ? { status: status as any } : {}),
      ...(type ? { type: type as any } : {}),
      ...(assigneeId ? { assigneeId } : {}),
      ...(candidateId ? { candidateId } : {}),
      ...(due === "overdue" ? { dueDate: { lt: now }, status: "OPEN" } : {}),
      ...(due === "today" ? { dueDate: { gte: new Date(now.toDateString()), lte: endOfToday } } : {}),
      ...(due === "week" ? { dueDate: { gte: now, lte: endOfWeek } } : {}),
    };

    const items = await this.prisma.client.recruiterTask.findMany({
      where,
      orderBy: [{ status: "asc" }, { dueDate: "asc" }],
      include: {
        candidate: { select: { id: true, name: true, initials: true } },
        assignee: { select: { id: true, name: true } },
      },
      take: 200,
    });

    return { items, total: items.length };
  }

  async summary(companyId: string) {
    const now = new Date();
    const endOfToday = new Date(now); endOfToday.setHours(23, 59, 59, 999);
    const startOfToday = new Date(now.toDateString());

    const [open, overdue, dueToday, completed] = await Promise.all([
      this.prisma.client.recruiterTask.count({ where: { companyId, status: "OPEN" } }),
      this.prisma.client.recruiterTask.count({ where: { companyId, status: "OPEN", dueDate: { lt: now } } }),
      this.prisma.client.recruiterTask.count({ where: { companyId, status: "OPEN", dueDate: { gte: startOfToday, lte: endOfToday } } }),
      this.prisma.client.recruiterTask.count({ where: { companyId, status: "DONE" } }),
    ]);

    return { open, overdue, dueToday, completed };
  }

  async create(companyId: string, actorId: string, dto: UpsertRecruiterTaskDto) {
    const task = await this.prisma.client.recruiterTask.create({
      data: {
        companyId,
        title: dto.title,
        type: dto.type,
        priority: dto.priority,
        status: dto.status ?? "OPEN",
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        notes: dto.notes,
        candidateId: dto.candidateId || null,
        assigneeId: dto.assigneeId || null,
        createdById: actorId,
      },
    });
    await this.auditService.log({ companyId, userId: actorId, action: "Created", module: "Recruitment", details: `Created task "${task.title}"` });
    return task;
  }

  async update(companyId: string, actorId: string, id: string, dto: UpsertRecruiterTaskDto) {
    await this.assertExists(companyId, id);
    const task = await this.prisma.client.recruiterTask.update({
      where: { id },
      data: {
        title: dto.title,
        type: dto.type,
        priority: dto.priority,
        status: dto.status,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        notes: dto.notes,
        candidateId: dto.candidateId || null,
        assigneeId: dto.assigneeId || null,
        completedAt: dto.status === "DONE" ? new Date() : null,
      },
    });
    return task;
  }

  async complete(companyId: string, actorId: string, id: string) {
    const existing = await this.assertExists(companyId, id);
    const task = await this.prisma.client.recruiterTask.update({
      where: { id },
      data: { status: "DONE", completedAt: new Date() },
    });
    await this.auditService.log({ companyId, userId: actorId, action: "Completed task", module: "Recruitment", details: existing.title });
    return task;
  }

  async delete(companyId: string, actorId: string, id: string) {
    const task = await this.assertExists(companyId, id);
    await this.prisma.client.recruiterTask.delete({ where: { id } });
    await this.auditService.log({ companyId, userId: actorId, action: "Deleted task", module: "Recruitment", details: task.title });
    return { deleted: true };
  }

  private async assertExists(companyId: string, id: string) {
    const task = await this.prisma.client.recruiterTask.findFirst({ where: { id, companyId } });
    if (!task) throw new NotFoundException("Task not found.");
    return task;
  }
}

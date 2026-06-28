import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuditLogService {
  constructor(private prisma: PrismaService) {}

  async createLog(params: {
    userId?: string;
    action: string;
    entityType: string;
    entityId?: string;
    details?: any;
  }) {
    return this.prisma.auditLog.create({
      data: {
        userId: params.userId,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        details: params.details,
      },
    });
  }

  async getLogs(query: any) {
    const { userId, action, entityType, entityId, limit = 50 } = query;
    return this.prisma.auditLog.findMany({
      where: {
        userId,
        action,
        entityType,
        entityId,
      },
      orderBy: { createdAt: 'desc' },
      take: Number(limit),
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });
  }
}

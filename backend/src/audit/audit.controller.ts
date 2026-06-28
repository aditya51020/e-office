import { Controller, Get, Param, UseGuards, ForbiddenException, Req } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthGuard } from '../auth/auth.guard';

@Controller('audit')
@UseGuards(AuthGuard)
export class AuditController {
  constructor(private prisma: PrismaService) {}

  @Get('file/:id')
  async getFileAuditLogs(@Param('id') fileId: string, @Req() req: any) {
    if (!this.hasPermission(req.user, 'VIEW_FILE')) {
      throw new ForbiddenException('You do not have permission to view audit logs.');
    }

    return this.prisma.auditLog.findMany({
      where: {
        entityType: 'FILE',
        entityId: fileId,
      },
      include: {
        user: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  private hasPermission(user: any, permissionName: string): boolean {
    if (!user || !user.role || !user.role.permissions) return false;
    return user.role.permissions.some((p: any) => p.permission.name === permissionName);
  }
}

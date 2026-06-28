import { Controller, Get, Patch, Param, Body, UseGuards, Query } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { PermissionsGuard } from '../auth/permissions.guard';
import { RequirePermissions } from '../auth/permissions.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { UserStatus } from '@prisma/client';
import { AuditLogService } from '../audit/audit.service';

@Controller('admin')
@UseGuards(AuthGuard, PermissionsGuard)
@RequirePermissions('ADMIN_ACCESS')
export class AdminController {
  constructor(
    private prisma: PrismaService,
    private auditLogService: AuditLogService,
  ) {}

  @Get('users')
  @RequirePermissions('VIEW_USERS')
  async getUsers() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        createdAt: true,
        role: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Get('users/pending')
  @RequirePermissions('VIEW_USERS')
  async getPendingUsers() {
    return this.prisma.user.findMany({
      where: { status: UserStatus.PENDING },
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        createdAt: true,
      },
    });
  }

  @Patch('users/:id/approve')
  @RequirePermissions('APPROVE_USERS')
  async approveUser(
    @Param('id') id: string,
    @Body('roleId') roleId: string,
  ) {
    const user = await this.prisma.user.update({
      where: { id },
      data: { 
        status: UserStatus.ACTIVE,
        roleId,
      },
    });

    await this.auditLogService.createLog({
      action: 'APPROVE_USER',
      entityType: 'USER',
      entityId: id,
      details: { roleId },
    });

    return user;
  }

  @Patch('users/:id/reject')
  @RequirePermissions('APPROVE_USERS')
  async rejectUser(@Param('id') id: string) {
    const user = await this.prisma.user.update({
      where: { id },
      data: { status: UserStatus.REJECTED },
    });

    await this.auditLogService.createLog({
      action: 'REJECT_USER',
      entityType: 'USER',
      entityId: id,
    });

    return user;
  }

  @Patch('users/:id/role')
  @RequirePermissions('APPROVE_USERS')
  async updateUserRole(
    @Param('id') id: string,
    @Body('roleId') roleId: string,
  ) {
    const user = await this.prisma.user.update({
      where: { id },
      data: { roleId },
    });

    await this.auditLogService.createLog({
      action: 'UPDATE_USER_ROLE',
      entityType: 'USER',
      entityId: id,
      details: { roleId },
    });

    return user;
  }

  @Get('audit-logs')
  @RequirePermissions('VIEW_AUDIT_LOGS')
  async getAuditLogs(@Query() query: any) {
    return this.auditLogService.getLogs(query);
  }
}

import { Controller, Post, Get, Body, Param } from '@nestjs/common';
import { RBACService } from './rbac.service';

@Controller('rbac')
export class RBACController {
  constructor(private readonly rbacService: RBACService) {}

  @Post('roles')
  async createRole(@Body('name') name: string) {
    return this.rbacService.createRole(name);
  }

  @Get('roles')
  async getRoles() {
    return this.rbacService.getRoles();
  }

  @Post('permissions')
  async createPermission(@Body('name') name: string) {
    return this.rbacService.createPermission(name);
  }

  @Post('roles/:id/permissions')
  async assignPermissionToRole(
    @Param('id') roleId: string,
    @Body('permissionId') permissionId: string,
  ) {
    return this.rbacService.assignPermissionToRole(roleId, permissionId);
  }

  @Post('users/:id/role')
  async assignRoleToUser(
    @Param('id') userId: string,
    @Body('roleId') roleId: string,
  ) {
    return this.rbacService.assignRoleToUser(userId, roleId);
  }

  @Get('users/:id/permissions')
  async getUserPermissions(@Param('id') userId: string) {
    return this.rbacService.getUserPermissions(userId);
  }
}

import { Injectable, CanActivate, ExecutionContext, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class OwnershipGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const userId = request.user?.id;
    const fileId = request.params.id;

    if (!userId) throw new ForbiddenException('User context missing');
    if (!fileId) return true; // No file in params, skip check

    const fileRecord = await this.prisma.file.findUnique({
      where: { id: fileId },
    });

    if (!fileRecord) throw new BadRequestException('File not found');

    // Admin Override: Admin can view/act on everything
    if (request.user?.role?.name === 'ADMIN') {
      return true;
    }

    if (fileRecord.currentOwnerId !== userId) {
      throw new ForbiddenException('You are not the current owner of this file');
    }

    return true;
  }
}

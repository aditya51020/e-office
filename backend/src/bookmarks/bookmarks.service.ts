import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogService } from '../audit/audit.service';
@Injectable()
export class BookmarksService {
  constructor(
    private prisma: PrismaService,
    private auditLogService: AuditLogService,
  ) {}

  async addBookmark(userId: string, fileId: string) {
    // 1. Check if file exists
    const file = await this.prisma.file.findUnique({
      where: { id: fileId }
    });
    
    if (!file || file.isDeleted) {
      throw new NotFoundException('File not found');
    }

    // Basic visibility check: if user is employee, they must be creator or owner
    const userRole = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { role: true }
    });

    if (userRole?.role?.name === 'EMPLOYEE' && file.createdBy !== userId && file.currentOwnerId !== userId) {
      throw new ForbiddenException('You do not have permission to bookmark this file');
    }

    // 2. Check if already bookmarked
    const existing = await this.prisma.bookmark.findUnique({
      where: {
        userId_fileId: {
          userId,
          fileId,
        },
      },
    });

    if (existing) {
      throw new BadRequestException('File is already bookmarked');
    }

    // 3. Create bookmark
    const bookmark = await this.prisma.bookmark.create({
      data: {
        userId,
        fileId,
      },
    });

    await this.auditLogService.createLog({
      userId,
      action: 'ADD_BOOKMARK',
      entityType: 'FILE',
      entityId: fileId,
      details: { fileNumber: file.fileNumber },
    });

    return bookmark;
  }

  async removeBookmark(userId: string, fileId: string) {
    const existing = await this.prisma.bookmark.findUnique({
      where: {
        userId_fileId: {
          userId,
          fileId,
        },
      },
      include: { file: true },
    });

    if (!existing) {
      throw new NotFoundException('Bookmark not found');
    }

    const deleted = await this.prisma.bookmark.delete({
      where: {
        id: existing.id,
      },
    });

    await this.auditLogService.createLog({
      userId,
      action: 'REMOVE_BOOKMARK',
      entityType: 'FILE',
      entityId: fileId,
      details: { fileNumber: existing.file.fileNumber },
    });

    return deleted;
  }

  async getBookmarks(userId: string) {
    const bookmarks = await this.prisma.bookmark.findMany({
      where: { userId },
      include: {
        file: {
          include: {
            currentOwner: { select: { id: true, name: true, email: true } },
            _count: { select: { documents: true, folders: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Map to return the file objects directly with isBookmarked = true
    return bookmarks.map((b) => ({
      ...b.file,
      isBookmarked: true,
      bookmarkId: b.id,
      bookmarkedAt: b.createdAt,
    }));
  }
}

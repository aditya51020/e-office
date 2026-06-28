import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FileStatus } from '@prisma/client';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getSummaryStats() {
    const [filesActive, filesClosed, filesPending, docsCount, usersCount, totalBookmarks] = await Promise.all([
      this.prisma.file.count({ where: { status: { in: [FileStatus.CREATED, FileStatus.UNDER_REVIEW, FileStatus.FORWARDED, FileStatus.SIGNED] } } }),
      this.prisma.file.count({ where: { status: FileStatus.CLOSED } }),
      this.prisma.file.count({ where: { status: { in: [FileStatus.CREATED, FileStatus.UNDER_REVIEW] } } }),
      this.prisma.document.count(),
      this.prisma.user.count(),
      this.prisma.bookmark.count(),
    ]);
    const totalFolders = await this.prisma.registryFolder.count();
    const activeFolders = await this.prisma.registryFolder.count({ where: { status: FileStatus.CREATED } });

    return {
      files: { active: filesActive, closed: filesClosed, pending: filesPending },
      folders: { total: totalFolders, active: activeFolders },
      documents: { total: docsCount },
      users: { total: usersCount },
      bookmarks: { total: totalBookmarks }
    };
  }

  async getFileDistribution() {
    const byType = await this.prisma.file.groupBy({
      by: ['fileType'],
      _count: { id: true },
    });

    const byDepartment = await this.prisma.file.groupBy({
      by: ['department'],
      _count: { id: true },
    });

    return { byType, byDepartment };
  }

  async getBottlenecks() {
    const fiveDaysAgo = new Date();
    fiveDaysAgo.setDate(fiveDaysAgo.getDate() - 5);

    // Stalled ACTIVE Files: Not updated in 5 days
    const stalledFiles = await this.prisma.file.findMany({
      where: {
        status: { not: FileStatus.CLOSED },
        updatedAt: { lte: fiveDaysAgo },
      },
      include: {
        currentOwner: { select: { name: true, email: true } },
      },
      orderBy: { updatedAt: 'asc' },
      take: 10,
    });

    // In-Transit Folders (Now FORWARDED in new workflow)
    const inTransitFolders = await this.prisma.registryFolder.findMany({
      where: { status: FileStatus.FORWARDED },
      include: { file: { select: { fileNumber: true, subject: true } } },
      take: 10,
    });

    return { stalledFiles, inTransitFolders };
  }

  async getRecentActivity() {
    return this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: {
        user: { select: { name: true, email: true } },
      },
    });
  }

  async getPersonalizedDashboard(userId: string) {
    const [pendingFiles, filesToApprove, bookmarks, recentLogs, sentFiles] = await Promise.all([
      // 1. My Pending Files (Owned by me, not closed/rejected)
      this.prisma.file.findMany({
        where: {
          currentOwnerId: userId,
          status: { in: [FileStatus.CREATED, FileStatus.UNDER_REVIEW, FileStatus.FORWARDED, FileStatus.SIGNED] },
        },
        include: { creator: { select: { name: true } } },
        orderBy: { updatedAt: 'desc' },
        take: 10,
      }),

      // 2. Files to Approve (Owned by me, and either SIGNED or specifically FORWARDED for decision)
      // For now, any file owned by user that isn't CREATED or CLOSED is actionable.
      this.prisma.file.findMany({
        where: {
          currentOwnerId: userId,
          status: { in: [FileStatus.SIGNED, FileStatus.UNDER_REVIEW, FileStatus.FORWARDED] },
        },
        include: { 
          creator: { select: { name: true } },
          _count: { select: { drafts: { where: { isFinal: true } } } },
          documents: { take: 1, orderBy: { uploadDate: 'desc' }, include: { signatures: true } }
        },
        orderBy: { updatedAt: 'desc' },
        take: 5,
      }),

      // 3. Bookmarked Items
      this.prisma.bookmark.findMany({
        where: { userId },
        include: { 
          file: { 
            include: { currentOwner: { select: { name: true } } } 
          } 
        },
        orderBy: { createdAt: 'desc' },
      }),

      // 4. Recent Activity (Audit logs performed by this user)
      this.prisma.auditLog.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),

      // 5. Sent Files (I forwarded them, and I'm not the current owner)
      this.prisma.file.findMany({
        where: {
          lastForwardedById: userId,
          currentOwnerId: { not: userId },
          status: { not: FileStatus.CLOSED }
        },
        include: { currentOwner: { select: { name: true } } },
        orderBy: { updatedAt: 'desc' },
        take: 5,
      }),
    ]);

    return {
      pendingFiles,
      filesToApprove,
      bookmarks: bookmarks.map(b => b.file),
      recentLogs,
      sentFiles,
    };
  }

  async universalSearch(query: string) {
    const [files, folders, documents] = await Promise.all([
      this.prisma.file.findMany({
        where: {
          OR: [
            { fileNumber: { contains: query, mode: 'insensitive' } },
            { subject: { contains: query, mode: 'insensitive' } },
            { department: { contains: query, mode: 'insensitive' } },
          ],
        },
        include: { currentOwner: { select: { name: true } } },
        take: 5,
      }),
      this.prisma.registryFolder.findMany({
        where: {
          OR: [
            { folderNumber: { contains: query, mode: 'insensitive' } },
            { caseId: { contains: query, mode: 'insensitive' } },
            { currentLocation: { contains: query, mode: 'insensitive' } },
          ],
        },
        include: { file: { select: { fileNumber: true } } },
        take: 5,
      }),
      this.prisma.document.findMany({
        where: {
          OR: [
            { filename: { contains: query, mode: 'insensitive' } },
            { description: { contains: query, mode: 'insensitive' } },
          ],
        },
        take: 5,
      }),
    ]);

    return {
      files: files.map(f => ({ ...f, type: 'FILE' })),
      folders: folders.map(f => ({ ...f, type: 'REGISTRY' })),
      documents: documents.map(d => ({ ...d, type: 'DOCUMENT' })),
    };
  }
}

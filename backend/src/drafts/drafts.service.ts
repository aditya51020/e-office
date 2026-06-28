import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationService } from '../notification/notification.service';
import { NotificationType } from '@prisma/client';

@Injectable()
export class DraftsService {
  constructor(
    private prisma: PrismaService,
    private notificationService: NotificationService,
  ) {}

  async createDraft(userId: string, data: { fileId: string; title: string; content: string }) {
    const file = await this.prisma.file.findUnique({
      where: { id: data.fileId },
    });

    if (!file) throw new NotFoundException('Institutional record not found');

    // Create the draft and the first version simultaneously
    const draft = await this.prisma.draft.create({
      data: {
        fileId: data.fileId,
        createdBy: userId,
        title: data.title,
        content: data.content,
        versions: {
          create: {
            content: data.content,
            versionNumber: 1,
          },
        },
      },
      include: { creator: true },
    });

    return draft;
  }

  async getDraftsByFile(fileId: string) {
    return this.prisma.draft.findMany({
      where: { fileId },
      include: { 
        creator: { select: { id: true, name: true, email: true } },
        _count: { select: { versions: true } }
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async getDraftById(id: string) {
    const draft = await this.prisma.draft.findUnique({
      where: { id },
      include: { 
        creator: { select: { id: true, name: true, email: true } },
        versions: { orderBy: { versionNumber: 'desc' } }
      },
    });

    if (!draft) throw new NotFoundException('Draft not found');
    return draft;
  }

  async updateDraft(userId: string, id: string, content: string) {
    const draft = await this.prisma.draft.findUnique({
      where: { id },
    });

    if (!draft) throw new NotFoundException('Draft not found');
    if (draft.isFinal) throw new ForbiddenException('Cannot edit a finalized draft');

    const nextVersion = draft.version + 1;

    return this.prisma.draft.update({
      where: { id },
      data: {
        content: content,
        version: nextVersion,
        versions: {
          create: {
            content: content,
            versionNumber: nextVersion,
          },
        },
      },
    });
  }

  async finalizeDraft(userId: string, id: string) {
    const draft = await this.prisma.draft.findUnique({
      where: { id },
      include: { file: true },
    });

    if (!draft) throw new NotFoundException('Draft not found');
    if (draft.isFinal) throw new ForbiddenException('Draft is already finalized');

    // Update Draft Status
    const finalizedDraft = await this.prisma.draft.update({
      where: { id },
      data: { isFinal: true },
    });

    // Create a corresponding Document entry in the repository
    await this.prisma.document.create({
      data: {
        fileId: draft.fileId,
        filename: `${draft.title} (Finalized Draft).html`,
        filepath: `drafts/${draft.id}`, // Placeholder
        documentType: 'DRAFT',
        description: `Finalized digital draft by ${userId}`,
        mimetype: 'text/html',
        size: Buffer.from(draft.content).length,
      },
    });

    // Notify relevant parties (e.g., current owner of the file)
    if (draft.file.currentOwnerId) {
      await this.notificationService.createNotification({
        userId: draft.file.currentOwnerId,
        title: 'Draft Finalized',
        message: `A draft titled "${draft.title}" has been finalized in File ${draft.file.fileNumber}.`,
        type: NotificationType.INFO,
        link: `/files/${draft.fileId}`,
      });
    }

    return finalizedDraft;
  }
}

import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FileStatus, NotificationType } from '@prisma/client';
import { AuditLogService } from '../audit/audit.service';
import { NotificationService } from '../notification/notification.service';
import { MailService } from '../utils/mail.service';

@Injectable()
export class RegistryService {
  constructor(
    private prisma: PrismaService,
    private auditLogService: AuditLogService,
    private notificationService: NotificationService,
    private mailService: MailService,
  ) {}

  async create(data: { 
    fileId: string; 
    currentLocation: string;
    currentOwnerId?: string;
    caseId?: string;
    court?: string;
    establishment?: string;
  }) {
    const folderNumber = `FLD-${Date.now()}`;
    const folder = await this.prisma.registryFolder.create({
      data: {
        folderNumber,
        fileId: data.fileId,
        currentLocation: data.currentLocation,
        currentOwnerId: data.currentOwnerId,
        status: FileStatus.CREATED,
        caseId: data.caseId,
        court: data.court,
        establishment: data.establishment,
      },
    });

    await this.auditLogService.createLog({
      action: 'CREATE_FOLDER',
      entityType: 'FOLDER',
      entityId: folder.id,
      details: { folderNumber: folder.folderNumber, fileId: data.fileId },
    });

    return folder;
  }

  async findAll(fileId?: string) {
    return this.prisma.registryFolder.findMany({
      where: fileId ? { fileId } : {},
      include: {
        file: { select: { fileNumber: true, subject: true } },
        currentOwner: { select: { name: true, email: true } },
        _count: { select: { movements: true, documents: true } },
      },
    });
  }

  async move(id: string, data: { fromSection: string; toSection: string; receivedById: string; remarks?: string }) {
    const folder = await this.prisma.registryFolder.findUnique({ where: { id } });
    if (!folder) throw new NotFoundException('Registry folder not found');

    return this.prisma.$transaction(async (tx) => {
      const movement = await tx.folderMovement.create({
        data: {
          folderId: id,
          fromSection: data.fromSection,
          toSection: data.toSection,
          receivedById: data.receivedById,
          remarks: data.remarks,
        },
      });

      await tx.registryFolder.update({
        where: { id },
        data: { 
          currentLocation: data.toSection,
          currentOwnerId: data.receivedById,
          status: FileStatus.FORWARDED
        },
      });

      await this.auditLogService.createLog({
        userId: data.receivedById,
        action: 'MOVE_FOLDER',
        entityType: 'FOLDER',
        entityId: id,
        details: { folderNumber: folder.folderNumber, from: data.fromSection, to: data.toSection },
      });

      // 4. Send notification to the recipient user
      const recipient = await tx.user.findUnique({ where: { id: data.receivedById } });
      if (recipient) {
        await this.notificationService.createNotification({
          userId: data.receivedById,
          title: 'Physical Registry Folder Received',
          message: `Registry Folder ${folder.folderNumber} has been moved to your section: ${data.toSection}.`,
          type: NotificationType.MOVEMENT,
          link: `/registry`,
        });

        await this.mailService.sendEmail(
          recipient.email,
          'Physical Folder Movement',
          `A registry folder has been moved to your section:\nFolder Number: ${folder.folderNumber}\nLocation: ${data.toSection}\n\nPlease verify receipt in E-Office.`
        );
      }

      return movement;
    });
  }

  async getHistory(id: string) {
    return this.prisma.folderMovement.findMany({
      where: { folderId: id },
      include: {
        receivedBy: { select: { id: true, name: true } },
      },
      orderBy: { movementDate: 'desc' },
    });
  }
}

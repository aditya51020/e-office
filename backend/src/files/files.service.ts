import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FileStatus, FileType, DocumentType, NotificationType } from '@prisma/client';
import { AuditLogService } from '../audit/audit.service';
import { NotificationService } from '../notification/notification.service';
import { MailService } from '../utils/mail.service';
import { getPdfPageCount } from '../utils/pdf-helper';
import * as crypto from 'crypto';

const ALLOWED_DOC_TYPES: DocumentType[] = Object.values(DocumentType) as DocumentType[];

@Injectable()
export class FilesService {
  constructor(
    private prisma: PrismaService,
    private auditLogService: AuditLogService,
    private notificationService: NotificationService,
    private mailService: MailService,
  ) {}

  async createWithDocuments(data: any, uploadedFiles: Express.Multer.File[], userId: string) {
    const fileType = this.resolveFileType(data.fileType);
    const fileYear = data.fileYear ? parseInt(data.fileYear, 10) : new Date().getFullYear();
    
    // Assign to senior if provided, else null (file might be unassigned initially)
    const currentOwnerId = data.currentOwnerId || null;

    return this.prisma.$transaction(async (tx) => {
      const newFile = await tx.file.create({
        data: {
          fileNumber: data.fileNumber.trim(),
          fileYear,
          fileType,
          nature: data.nature || 'RUNNING',
          department: data.department.trim(),
          category: data.category?.trim() || null,
          subject: data.subject.trim(),
          description: data.description?.trim() || null,
          status: FileStatus.CREATED,
          createdBy: userId,
          currentOwnerId: currentOwnerId,
        },
      });

      if (uploadedFiles && uploadedFiles.length > 0) {
        for (const file of uploadedFiles) {
          await tx.document.create({
            data: {
              fileId: newFile.id,
              documentType: DocumentType.CORRESPONDENCE,
              filename: file.originalname,
              filepath: file.path,
              mimetype: file.mimetype,
              size: file.size,
              totalPages: await getPdfPageCount(file.path),
              versionNumber: 1,
            },
          });
        }
      }

      if (currentOwnerId) {
        await this.notificationService.createNotification({
          userId: currentOwnerId,
          title: currentOwnerId === userId ? 'File Created Successfully' : 'New File Assigned',
          message: currentOwnerId === userId 
            ? `Your new file ${newFile.fileNumber} has been registered.`
            : `A new file ${newFile.fileNumber} has been created and assigned to you.`,
          type: NotificationType.ASSIGNMENT,
          link: `/files/${newFile.id}`,
        });
      }

      await this.auditLogService.createLog({
        userId,
        action: 'CREATE_FILE',
        entityType: 'FILE',
        entityId: newFile.id,
        details: { fileNumber: newFile.fileNumber, department: newFile.department },
      });

      return newFile;
    });
  }

  async uploadDocuments(id: string, data: any, uploadedFiles: Express.Multer.File[], userId: string) {
    const file = await this.prisma.file.findUnique({ where: { id } });
    if (!file || file.isDeleted) throw new NotFoundException('File not found');

    if (file.status === FileStatus.FORWARDED || file.status === FileStatus.SIGNED || file.status === FileStatus.CLOSED) {
      throw new ForbiddenException('Cannot upload documents to a file in this stage.');
    }

    return this.prisma.$transaction(async (tx) => {
      for (const f of uploadedFiles) {
        await tx.document.create({
          data: {
            fileId: id,
            documentType: DocumentType.ANNEXURE,
            filename: f.originalname,
            filepath: f.path,
            mimetype: f.mimetype,
            size: f.size,
            totalPages: await getPdfPageCount(f.path),
            versionNumber: 1,
          },
        });
      }

      await this.auditLogService.createLog({
        userId,
        action: 'UPLOAD_DOCUMENT',
        entityType: 'FILE',
        entityId: id,
        details: { fileNumber: file.fileNumber, uploadedCount: uploadedFiles.length },
      });

      if (file.currentOwnerId) {
        await this.notificationService.createNotification({
          userId: file.currentOwnerId,
          title: file.currentOwnerId === userId ? 'Document Uploaded' : 'Documents Updated',
          message: file.currentOwnerId === userId
            ? `You successfully attached new documents to File ${file.fileNumber}.`
            : `New documents have been attached to File ${file.fileNumber}.`,
          type: NotificationType.INFO,
          link: `/files/${id}`,
        });
      }

      return await tx.file.findUnique({ where: { id }, include: { documents: true } });
    });
  }

  async updateFile(id: string, data: any, userId: string) {
    const file = await this.prisma.file.findUnique({ where: { id } });
    if (!file || file.isDeleted) throw new NotFoundException('File not found');

    if (file.status === FileStatus.FORWARDED || file.status === FileStatus.SIGNED) {
      throw new ForbiddenException('Cannot edit a file that has been forwarded or signed.');
    }

    const shouldAutoForward = file.status === FileStatus.HELD && file.createdBy === userId;
    
    const updated = await this.prisma.file.update({
      where: { id },
      data: {
        subject: data.subject || file.subject,
        description: data.description || file.description,
        status: shouldAutoForward ? FileStatus.FORWARDED : FileStatus.UNDER_REVIEW,
        currentOwnerId: shouldAutoForward ? file.lastForwardedById : file.currentOwnerId,
      },
    });

    if (shouldAutoForward) {
      await this.auditLogService.createLog({
        userId,
        action: 'AUTO_FORWARD_REWORK',
        entityType: 'FILE',
        entityId: id,
        details: { fileNumber: file.fileNumber, targetOwnerId: file.lastForwardedById },
      });
      
      if (file.lastForwardedById) {
        await this.notificationService.createNotification({
          userId: file.lastForwardedById,
          title: 'File Updated & Returned',
          message: `File ${updated.fileNumber} has been updated by the creator and returned to you.`,
          type: NotificationType.ASSIGNMENT,
          link: `/files/${id}`,
        });
      }
    }

    await this.auditLogService.createLog({
      userId,
      action: 'EDIT_FILE',
      entityType: 'FILE',
      entityId: id,
      details: { fileNumber: updated.fileNumber, oldSubject: file.subject, newSubject: updated.subject },
    });

    if (updated.currentOwnerId) {
      await this.notificationService.createNotification({
        userId: updated.currentOwnerId,
        title: updated.currentOwnerId === userId ? 'Metadata Updated' : 'File Updated',
        message: `File ${updated.fileNumber} metadata has been modified.`,
        type: NotificationType.INFO,
        link: `/files/${id}`,
      });
    }

    return updated;
  }

  async forwardFile(id: string, targetOwnerId: string, userId: string) {
    const file = await this.prisma.file.findUnique({ where: { id } });
    if (!file || file.isDeleted) throw new NotFoundException('File not found');

    if (file.status === FileStatus.CLOSED) {
      throw new ForbiddenException('Cannot forward a closed final file.');
    }

    const updated = await this.prisma.file.update({
      where: { id },
      data: {
        status: FileStatus.FORWARDED,
        currentOwnerId: targetOwnerId,
        lastForwardedById: userId, // Track the last person who forwarded it
      },
      include: {
        creator: { select: { name: true } },
      },
    });

    await this.auditLogService.createLog({
      userId,
      action: 'FORWARD_FILE',
      entityType: 'FILE',
      entityId: id,
      details: { fileNumber: updated.fileNumber, targetOwnerId },
    });

    // Notify target owner
    await this.notificationService.createNotification({
      userId: targetOwnerId,
      title: 'File Forwarded',
      message: `File No. ${updated.fileNumber} has been forwarded to you for action.`,
      type: NotificationType.ASSIGNMENT,
      link: `/files/${id}`,
    });

    return updated;
  }

  // Removed pseudo signFile in favor of true Signature Service block

  async addRemark(id: string, content: string, userId: string) {
    const file = await this.prisma.file.findUnique({ where: { id } });
    if (!file || file.isDeleted) throw new NotFoundException('File not found');

    const remark = await this.prisma.remark.create({
      data: {
        fileId: id,
        userId,
        content,
      },
    });

    await this.auditLogService.createLog({
      userId,
      action: 'ADD_REMARK',
      entityType: 'FILE',
      entityId: id,
      details: { fileNumber: file.fileNumber, remarkId: remark.id },
    });

    if (file.currentOwnerId && file.currentOwnerId !== userId) {
      await this.notificationService.createNotification({
        userId: file.currentOwnerId,
        title: 'New Remark Added',
        message: `${userId === file.createdBy ? 'The creator' : 'An official'} added a remark to File ${file.fileNumber}.`,
        type: NotificationType.INFO,
        link: `/files/${id}`,
      });
    }

    return remark;
  }

  async softDeleteFile(id: string, userId: string) {
    const file = await this.prisma.file.findUnique({ where: { id } });
    if (!file || file.isDeleted) throw new NotFoundException('File not found');

    await this.prisma.file.update({
      where: { id },
      data: { isDeleted: true },
    });

    await this.auditLogService.createLog({
      userId,
      action: 'SOFT_DELETE_FILE',
      entityType: 'FILE',
      entityId: id,
      details: { fileNumber: file.fileNumber },
    });

    return { message: 'File deleted successfully' };
  }

  async approveFile(id: string, userId: string) {
    const file = await this.prisma.file.findUnique({ where: { id } });
    if (!file || file.isDeleted) throw new NotFoundException('File not found');

    if (file.status !== FileStatus.SIGNED && file.status !== FileStatus.FORWARDED) {
      throw new BadRequestException(`Workflow Error: File is currently in ${file.status} status. It must be SIGNED or FORWARDED to an authority before approval.`);
    }

    const updated = await this.prisma.file.update({
      where: { id },
      data: { status: FileStatus.CLOSED },
    });

    await this.auditLogService.createLog({
      userId,
      action: 'APPROVE_FILE',
      entityType: 'FILE',
      entityId: id,
      details: { fileNumber: file.fileNumber, previousStatus: file.status },
    });

    // Notify creator and previous owner (if any)
    if (file.createdBy) {
      await this.notificationService.createNotification({
        userId: file.createdBy,
        title: 'File Approved',
        message: `Your file ${file.fileNumber} has been approved and moved to CLOSED status.`,
        type: NotificationType.SUCCESS,
        link: `/files/${id}`,
      });
    }

    return updated;
  }

  async rejectFile(id: string, userId: string) {
    const file = await this.prisma.file.findUnique({ where: { id } });
    if (!file || file.isDeleted) throw new NotFoundException('File not found');

    const updated = await this.prisma.file.update({
      where: { id },
      data: { status: FileStatus.REJECTED },
    });

    await this.auditLogService.createLog({
      userId,
      action: 'REJECT_FILE',
      entityType: 'FILE',
      entityId: id,
      details: { fileNumber: file.fileNumber, previousStatus: file.status },
    });

    if (file.createdBy) {
      await this.notificationService.createNotification({
        userId: file.createdBy,
        title: 'File Rejected',
        message: `File ${file.fileNumber} has been rejected by Authority.`,
        type: NotificationType.ERROR,
        link: `/files/${id}`,
      });
    }

    return updated;
  }

  async holdFile(id: string, userId: string) {
    const file = await this.prisma.file.findUnique({ where: { id } });
    if (!file || file.isDeleted) throw new NotFoundException('File not found');

    // Transfer back to creator if it's held for rework
    const updated = await this.prisma.file.update({
      where: { id },
      data: { 
        status: FileStatus.HELD,
        currentOwnerId: file.createdBy, // Transfer back to employee/creator
        lastForwardedById: userId,      // Track who held it
      },
    });

    await this.auditLogService.createLog({
      userId,
      action: 'HOLD_FILE',
      entityType: 'FILE',
      entityId: id,
      details: { fileNumber: file.fileNumber, previousStatus: file.status },
    });

    if (file.createdBy) {
      await this.notificationService.createNotification({
        userId: file.createdBy,
        title: 'File On Hold',
        message: `File ${file.fileNumber} has been placed on HOLD.`,
        type: NotificationType.WARNING,
        link: `/files/${id}`,
      });
    }

    return updated;
  }

  async findAll(query: any, user: any) {
    const { page = 1, limit = 10, search } = query;
    const skip = (Number(page) - 1) * Number(limit);

    let roleName = user.role?.name || '';
    const visibilityConditions: any = [];

    if (roleName === 'EMPLOYEE') {
      visibilityConditions.push({ createdBy: user.id });
      visibilityConditions.push({ currentOwnerId: user.id });
    } else if (roleName === 'SENIOR') {
      visibilityConditions.push({ currentOwnerId: user.id });
      visibilityConditions.push({ status: { in: [FileStatus.CREATED, FileStatus.UNDER_REVIEW, FileStatus.FORWARDED, FileStatus.SIGNED] } });
    } else if (roleName === 'AUTHORITY') {
      visibilityConditions.push({ status: { in: [FileStatus.FORWARDED, FileStatus.SIGNED, FileStatus.CLOSED, FileStatus.REJECTED, FileStatus.HELD] } });
    } else if (roleName === 'ADMINISTRATOR') {
      // Admin specifically monitors signed and completed files
      visibilityConditions.push({ status: { in: [FileStatus.SIGNED, FileStatus.CLOSED] } });
    } else {
      // System admin/superuser sees all
      visibilityConditions.push({});
    }
    
    const where: any = {
      isDeleted: false,
    };

    if (visibilityConditions.length > 0 && roleName !== 'ADMIN') {
      where.OR = visibilityConditions;
    }

    if (search) {
      where.AND = [
        {
          OR: [
            { fileNumber: { contains: search, mode: 'insensitive' } },
            { subject: { contains: search, mode: 'insensitive' } },
            { department: { contains: search, mode: 'insensitive' } },
          ]
        }
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.file.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { updatedAt: 'desc' },
        include: {
          currentOwner: { select: { id: true, name: true, email: true } },
          _count: { select: { documents: true, folders: true } },
          bookmarks: {
            where: { userId: user.id },
            select: { id: true }
          }
        },
      }),
      this.prisma.file.count({ where }),
    ]);

    return {
      data: items.map(f => ({
        ...f,
        isBookmarked: f.bookmarks && f.bookmarks.length > 0
      })),
      meta: {
        total,
        page: Number(page),
        last_page: Math.ceil(total / Number(limit)),
      },
    };
  }

  async findOne(id: string, user: any) {
    const fileRecord = await this.prisma.file.findUnique({
      where: { id },
      include: {
        creator: { select: { id: true, name: true } },
        currentOwner: { select: { id: true, name: true } },
        signer: { select: { id: true, name: true } },
        remarks: {
          include: { user: { select: { name: true } } },
          orderBy: { createdAt: 'desc' },
        },
        documents: { orderBy: { uploadDate: 'desc' } },
        _count: { select: { documents: true, remarks: true } },
        bookmarks: {
          where: { userId: user.id },
          select: { id: true }
        }
      },
    });

    if (!fileRecord || fileRecord.isDeleted) {
      throw new NotFoundException(`File not found.`);
    }

    // Visibility Check
    let roleName = user.role?.name || '';
    if (roleName === 'EMPLOYEE' && fileRecord.createdBy !== user.id && fileRecord.currentOwnerId !== user.id) {
       throw new ForbiddenException('You do not have visibility to this file.');
    }
    if (roleName === 'AUTHORITY' && (fileRecord.status === FileStatus.CREATED || fileRecord.status === FileStatus.UNDER_REVIEW)) {
       throw new ForbiddenException('File has not been forwarded to your level yet.');
    }

    return {
      ...fileRecord,
      isBookmarked: fileRecord.bookmarks && fileRecord.bookmarks.length > 0
    };
  }

  private resolveFileType(raw?: string): FileType {
    if (raw && Object.values(FileType).includes(raw as FileType)) {
      return raw as FileType;
    }
    return FileType.GENERAL;
  }
}

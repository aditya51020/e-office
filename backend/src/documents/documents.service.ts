import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DocumentType } from '@prisma/client';
import { AuditLogService } from '../audit/audit.service';
import { getPdfPageCount } from '../utils/pdf-helper';

@Injectable()
export class DocumentsService {
  constructor(
    private prisma: PrismaService,
    private auditLogService: AuditLogService,
  ) {}

  async create(data: { 
    fileId: string; 
    folderId?: string; 
    documentType: DocumentType; 
    filename: string; 
    filepath: string;
    description?: string;
  }) {
    // 1. Check if File exists
    const fileRecord = await this.prisma.file.findUnique({ where: { id: data.fileId } });
    if (!fileRecord) throw new NotFoundException('File not found');

    // 2. Check if RegistryFolder exists (if provided)
    if (data.folderId) {
      const folder = await this.prisma.registryFolder.findUnique({ where: { id: data.folderId } });
      if (!folder) throw new NotFoundException('Registry folder not found');
    }

    // 3. Get latest version number for this file and type
    const latestDoc = await this.prisma.document.findFirst({
      where: { fileId: data.fileId, documentType: data.documentType },
      orderBy: { versionNumber: 'desc' },
    });

    const versionNumber = latestDoc ? latestDoc.versionNumber + 1 : 1;

    const newDoc = await this.prisma.document.create({
      data: {
        ...data,
        totalPages: await getPdfPageCount(data.filepath),
        versionNumber,
      },
    });

    await this.auditLogService.createLog({
      action: 'UPLOAD_DOCUMENT',
      entityType: 'DOCUMENT',
      entityId: newDoc.id,
      details: { fileId: data.fileId, fileNumber: fileRecord.fileNumber, filename: data.filename, version: versionNumber },
    });

    return newDoc;
  }

  async findAll(fileId?: string) {
    return this.prisma.document.findMany({
      where: fileId ? { fileId } : {},
      orderBy: { uploadDate: 'desc' },
    });
  }

  async findOne(id: string) {
    const doc = await this.prisma.document.findUnique({
      where: { id },
      include: {
        file: { select: { id: true, fileNumber: true } },
        folder: { select: { id: true, folderNumber: true } },
      },
    });
    if (!doc) throw new NotFoundException('Document not found');
    return doc;
  }
}

import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FileStatus, SignatureType } from '@prisma/client';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { AuditLogService } from '../audit/audit.service';

@Injectable()
export class SignatureService {
  constructor(
    private prisma: PrismaService,
    private auditLogService: AuditLogService,
  ) {}

  async initiateSign(documentId: string, userId: string) {
    const document = await this.prisma.document.findUnique({
      where: { id: documentId },
      include: { file: true },
    });

    if (!document) {
      throw new NotFoundException(`Document with ID ${documentId} not found in repository.`);
    }

    if (document.file.status === FileStatus.CLOSED) {
      throw new BadRequestException('Action blocked: File is already in CLOSED status.');
    }

    if (document.file.isDeleted) {
      throw new BadRequestException('Action blocked: File has been marked for deletion.');
    }

    // Calculate SHA-256 hash of the actual physical file
    // Multer stores paths like 'uploads/...', we need to ensure it resolves against project root
    const absolutePath = path.isAbsolute(document.filepath) 
      ? document.filepath 
      : path.join(process.cwd(), document.filepath);

    if (!fs.existsSync(absolutePath)) {
      console.error(`[SignatureService] Missing file: ${absolutePath}`);
      throw new NotFoundException(`Underlying physical file missing on server for document: ${document.filename}`);
    }

    const fileBuffer = fs.readFileSync(absolutePath);
    const hashSum = crypto.createHash('sha256');
    hashSum.update(fileBuffer);
    const documentHash = hashSum.digest('hex');

    await this.auditLogService.createLog({
      userId,
      action: 'SIGN_INITIATED',
      entityType: 'DOCUMENT',
      entityId: documentId,
      details: { fileNumber: document.file.fileNumber, documentHash },
    });

    return { documentHash, documentId };
  }

  async completeSign(
    documentId: string,
    signedHash: string,
    certificateInfo: any,
    signatureType: SignatureType,
    userId: string,
  ) {
    const document = await this.prisma.document.findUnique({
      where: { id: documentId },
      include: { file: true },
    });

    if (!document) {
      throw new NotFoundException('Document not found');
    }

    // Recalculate original hash to store
    const absolutePath = path.isAbsolute(document.filepath) 
      ? document.filepath 
      : path.join(process.cwd(), document.filepath);
    
    if (!fs.existsSync(absolutePath)) {
      throw new NotFoundException(`Underlying physical file missing on server for document: ${document.filename}`);
    }

    const fileBuffer = fs.readFileSync(absolutePath);
    const documentHash = crypto.createHash('sha256').update(fileBuffer).digest('hex');

    // Create Signature DB Record
    const signature = await this.prisma.signature.create({
      data: {
        documentId,
        signedById: userId,
        signatureType,
        signatureHash: signedHash,
        originalHash: documentHash,
        certificateInfo: certificateInfo || {},
        verificationStatus: 'VALID', // We assume validity upon initial successful cryptography from local token wrapper
      },
    });

    // Update File status to SIGNED
    await this.prisma.file.update({
      where: { id: document.fileId },
      data: {
        status: FileStatus.SIGNED,
        // Legacy fields mapping for backwards compatibility
        signedBy: userId,
        signedAt: new Date(),
        signatureHash: signedHash,
      },
    });

    await this.auditLogService.createLog({
      userId,
      action: 'SIGN_COMPLETED',
      entityType: 'DOCUMENT',
      entityId: documentId,
      details: { fileNumber: document.file.fileNumber, signatureId: signature.id, signatureType },
    });

    return signature;
  }

  async verifySignature(documentId: string, userId: string, signatureId?: string) {
    const document = await this.prisma.document.findUnique({
      where: { id: documentId },
      include: { 
        file: true,
        signatures: { 
          where: signatureId ? { id: signatureId } : {},
          orderBy: { signedAt: 'desc' },
          take: signatureId ? 1 : undefined 
        } 
      },
    });

    if (!document) {
      throw new NotFoundException('Document not found');
    }

    if (document.signatures.length === 0) {
      return {
        currentActualHash: 'UNKNOWN',
        signatures: [],
      };
    }

    // Recalculate physical file hash to ensure it hasn't been tampered with
    const absolutePath = path.resolve(document.filepath);
    let currentHash = 'MISSING_FILE';
    if (fs.existsSync(absolutePath)) {
      const fileBuffer = fs.readFileSync(absolutePath);
      currentHash = crypto.createHash('sha256').update(fileBuffer).digest('hex');
    }

    const results = await Promise.all(document.signatures.map(async (sig) => {
      const isIntact = currentHash === sig.originalHash;
      const newStatus = isIntact ? 'VALID' : 'INVALID';

      if (sig.verificationStatus !== newStatus) {
        await this.prisma.signature.update({
          where: { id: sig.id },
          data: { verificationStatus: newStatus },
        });
      }

      return {
        id: sig.id,
        isValid: isIntact,
        signedBy: sig.signedById,
        signedAt: sig.signedAt,
        certificateInfo: sig.certificateInfo,
        recordedOriginalHash: sig.originalHash,
      };
    }));

    await this.auditLogService.createLog({
      userId,
      action: 'SIGN_VERIFIED',
      entityType: 'DOCUMENT',
      entityId: documentId,
      details: { fileNumber: document.file.fileNumber, count: results.length, currentActualHash: currentHash },
    });

    return {
      currentActualHash: currentHash,
      signatures: results,
    };
  }

  async getSignatures(documentId: string) {
    return this.prisma.signature.findMany({
      where: { documentId },
      include: { signedBy: { select: { name: true, email: true } } },
      orderBy: { signedAt: 'asc' },
    });
  }
}

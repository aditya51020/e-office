import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BookmarksService {
  constructor(private prisma: PrismaService) {}

  async createBookmark(documentId: string, data: { type: string; startPage: number; endPage: number }) {
    if (data.startPage < 1) {
      throw new BadRequestException('Start page must be at least 1');
    }
    
    if (data.startPage > data.endPage) {
      throw new BadRequestException('Start page cannot be greater than end page');
    }

    // Verify document exists
    const document = await this.prisma.document.findUnique({
      where: { id: documentId },
    });

    if (!document) {
      throw new NotFoundException('Document not found');
    }

    // New validation against total pages if available
    if (document.totalPages && data.endPage > document.totalPages) {
      throw new BadRequestException(`End page (${data.endPage}) cannot exceed document total pages (${document.totalPages})`);
    }

    return this.prisma.documentBookmark.create({
      data: {
        documentId,
        type: data.type,
        startPage: data.startPage,
        endPage: data.endPage,
      },
    });
  }

  async getBookmarksByDocument(documentId: string) {
    return this.prisma.documentBookmark.findMany({
      where: { documentId },
      orderBy: { startPage: 'asc' },
    });
  }

  async deleteBookmark(id: string) {
    return this.prisma.documentBookmark.delete({
      where: { id },
    });
  }
}

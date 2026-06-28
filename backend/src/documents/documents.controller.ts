import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Param, 
  Query, 
  UseInterceptors, 
  UploadedFile, 
  UseGuards,
  StreamableFile,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { createReadStream } from 'fs';
import { join, isAbsolute, extname } from 'path';
import { FileInterceptor } from '@nestjs/platform-express';
import { DocumentsService } from './documents.service';
import { diskStorage } from 'multer';
import { DocumentType } from '@prisma/client';
import { AuthGuard } from '../auth/auth.guard';

import { ViewDocumentDto } from './dto/view-document.dto';

@Controller('documents')
@UseGuards(AuthGuard)
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: './uploads',
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, `${file.fieldname}-${uniqueSuffix}${extname(file.originalname)}`);
      },
    }),
  }))
  upload(
    @UploadedFile() file: Express.Multer.File,
    @Body('fileId') fileId: string,
    @Body('folderId') folderId: string,
    @Body('documentType') documentType: DocumentType,
    @Body('description') description?: string,
  ) {
    return this.documentsService.create({
      fileId,
      folderId: folderId || undefined,
      documentType,
      filename: file.originalname,
      filepath: file.path,
      description,
    });
  }

  @Get()
  findAll(@Query('fileId') fileId?: string) {
    return this.documentsService.findAll(fileId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.documentsService.findOne(id);
  }

  @Get(':id/view')
  async view(
    @Param('id') id: string, 
    @Query('token') token: string,
    @Res({ passthrough: true }) res: Response
  ) {
    const doc = await this.documentsService.findOne(id);
    
    // Safety check for path: handle both absolute and relative stored paths
    const fullPath = isAbsolute(doc.filepath) 
      ? doc.filepath 
      : join(process.cwd(), doc.filepath);

    // Mimetype fallback logic: if octet-stream, try to guess from extension
    let contentType = doc.mimetype || 'application/pdf';
    if (contentType === 'application/octet-stream' && doc.filename.toLowerCase().endsWith('.pdf')) {
      contentType = 'application/pdf';
    }

    const file = createReadStream(fullPath);
    
    res.set({
      'Content-Type': contentType,
      'Content-Disposition': `inline; filename="${doc.filename}"`,
    });
    
    return new StreamableFile(file);
  }
}

import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  Req,
  UseInterceptors,
  UploadedFiles,
  BadRequestException,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { FilesService } from './files.service';
import { AuthGuard } from '../auth/auth.guard';

@Controller('files')
@UseGuards(AuthGuard)
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Post()
  @UseInterceptors(FilesInterceptor('documents', 10))
  async create(
    @Body() body: any,
    @UploadedFiles() documents: Express.Multer.File[],
    @Req() req: any,
  ) {
    const user = req.user;
    if (!this.hasPermission(user, 'CREATE_FILE')) {
      throw new ForbiddenException('You do not have permission to create files.');
    }

    if (!body.fileNumber || body.fileNumber.trim() === '') {
      throw new BadRequestException('Missing required field: fileNumber');
    }

    return this.filesService.createWithDocuments(body, documents || [], user.id);
  }

  @Post(':id/upload')
  @UseInterceptors(FilesInterceptor('documents', 10))
  async uploadDocuments(
    @Param('id') id: string,
    @Body() body: any,
    @UploadedFiles() documents: Express.Multer.File[],
    @Req() req: any,
  ) {
    const user = req.user;
    if (!this.hasPermission(user, 'UPLOAD_DOCUMENT')) {
      throw new ForbiddenException('You do not have permission to upload documents.');
    }
    return this.filesService.uploadDocuments(id, body, documents || [], user.id);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any, @Req() req: any) {
    const user = req.user;
    if (!this.hasPermission(user, 'EDIT_FILE')) {
      throw new ForbiddenException('You do not have permission to edit files.');
    }
    return this.filesService.updateFile(id, body, user.id);
  }

  @Post(':id/forward')
  async forward(@Param('id') id: string, @Body() body: any, @Req() req: any) {
    const user = req.user;
    if (!this.hasPermission(user, 'FORWARD_FILE')) {
      throw new ForbiddenException('You do not have permission to forward files.');
    }
    if (!body.targetOwnerId) throw new BadRequestException('targetOwnerId required');
    return this.filesService.forwardFile(id, body.targetOwnerId, user.id);
  }

  // Legacy pseudo sign route replaced by Digital Signature Service

  @Post(':id/remark')
  async addRemark(@Param('id') id: string, @Body() body: any, @Req() req: any) {
    const user = req.user;
    if (!this.hasPermission(user, 'ADD_REMARK')) {
      throw new ForbiddenException('You do not have permission to add remarks.');
    }
    if (!body.content || body.content.trim() === '') throw new BadRequestException('Remark content is required');
    return this.filesService.addRemark(id, body.content, user.id);
  }

  @Delete(':id')
  async deleteFile(@Param('id') id: string, @Req() req: any) {
    const user = req.user;
    if (!this.hasPermission(user, 'SOFT_DELETE_FILE')) {
      throw new ForbiddenException('You do not have permission to delete files.');
    }
    return this.filesService.softDeleteFile(id, user.id);
  }

  @Post(':id/approve')
  async approve(@Param('id') id: string, @Req() req: any) {
    const user = req.user;
    if (!this.hasPermission(user, 'APPROVE_FILE')) {
      throw new ForbiddenException('You do not have permission to approve files.');
    }
    return this.filesService.approveFile(id, user.id);
  }

  @Post(':id/reject')
  async reject(@Param('id') id: string, @Req() req: any) {
    const user = req.user;
    if (!this.hasPermission(user, 'REJECT_FILE')) {
      throw new ForbiddenException('You do not have permission to reject files.');
    }
    return this.filesService.rejectFile(id, user.id);
  }

  @Post(':id/hold')
  async hold(@Param('id') id: string, @Req() req: any) {
    const user = req.user;
    if (!this.hasPermission(user, 'HOLD_FILE')) {
      throw new ForbiddenException('You do not have permission to hold files.');
    }
    return this.filesService.holdFile(id, user.id);
  }

  @Get()
  async findAll(@Query() query: any, @Req() req: any) {
    const user = req.user;
    if (!this.hasPermission(user, 'VIEW_FILE')) {
      throw new ForbiddenException('You do not have permission to view files.');
    }
    return this.filesService.findAll(query, user);
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Req() req: any) {
    const user = req.user;
    if (!this.hasPermission(user, 'VIEW_FILE')) {
      throw new ForbiddenException('You do not have permission to view files.');
    }
    return this.filesService.findOne(id, user);
  }

  private hasPermission(user: any, permissionName: string): boolean {
    if (!user || !user.role || !user.role.permissions) return false;
    return user.role.permissions.some((p: any) => p.permission.name === permissionName);
  }
}

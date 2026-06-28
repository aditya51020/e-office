import { Controller, Get, Post, Body, Patch, Param, UseGuards, Req } from '@nestjs/common';
import { DraftsService } from './drafts.service';
import { AuthGuard } from '../auth/auth.guard';
import { PermissionsGuard } from '../auth/permissions.guard';
import { RequirePermissions } from '../auth/permissions.decorator';

@Controller('drafts')
@UseGuards(AuthGuard, PermissionsGuard)
export class DraftsController {
  constructor(private readonly draftsService: DraftsService) {}

  @Post()
  @RequirePermissions('CREATE_DRAFT')
  async createDraft(@Req() req: any, @Body() body: { fileId: string; title: string; content: string }) {
    const userId = req.user.id;
    return this.draftsService.createDraft(userId, body);
  }

  @Get('file/:fileId')
  @RequirePermissions('VIEW_FILE')
  async getDraftsByFile(@Param('fileId') fileId: string) {
    return this.draftsService.getDraftsByFile(fileId);
  }

  @Get(':id')
  @RequirePermissions('VIEW_FILE') // Simplified check
  async getDraftById(@Param('id') id: string) {
    return this.draftsService.getDraftById(id);
  }

  @Patch(':id')
  @RequirePermissions('FINALIZE_DRAFT') // Simplified check
  async updateDraft(@Req() req: any, @Param('id') id: string, @Body() body: { content: string }) {
    const userId = req.user.id;
    return this.draftsService.updateDraft(userId, id, body.content);
  }

  @Post(':id/finalize')
  @RequirePermissions('FINALIZE_DRAFT')
  async finalizeDraft(@Req() req: any, @Param('id') id: string) {
    const userId = req.user.id;
    return this.draftsService.finalizeDraft(userId, id);
  }
}

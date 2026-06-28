import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Req,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { BookmarksService } from './bookmarks.service';
import { AuthGuard } from '../auth/auth.guard';

@Controller('bookmarks')
@UseGuards(AuthGuard)
export class BookmarksController {
  constructor(private readonly bookmarksService: BookmarksService) {}

  @Post()
  async addBookmark(@Body() body: { fileId: string }, @Req() req: any) {
    if (!body.fileId) {
      throw new BadRequestException('fileId is required');
    }
    return this.bookmarksService.addBookmark(req.user.id, body.fileId);
  }

  @Delete(':fileId')
  async removeBookmark(@Param('fileId') fileId: string, @Req() req: any) {
    return this.bookmarksService.removeBookmark(req.user.id, fileId);
  }

  @Get()
  async getBookmarks(@Req() req: any) {
    return this.bookmarksService.getBookmarks(req.user.id);
  }
}

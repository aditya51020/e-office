import { Controller, Post, Get, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { BookmarksService } from './bookmarks.service';
import { AuthGuard } from '../auth/auth.guard';

@Controller('documents')
@UseGuards(AuthGuard)
export class BookmarksController {
  constructor(private readonly bookmarksService: BookmarksService) {}

  @Post(':id/bookmarks')
  async create(
    @Param('id') id: string,
    @Body() data: { type: string; startPage: number; endPage: number }
  ) {
    return this.bookmarksService.createBookmark(id, data);
  }

  @Get(':id/bookmarks')
  async findAll(@Param('id') id: string) {
    return this.bookmarksService.getBookmarksByDocument(id);
  }

  @Delete('bookmarks/:id')
  async remove(@Param('id') id: string) {
    return this.bookmarksService.deleteBookmark(id);
  }
}

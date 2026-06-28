import { Controller, Get, Post, Body, Param, Query, UseGuards } from '@nestjs/common';
import { RegistryService } from './registry.service';
import { AuthGuard } from '../auth/auth.guard';

@Controller('registry')
@UseGuards(AuthGuard)
export class RegistryController {
  constructor(private readonly registryService: RegistryService) {}

  @Post()
  create(@Body() data: any) {
    return this.registryService.create(data);
  }

  @Get()
  findAll(@Query('fileId') fileId: string) {
    return this.registryService.findAll(fileId);
  }

  @Post(':id/move')
  move(@Param('id') id: string, @Body() data: any) {
    return this.registryService.move(id, data);
  }

  @Get(':id/history')
  getHistory(@Param('id') id: string) {
    return this.registryService.getHistory(id);
  }
}

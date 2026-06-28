import { Controller, Get, Query, UseGuards, ParseIntPipe } from '@nestjs/common';
import { CasesService } from './cases.service';
import { AuthGuard } from '../auth/auth.guard';

@Controller('cases')
@UseGuards(AuthGuard)
export class CasesController {
  constructor(private readonly casesService: CasesService) {}

  @Get('search')
  async search(
    @Query('caseNo') caseNo: string,
    @Query('year', ParseIntPipe) year: number,
  ) {
    return this.casesService.search(caseNo, year);
  }

  @Get('types')
  async getCaseTypes(@Query('q') query: string) {
    return this.casesService.getCaseTypes(query);
  }
}

import { Controller, Get, UseGuards, Query } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';

@Controller('dashboard')
@UseGuards(AuthGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  async getSummary() {
    return this.dashboardService.getSummaryStats();
  }

  @Get('distribution')
  async getDistribution() {
    return this.dashboardService.getFileDistribution();
  }

  @Get('bottlenecks')
  async getBottlenecks() {
    return this.dashboardService.getBottlenecks();
  }

  @Get('activity')
  async getActivity() {
    return this.dashboardService.getRecentActivity();
  }

  @Get('personalized')
  async getPersonalized(@CurrentUser() user: any) {
    return this.dashboardService.getPersonalizedDashboard(user.sub || user.id);
  }

  @Get('search')
  async search(@Query('q') query: string) {
    return this.dashboardService.universalSearch(query);
  }
}

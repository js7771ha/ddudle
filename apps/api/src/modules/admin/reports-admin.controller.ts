import { Controller, Get, Headers } from '@nestjs/common';
import { ReportsService } from '../reports/reports.service';
import { AdminAuthzService } from './admin-authz.service';

@Controller('admin')
export class ReportsAdminController {
  constructor(
    private readonly adminAuthzService: AdminAuthzService,
    private readonly reportsService: ReportsService,
  ) {}

  @Get('reports')
  async listReports(@Headers('cookie') cookieHeader: string | undefined) {
    await this.adminAuthzService.requirePermission(cookieHeader, 'moderation.manage');

    return {
      items: await this.reportsService.listOpen(),
    };
  }
}

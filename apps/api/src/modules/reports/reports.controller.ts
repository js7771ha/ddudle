import { Body, Controller, Headers, Post } from '@nestjs/common';
import { AccessPolicyService } from '../boards/access-policy.service';
import { CreateReportDto } from './dto/create-report.dto';
import { ReportsService } from './reports.service';

@Controller('reports')
export class ReportsController {
  constructor(
    private readonly reportsService: ReportsService,
    private readonly accessPolicyService: AccessPolicyService,
  ) {}

  @Post()
  create(
    @Headers('x-user-id') userId: string | undefined,
    @Body() dto: CreateReportDto,
  ) {
    return this.reportsService.create(
      this.accessPolicyService.resolveActorId(userId),
      dto,
    );
  }
}

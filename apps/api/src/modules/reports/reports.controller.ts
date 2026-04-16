import { Body, Controller, Headers, Post, Req } from '@nestjs/common';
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
  async create(
    @Headers('x-user-id') userId: string | undefined,
    @Req() request: RequestLike,
    @Body() dto: CreateReportDto,
  ) {
    return this.reportsService.create(
      await this.accessPolicyService.resolveSessionActorId(userId, request),
      dto,
    );
  }
}

type RequestLike = {
  headers?: {
    cookie?: string;
  };
};

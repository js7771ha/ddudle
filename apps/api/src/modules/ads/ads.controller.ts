import { Controller, Get, Param } from '@nestjs/common';
import { AdsService } from './ads.service';

@Controller('boards')
export class AdsController {
  constructor(private readonly adsService: AdsService) {}

  @Get(':slug/ad-policy')
  getBoardAdPolicy(@Param('slug') boardSlug: string) {
    return this.adsService.getBoardAdPolicy(boardSlug);
  }
}

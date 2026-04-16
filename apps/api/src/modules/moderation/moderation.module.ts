import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { ModerationService } from './moderation.service';

@Module({
  imports: [PrismaModule],
  providers: [ModerationService],
  exports: [ModerationService],
})
export class ModerationModule {}

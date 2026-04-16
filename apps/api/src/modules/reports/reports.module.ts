import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { BoardsModule } from '../boards/boards.module';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';

@Module({
  imports: [PrismaModule, BoardsModule],
  controllers: [ReportsController],
  providers: [ReportsService],
  exports: [ReportsService],
})
export class ReportsModule {}

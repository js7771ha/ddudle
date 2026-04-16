import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { ReportsModule } from '../reports/reports.module';
import { UsersModule } from '../users/users.module';
import { AdminAuthzService } from './admin-authz.service';
import { BoardsAdminController } from './boards-admin.controller';
import { BoardsAdminService } from './boards-admin.service';
import { MembersAdminController } from './members-admin.controller';
import { MembersAdminService } from './members-admin.service';
import { ReportsAdminController } from './reports-admin.controller';

@Module({
  imports: [PrismaModule, ReportsModule, UsersModule],
  controllers: [BoardsAdminController, MembersAdminController, ReportsAdminController],
  providers: [AdminAuthzService, BoardsAdminService, MembersAdminService],
})
export class AdminModule {}

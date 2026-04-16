import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { UsersModule } from '../users/users.module';
import { AdminAuthzService } from './admin-authz.service';
import { BoardsAdminController } from './boards-admin.controller';
import { BoardsAdminService } from './boards-admin.service';
import { MembersAdminController } from './members-admin.controller';
import { MembersAdminService } from './members-admin.service';

@Module({
  imports: [PrismaModule, UsersModule],
  controllers: [BoardsAdminController, MembersAdminController],
  providers: [AdminAuthzService, BoardsAdminService, MembersAdminService],
})
export class AdminModule {}

import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { AccessPolicyService } from './access-policy.service';
import { BoardsController } from './boards.controller';
import { BoardsService } from './boards.service';

@Module({
  imports: [UsersModule],
  controllers: [BoardsController],
  providers: [BoardsService, AccessPolicyService],
  exports: [BoardsService, AccessPolicyService],
})
export class BoardsModule {}

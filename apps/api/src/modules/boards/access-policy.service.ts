import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { UserStatus, WriteAccessRule } from '@prisma/client';
import { UsersService } from '../users/users.service';

@Injectable()
export class AccessPolicyService {
  constructor(private readonly usersService: UsersService) {}

  resolveActorId(interimHeaderUserId: string | undefined) {
    const userId = interimHeaderUserId?.trim();
    if (!userId) {
      throw new UnauthorizedException('authentication required');
    }

    if (process.env.ALLOW_INTERIM_USER_ID_HEADER !== 'true') {
      throw new UnauthorizedException('authentication required');
    }

    return userId;
  }

  async assertCanWrite(rule: WriteAccessRule, userId: string) {
    const user = await this.usersService.findById(userId);

    if (!user) {
      throw new UnauthorizedException('authentication required');
    }

    if (user.status === UserStatus.SUSPENDED) {
      throw new ForbiddenException('suspended users cannot write');
    }

    if (rule === WriteAccessRule.VERIFIED_MEMBER && user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException('verified members can write');
    }
  }

  assertVerifiedMember(userId: string) {
    return this.assertCanWrite(WriteAccessRule.VERIFIED_MEMBER, userId);
  }
}

import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { UserStatus, WriteAccessRule } from '@prisma/client';
import { readSessionUserId } from '../auth/session';
import { UsersService } from '../users/users.service';

@Injectable()
export class AccessPolicyService {
  constructor(private readonly usersService: UsersService) {}

  resolveActorId(interimHeaderUserId: string | undefined, request?: RequestLike) {
    const userId = interimHeaderUserId?.trim();
    if (userId && process.env.ALLOW_INTERIM_USER_ID_HEADER === 'true') {
      return userId;
    }

    const sessionUserId = readSessionUserId(request?.headers?.cookie);
    if (!sessionUserId) {
      throw new UnauthorizedException('authentication required');
    }

    return sessionUserId;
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

type RequestLike = {
  headers?: {
    cookie?: string;
  };
};

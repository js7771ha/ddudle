import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { UserStatus, WriteAccessRule } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { hashOpaqueToken, readSessionToken } from '../auth/session';
import { UsersService } from '../users/users.service';

@Injectable()
export class AccessPolicyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
  ) {}

  resolveActorId(interimHeaderUserId: string | undefined) {
    const userId = interimHeaderUserId?.trim();
    if (userId && process.env.ALLOW_INTERIM_USER_ID_HEADER === 'true') {
      return userId;
    }

    throw new UnauthorizedException('authentication required');
  }

  async resolveSessionActorId(interimHeaderUserId: string | undefined, request?: RequestLike) {
    const userId = interimHeaderUserId?.trim();
    if (userId && process.env.ALLOW_INTERIM_USER_ID_HEADER === 'true') {
      return userId;
    }

    const sessionToken = readSessionToken(request?.headers?.cookie);
    if (!sessionToken) {
      throw new UnauthorizedException('authentication required');
    }

    const session = await this.prisma.userSession.findFirst({
      where: {
        tokenHash: hashOpaqueToken(sessionToken),
        revokedAt: null,
        expiresAt: {
          gt: new Date(),
        },
      },
      select: {
        userId: true,
      },
    });

    if (!session) {
      throw new UnauthorizedException('authentication required');
    }

    return session.userId;
  }

  async resolveOptionalSessionActorId(
    interimHeaderUserId: string | undefined,
    request?: RequestLike,
  ) {
    const userId = interimHeaderUserId?.trim();
    if (userId && process.env.ALLOW_INTERIM_USER_ID_HEADER === 'true') {
      return userId;
    }

    const sessionToken = readSessionToken(request?.headers?.cookie);
    if (!sessionToken) {
      return null;
    }

    const session = await this.prisma.userSession.findFirst({
      where: {
        tokenHash: hashOpaqueToken(sessionToken),
        revokedAt: null,
        expiresAt: {
          gt: new Date(),
        },
      },
      select: {
        userId: true,
      },
    });

    return session?.userId ?? null;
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

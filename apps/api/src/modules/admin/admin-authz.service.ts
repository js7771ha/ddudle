import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { UserStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { hashOpaqueToken, readSessionToken } from '../auth/session';
import { PermissionsService } from '../users/permissions.service';
import { UsersService } from '../users/users.service';

@Injectable()
export class AdminAuthzService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly permissionsService: PermissionsService,
  ) {}

  async requirePermission(cookieHeader: string | undefined, permission: string) {
    const userId = await this.resolveSessionUserId(cookieHeader);
    const user = await this.usersService.findById(userId);

    if (!user) {
      throw new UnauthorizedException('authentication required');
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException('active operators only');
    }

    const hasPermission = await this.permissionsService.hasPermission(user.id, permission);

    if (!hasPermission) {
      throw new ForbiddenException(`missing permission: ${permission}`);
    }

    return user;
  }

  private async resolveSessionUserId(cookieHeader: string | undefined) {
    const sessionToken = readSessionToken(cookieHeader);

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
}

import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { AccessRule, UserStatus } from '@prisma/client';
import { UsersService } from '../users/users.service';

@Injectable()
export class AccessPolicyService {
  constructor(private readonly usersService: UsersService) {}

  async assertCanWrite(rule: AccessRule, userId: string) {
    const user = await this.usersService.findById(userId);

    if (!user) {
      throw new UnauthorizedException('authentication required');
    }

    if (user.status === UserStatus.SUSPENDED) {
      throw new ForbiddenException('suspended users cannot write');
    }

    if (rule === AccessRule.VERIFIED_MEMBER && user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException('verified members can write');
    }
  }
}

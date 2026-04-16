import { ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Prisma, UserStatus } from '@prisma/client';
import { scrypt as scryptCallback, randomBytes } from 'node:crypto';
import { promisify } from 'node:util';
import { PermissionsService } from '../users/permissions.service';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { readSessionUserId } from './session';

const scrypt = promisify(scryptCallback);

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly permissionsService: PermissionsService,
  ) {}

  async register(input: RegisterDto) {
    const passwordHash = await hashPassword(input.password);

    try {
      const user = await this.usersService.createPendingUser({
        email: input.email,
        nickname: input.nickname,
        passwordHash,
      });

      return {
        id: user.id,
        email: user.email,
        nickname: user.nickname,
        status: 'pending_verification',
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('email or nickname already exists');
      }

      throw error;
    }
  }

  async login(input: LoginDto) {
    const user = await this.usersService.findByEmail(input.email);

    if (!user) {
      throw new UnauthorizedException('invalid email or password');
    }

    const passwordMatches = await verifyPassword(input.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedException('invalid email or password');
    }

    return this.buildSessionUser(user.id);
  }

  async getSessionUser(cookieHeader: string | undefined) {
    const userId = readSessionUserId(cookieHeader);
    if (!userId) {
      return null;
    }

    return this.buildSessionUser(userId);
  }

  async verifyEmail(cookieHeader: string | undefined) {
    const userId = readSessionUserId(cookieHeader);
    if (!userId) {
      throw new UnauthorizedException('authentication required');
    }

    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException('authentication required');
    }

    if (user.status === UserStatus.SUSPENDED) {
      throw new ForbiddenException('suspended users cannot verify email');
    }

    if (user.status !== UserStatus.ACTIVE) {
      await this.usersService.updateStatus(userId, UserStatus.ACTIVE);
    }

    return this.buildSessionUser(userId);
  }

  private async buildSessionUser(userId: string) {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException('authentication required');
    }

    const permissions = await this.permissionsService.listPermissionCodes(user.id);

    return {
      id: user.id,
      nickname: user.nickname,
      status: toSessionStatus(user.status),
      permissions,
    };
  }
}

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const derivedKey = (await scrypt(password, salt, 64)) as Buffer;

  return `${salt}:${derivedKey.toString('hex')}`;
}

async function verifyPassword(password: string, storedHash: string) {
  const [salt, storedHex] = storedHash.split(':');
  if (!salt || !storedHex) {
    return false;
  }

  const derivedKey = (await scrypt(password, salt, 64)) as Buffer;

  return storedHex === derivedKey.toString('hex');
}

function toSessionStatus(status: UserStatus) {
  switch (status) {
    case UserStatus.ACTIVE:
      return 'active';
    case UserStatus.SUSPENDED:
      return 'suspended';
    default:
      return 'pending_verification';
  }
}

import { ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Prisma, UserStatus } from '@prisma/client';
import { scrypt as scryptCallback, randomBytes } from 'node:crypto';
import { promisify } from 'node:util';
import { PrismaService } from '../../prisma/prisma.service';
import { DatabaseId, serializeBigIntIds } from '../../prisma/prisma-id';
import { PermissionsService } from '../users/permissions.service';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import {
  createOpaqueToken,
  getSessionExpiryDate,
  hashOpaqueToken,
  readSessionToken,
} from './session';

const scrypt = promisify(scryptCallback);

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly permissionsService: PermissionsService,
  ) {}

  async register(input: RegisterDto) {
    const passwordHash = await hashPassword(input.password);
    const verificationToken = createOpaqueToken();

    try {
      const user = await this.prisma.$transaction(async (tx) => {
        const createdUser = await tx.user.create({
          data: {
            email: input.email,
            nickname: input.nickname,
            passwordHash,
            status: UserStatus.PENDING_VERIFICATION,
          },
        });

        await tx.emailVerificationToken.create({
          data: {
            userId: createdUser.id,
            tokenHash: hashOpaqueToken(verificationToken),
          },
        });

        return createdUser;
      });

      return serializeBigIntIds({
        id: user.id,
        email: user.email,
        nickname: user.nickname,
        status: 'pending_verification',
        verificationToken,
      });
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

    const sessionToken = await this.createSession(user.id);

    return {
      sessionToken,
      user: await this.buildSessionUser(user.id),
    };
  }

  async getSessionUser(cookieHeader: string | undefined) {
    const session = await this.findValidSession(cookieHeader);
    if (!session) {
      return null;
    }

    return this.buildSessionUser(session.userId);
  }

  async verifyEmail(cookieHeader: string | undefined, token: string) {
    const session = await this.requireValidSession(cookieHeader);
    const user = session.user;

    if (user.status === UserStatus.SUSPENDED) {
      throw new ForbiddenException('suspended users cannot verify email');
    }

    const tokenRecord = await this.prisma.emailVerificationToken.findUnique({
      where: { userId: user.id },
      select: {
        tokenHash: true,
        consumedAt: true,
      },
    });

    if (
      !tokenRecord ||
      tokenRecord.consumedAt ||
      tokenRecord.tokenHash !== hashOpaqueToken(token)
    ) {
      throw new UnauthorizedException('invalid verification token');
    }

    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.emailVerificationToken.update({
        where: { userId: user.id },
        data: { consumedAt: now },
      }),
      this.prisma.user.update({
        where: { id: user.id },
        data: {
          status: UserStatus.ACTIVE,
          emailVerifiedAt: now,
        },
      }),
    ]);

    return this.buildSessionUser(user.id);
  }

  async logout(cookieHeader: string | undefined) {
    const sessionToken = readSessionToken(cookieHeader);
    if (!sessionToken) {
      return;
    }

    await this.prisma.userSession.updateMany({
      where: {
        tokenHash: hashOpaqueToken(sessionToken),
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  }

  private async buildSessionUser(userId: DatabaseId) {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException('authentication required');
    }

    const permissions = await this.permissionsService.listPermissionCodes(user.id);

    return serializeBigIntIds({
      id: user.id,
      nickname: user.nickname,
      status: toSessionStatus(user.status),
      permissions,
    });
  }

  private async createSession(userId: DatabaseId) {
    const sessionToken = createOpaqueToken();

    await this.prisma.userSession.create({
      data: {
        userId,
        tokenHash: hashOpaqueToken(sessionToken),
        expiresAt: getSessionExpiryDate(),
      },
    });

    return sessionToken;
  }

  private async findValidSession(cookieHeader: string | undefined) {
    const sessionToken = readSessionToken(cookieHeader);
    if (!sessionToken) {
      return null;
    }

    return this.prisma.userSession.findFirst({
      where: {
        tokenHash: hashOpaqueToken(sessionToken),
        revokedAt: null,
        expiresAt: {
          gt: new Date(),
        },
      },
      include: {
        user: true,
      },
    });
  }

  private async requireValidSession(cookieHeader: string | undefined) {
    const session = await this.findValidSession(cookieHeader);
    if (!session) {
      throw new UnauthorizedException('authentication required');
    }

    return session;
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

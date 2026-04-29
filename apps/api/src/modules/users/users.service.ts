import { Injectable } from '@nestjs/common';
import { UserStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { DatabaseId } from '../../prisma/prisma-id';

type CreatePendingUserInput = {
  email: string;
  nickname: string;
  passwordHash: string;
};

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  createPendingUser(input: CreatePendingUserInput) {
    return this.prisma.user.create({
      data: {
        email: input.email,
        nickname: input.nickname,
        passwordHash: input.passwordHash,
        status: UserStatus.PENDING_VERIFICATION,
      },
    });
  }

  findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }

  findById(id: DatabaseId) {
    return this.prisma.user.findUnique({
      where: { id },
    });
  }

  async updateStatus(id: DatabaseId, status: UserStatus) {
    const currentUser = await this.findById(id);
    const emailVerifiedAt = resolveEmailVerifiedAt(status, currentUser?.emailVerifiedAt ?? null);

    return this.prisma.user.update({
      where: { id },
      data: {
        status,
        emailVerifiedAt,
      },
    });
  }
}

function resolveEmailVerifiedAt(status: UserStatus, currentValue: Date | null) {
  if (status === UserStatus.ACTIVE) {
    return currentValue ?? new Date();
  }

  if (status === UserStatus.PENDING_VERIFICATION) {
    return null;
  }

  return currentValue;
}

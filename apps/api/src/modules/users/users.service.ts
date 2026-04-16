import { Injectable } from '@nestjs/common';
import { UserStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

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

  findById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
    });
  }

  updateStatus(id: string, status: UserStatus) {
    return this.prisma.user.update({
      where: { id },
      data: { status },
    });
  }
}

import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, UserStatus } from '@prisma/client';
import { UsersService } from '../users/users.service';
import { PrismaService } from '../../prisma/prisma.service';

const adminMemberInclude = {
  roles: {
    include: {
      role: {
        include: {
          permissions: {
            include: {
              permission: true,
            },
          },
        },
      },
    },
  },
} satisfies Prisma.UserInclude;

@Injectable()
export class MembersAdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
  ) {}

  async listMembers() {
    const users = await this.prisma.user.findMany({
      orderBy: {
        createdAt: 'desc',
      },
      include: adminMemberInclude,
    });

    return {
      items: users.map((user) => serializeMember(user)),
    };
  }

  async updateStatus(userId: string, status: UserStatus) {
    try {
      const user = await this.usersService.updateStatus(userId, status);

      return serializeMember({
        ...user,
        roles: [],
      });
    } catch (error) {
      if (isPrismaRecordMissing(error)) {
        throw new NotFoundException(`user not found: ${userId}`);
      }

      throw error;
    }
  }
}

function serializeMember(user: Prisma.UserGetPayload<{ include: typeof adminMemberInclude }>) {
  return {
    id: user.id,
    email: user.email,
    nickname: user.nickname,
    status: user.status,
    emailVerifiedAt: user.emailVerifiedAt?.toISOString() ?? null,
    permissions: [
      ...new Set(
        user.roles.flatMap((assignment) => assignment.role.permissions.map(
          ({ permission }) => permission.code,
        )),
      ),
    ],
  };
}

function isPrismaRecordMissing(error: unknown) {
  return Boolean(
    error &&
      typeof error === 'object' &&
      'code' in error &&
      (error as { code?: string }).code === 'P2025',
  );
}

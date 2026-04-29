import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, UserStatus } from '@prisma/client';
import { UsersService } from '../users/users.service';
import { PrismaService } from '../../prisma/prisma.service';
import { parseDatabaseId, serializeDatabaseId } from '../../prisma/prisma-id';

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

  async updateStatus(userIdInput: string, status: UserStatus) {
    const userId = parseDatabaseId(userIdInput, 'userId');
    try {
      await this.usersService.updateStatus(userId, status);

      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: adminMemberInclude,
      });

      if (!user) {
        throw new NotFoundException(`user not found: ${userId}`);
      }

      return serializeMember(user);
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
    id: serializeDatabaseId(user.id),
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

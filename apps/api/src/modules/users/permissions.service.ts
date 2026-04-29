import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { DatabaseId } from '../../prisma/prisma-id';

@Injectable()
export class PermissionsService {
  constructor(private readonly prisma: PrismaService) {}

  async hasPermission(userId: DatabaseId, code: string) {
    const assignment = await this.prisma.userRole.findFirst({
      where: {
        userId,
        role: {
          permissions: {
            some: {
              permission: {
                code,
              },
            },
          },
        },
      },
    });

    return Boolean(assignment);
  }

  async listPermissionCodes(userId: DatabaseId) {
    const assignments = await this.prisma.userRole.findMany({
      where: { userId },
      select: {
        role: {
          select: {
            permissions: {
              select: {
                permission: {
                  select: {
                    code: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    return [...new Set(assignments.flatMap((assignment) => assignment.role.permissions.map(
      ({ permission }) => permission.code,
    )))];
  }
}

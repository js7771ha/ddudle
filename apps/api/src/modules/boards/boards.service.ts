import { Injectable } from '@nestjs/common';
import { AccessRule, WriteAccessRule } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class BoardsService {
  constructor(private readonly prisma: PrismaService) {}

  async findPublicBoards() {
    const boards = await this.prisma.board.findMany({
      where: {
        isActive: true,
        policy: {
          is: {
            readRule: AccessRule.PUBLIC,
          },
        },
      },
      orderBy: {
        sortOrder: 'asc',
      },
      include: {
        policy: true,
      },
    });

    return {
      items: boards.map((board) => ({
        slug: board.slug,
        name: board.name,
        sortOrder: board.sortOrder,
        readRule: board.policy?.readRule ?? AccessRule.PUBLIC,
        writeRule: board.policy?.writeRule ?? WriteAccessRule.VERIFIED_MEMBER,
        identityMode: board.policy?.identityMode ?? 'NICKNAME',
      })),
    };
  }
}

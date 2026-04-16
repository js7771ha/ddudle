import { Injectable, NotFoundException } from '@nestjs/common';
import { AccessRule, Prisma, WriteAccessRule } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

const publicBoardWithPolicy = {
  policy: true,
} satisfies Prisma.BoardInclude;

@Injectable()
export class BoardsService {
  constructor(private readonly prisma: PrismaService) {}

  async findPublicBoards() {
    const boards = await this.prisma.board.findMany({
      where: publicBoardWhereInput(),
      orderBy: {
        sortOrder: 'asc',
      },
      include: publicBoardWithPolicy,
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

  async findPublicBoardBySlug(slug: string) {
    const board = await this.prisma.board.findFirst({
      where: {
        ...publicBoardWhereInput(),
        slug,
      },
      include: publicBoardWithPolicy,
    });

    if (!board) {
      throw new NotFoundException(`board not found: ${slug}`);
    }

    return board;
  }
}

function publicBoardWhereInput(): Prisma.BoardWhereInput {
  return {
    isActive: true,
    policy: {
      is: {
        readRule: AccessRule.PUBLIC,
      },
    },
  };
}

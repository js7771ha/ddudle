import { Injectable, NotFoundException } from '@nestjs/common';
import { AccessRule, Prisma, WriteAccessRule } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { serializeBigIntIds } from '../../prisma/prisma-id';
import { serializePublicAuthorName } from './public-serialization';

const publicBoardWithPolicy = {
  policy: true,
} satisfies Prisma.BoardInclude;

const PUBLIC_BOARD_PAGE_POST_LIMIT = 20;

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

  async findPublicBoardPage(slug: string) {
    const board = await this.prisma.board.findFirst({
      where: {
        ...publicBoardWhereInput(),
        slug,
      },
      include: {
        policy: true,
        posts: {
          take: PUBLIC_BOARD_PAGE_POST_LIMIT,
          orderBy: {
            createdAt: 'desc',
          },
          include: {
            author: {
              select: {
                nickname: true,
              },
            },
            _count: {
              select: {
                comments: true,
              },
            },
          },
        },
      },
    });

    if (!board) {
      throw new NotFoundException(`board not found: ${slug}`);
    }

    return serializeBigIntIds({
      board: {
        slug: board.slug,
        name: board.name,
        identityMode: board.policy?.identityMode ?? 'NICKNAME',
        writeRule: board.policy?.writeRule ?? WriteAccessRule.VERIFIED_MEMBER,
      },
      posts: board.posts.map((post) => ({
        id: post.id,
        title: post.title,
        authorName: serializePublicAuthorName(
          board.policy?.identityMode,
          post.author.nickname,
        ),
        createdAt: post.createdAt.toISOString(),
        commentCount: post._count.comments,
      })),
      adPolicy: {
        boardSlug: board.slug,
        boardTopAd: board.policy?.boardTopAd ?? false,
        boardListMiddleAd: board.policy?.boardListMiddleAd ?? false,
        postTopAd: board.policy?.postTopAd ?? false,
        postBottomAd: board.policy?.postBottomAd ?? false,
      },
    });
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

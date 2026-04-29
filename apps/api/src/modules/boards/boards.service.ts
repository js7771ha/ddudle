import { Injectable, NotFoundException } from '@nestjs/common';
import { AccessRule, Prisma, WriteAccessRule } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { serializeBigIntIds } from '../../prisma/prisma-id';
import { serializePublicAuthorName } from './public-serialization';

const publicBoardWithPolicy = {
  policy: true,
  _count: {
    select: {
      children: true,
    },
  },
} satisfies Prisma.BoardInclude;

const PUBLIC_BOARD_PAGE_POST_LIMIT = 20;

@Injectable()
export class BoardsService {
  constructor(private readonly prisma: PrismaService) {}

  async findPublicBoards() {
    const boards = await this.prisma.board.findMany({
      where: {
        ...publicBoardWhereInput(),
        depth: 1,
      },
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      include: publicBoardWithPolicy,
    });

    return serializeBigIntIds({
      items: boards.map((board) => ({
        id: board.id,
        slug: board.slug,
        name: board.name,
        depth: board.depth,
        pathSlug: board.pathSlug,
        hasChildren: board._count.children > 0,
        sortOrder: board.sortOrder,
        readRule: board.policy?.readRule ?? AccessRule.PUBLIC,
        writeRule: board.policy?.writeRule ?? WriteAccessRule.VERIFIED_MEMBER,
        identityMode: board.policy?.identityMode ?? 'NICKNAME',
      })),
    });
  }

  async findPublicBoardBySlug(slug: string) {
    const board = await this.prisma.board.findFirst({
      where: {
        ...publicBoardWhereInput(),
        pathSlug: slug,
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
        pathSlug: slug,
      },
      include: {
        policy: true,
        _count: {
          select: {
            children: true,
          },
        },
        children: {
          where: publicBoardWhereInput(),
          orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
          select: {
            id: true,
            slug: true,
            name: true,
            depth: true,
            pathSlug: true,
            _count: {
              select: {
                children: true,
              },
            },
          },
        },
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

    const hasChildren = board.children.length > 0;

    return serializeBigIntIds({
      board: {
        id: board.id,
        slug: board.slug,
        name: board.name,
        depth: board.depth,
        pathSlug: board.pathSlug,
        identityMode: board.policy?.identityMode ?? 'NICKNAME',
        writeRule: board.policy?.writeRule ?? WriteAccessRule.VERIFIED_MEMBER,
        hasChildren,
      },
      children: board.children.map((child) => ({
        id: child.id,
        slug: child.slug,
        name: child.name,
        depth: child.depth,
        pathSlug: child.pathSlug,
        hasChildren: child._count.children > 0,
      })),
      posts: hasChildren
        ? []
        : board.posts.map((post) => ({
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

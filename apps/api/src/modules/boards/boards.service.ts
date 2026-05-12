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

const PUBLIC_BOARD_PAGE_POST_LIMIT = 30;

type PublicBoardTreeNode = {
  id: number;
  slug: string;
  name: string;
  depth: 1 | 2 | 3;
  pathSlug: string;
  children: PublicBoardTreeNode[];
};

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

  async findPublicBoardTree() {
    const boards = await this.prisma.board.findMany({
      where: publicBoardWhereInput(),
      orderBy: [{ depth: 'asc' }, { sortOrder: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        slug: true,
        name: true,
        depth: true,
        pathSlug: true,
        parentId: true,
      },
    });

    const treeNodes = boards.map((board) => ({
      id: Number(board.id),
      slug: board.slug,
      name: board.name,
      depth: board.depth as 1 | 2 | 3,
      pathSlug: board.pathSlug,
      parentId: board.parentId === null ? null : Number(board.parentId),
      children: [] as Array<{
        id: number;
        slug: string;
        name: string;
        depth: 1 | 2 | 3;
        pathSlug: string;
        parentId: number | null;
        children: unknown[];
      }>,
    }));

    const nodeById = new Map(treeNodes.map((node) => [node.id, node]));
    const roots: typeof treeNodes = [];

    for (const node of treeNodes) {
      if (node.parentId === null) {
        roots.push(node);
        continue;
      }

      const parent = nodeById.get(node.parentId);

      if (parent) {
        parent.children.push(node);
      }
    }

    const serializeNode = (node: (typeof treeNodes)[number]): PublicBoardTreeNode => ({
      id: node.id,
      slug: node.slug,
      name: node.name,
      depth: node.depth,
      pathSlug: node.pathSlug,
      children: node.children.map((child) => serializeNode(child as (typeof treeNodes)[number])),
    });

    return {
      items: roots.map((root) => serializeNode(root)),
    };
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

  async findPublicBoardPage(slug: string, page = 1) {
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
            posts: true,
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
          skip: Math.max(page - 1, 0) * PUBLIC_BOARD_PAGE_POST_LIMIT,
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
      pagination: {
        page,
        pageSize: PUBLIC_BOARD_PAGE_POST_LIMIT,
        totalCount: hasChildren ? 0 : board._count.posts,
        totalPages: hasChildren ? 0 : Math.max(1, Math.ceil(board._count.posts / PUBLIC_BOARD_PAGE_POST_LIMIT)),
      },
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

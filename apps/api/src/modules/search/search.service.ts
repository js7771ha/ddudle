import { Injectable } from '@nestjs/common';
import { AccessRule } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

const SEARCH_RESULT_LIMIT = 30;

@Injectable()
export class SearchService {
  constructor(private readonly prisma: PrismaService) {}

  async search(rawQuery: string | undefined) {
    const query = rawQuery?.trim();

    if (!query) {
      return { items: [] };
    }

    const posts = await this.prisma.post.findMany({
      where: {
        board: {
          isActive: true,
          policy: {
            is: {
              readRule: AccessRule.PUBLIC,
            },
          },
        },
        OR: [
          {
            title: {
              contains: query,
            },
          },
          {
            contentMarkdown: {
              contains: query,
            },
          },
          {
            author: {
              nickname: {
                contains: query,
              },
            },
          },
        ],
      },
      take: SEARCH_RESULT_LIMIT,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        author: {
          select: {
            nickname: true,
          },
        },
        board: {
          select: {
            slug: true,
            name: true,
          },
        },
      },
    });

    return {
      items: posts.map((post) => ({
        id: post.id,
        title: post.title,
        contentMarkdown: post.contentMarkdown,
        createdAt: post.createdAt.toISOString(),
        authorName: post.author.nickname,
        board: post.board,
      })),
    };
  }
}

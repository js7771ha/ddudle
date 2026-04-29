import { Injectable } from '@nestjs/common';
import { AccessRule, IdentityMode } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { serializeBigIntIds } from '../../prisma/prisma-id';
import { serializePublicAuthorName } from '../boards/public-serialization';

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
            board: {
              policy: {
                is: {
                  identityMode: {
                    not: IdentityMode.PUBLIC_ANONYMOUS,
                  },
                },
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
            policy: {
              select: {
                identityMode: true,
              },
            },
          },
        },
      },
    });

    return serializeBigIntIds({
      items: posts.map((post) => ({
        id: post.id,
        title: post.title,
        contentMarkdown: post.contentMarkdown,
        createdAt: post.createdAt.toISOString(),
        authorName: serializePublicAuthorName(
          post.board.policy?.identityMode,
          post.author.nickname,
        ),
        board: {
          slug: post.board.slug,
          name: post.board.name,
        },
      })),
    });
  }
}

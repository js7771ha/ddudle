import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AccessRule, Prisma, WriteAccessRule } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  DatabaseId,
  parseDatabaseId,
  serializeBigIntIds,
} from '../../prisma/prisma-id';
import { AccessPolicyService } from '../boards/access-policy.service';
import { readImageObjectKeys, serializePublicAuthorName } from '../boards/public-serialization';
import { CreatePostDto } from './dto/create-post.dto';
import { UploadsService } from '../uploads/uploads.service';
import { hasMeaningfulRichText, sanitizeRichTextHtml } from './rich-text';

const PUBLIC_POST_COMMENT_LIMIT = 50;

@Injectable()
export class PostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accessPolicyService: AccessPolicyService,
    private readonly uploadsService: UploadsService,
  ) {}

  async create(boardSlug: string, userId: DatabaseId, dto: CreatePostDto) {
    const board = await this.prisma.board.findFirst({
      where: {
        OR: [{ pathSlug: boardSlug }, { slug: boardSlug }],
      },
      include: { policy: true },
    });

    if (!board) {
      throw new NotFoundException(`board not found: ${boardSlug}`);
    }

    await this.accessPolicyService.assertCanWrite(
      board.policy?.writeRule ?? WriteAccessRule.VERIFIED_MEMBER,
      userId,
    );
    await this.uploadsService.assertOwnedAttachments(userId, dto.imageObjectKeys);

    const contentHtml = sanitizeRichTextHtml(dto.contentHtml);

    if (!hasMeaningfulRichText(contentHtml)) {
      throw new BadRequestException('contentHtml must not be empty');
    }

    const post = await this.prisma.post.create({
      data: {
        boardId: board.id,
        authorId: userId,
        title: dto.title,
        contentMarkdown: contentHtml,
        imageObjectKeys: toJsonArray(dto.imageObjectKeys),
      },
    });

    return serializeBigIntIds({
      ...post,
      contentHtml: post.contentMarkdown,
    });
  }

  async findPublicPost(postIdInput: string) {
    const postId = parseDatabaseId(postIdInput, 'postId');
    const post = await this.prisma.post.findFirst({
      where: {
        id: postId,
        board: {
          isActive: true,
          policy: {
            is: {
              readRule: AccessRule.PUBLIC,
            },
          },
        },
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
            pathSlug: true,
            policy: {
              select: {
                identityMode: true,
                boardTopAd: true,
                boardListMiddleAd: true,
                postTopAd: true,
                postBottomAd: true,
              },
            },
          },
        },
        comments: {
          take: PUBLIC_POST_COMMENT_LIMIT,
          orderBy: {
            createdAt: 'asc',
          },
          include: {
            author: {
              select: {
                nickname: true,
              },
            },
          },
        },
      },
    });

    if (!post) {
      throw new NotFoundException(`post not found: ${postId}`);
    }

    return serializeBigIntIds({
      post: {
        id: post.id,
        title: post.title,
        contentHtml: post.contentMarkdown,
        createdAt: post.createdAt.toISOString(),
        authorName: serializePublicAuthorName(
          post.board.policy?.identityMode,
          post.author.nickname,
        ),
        imageObjectKeys: readImageObjectKeys(post.imageObjectKeys),
        board: {
          slug: post.board.slug,
          name: post.board.name,
          pathSlug: post.board.pathSlug,
        },
      },
      adPolicy: {
        boardSlug: post.board.slug,
        boardTopAd: post.board.policy?.boardTopAd ?? false,
        boardListMiddleAd: post.board.policy?.boardListMiddleAd ?? false,
        postTopAd: post.board.policy?.postTopAd ?? false,
        postBottomAd: post.board.policy?.postBottomAd ?? false,
      },
      comments: post.comments.map((comment) => ({
        id: comment.id,
        authorName: serializePublicAuthorName(
          post.board.policy?.identityMode,
          comment.author.nickname,
        ),
        contentMarkdown: comment.contentMarkdown,
        createdAt: comment.createdAt.toISOString(),
        imageObjectKeys: readImageObjectKeys(comment.imageObjectKeys),
      })),
    });
  }
}

function toJsonArray(values: string[] | undefined): Prisma.JsonArray | undefined {
  if (!values || values.length === 0) {
    return undefined;
  }

  return [...values];
}

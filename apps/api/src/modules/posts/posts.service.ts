import { Injectable, NotFoundException } from '@nestjs/common';
import { AccessRule, WriteAccessRule } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AccessPolicyService } from '../boards/access-policy.service';
import { CreatePostDto } from './dto/create-post.dto';

const PUBLIC_POST_COMMENT_LIMIT = 50;

@Injectable()
export class PostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accessPolicyService: AccessPolicyService,
  ) {}

  async create(boardSlug: string, userId: string, dto: CreatePostDto) {
    const board = await this.prisma.board.findUnique({
      where: { slug: boardSlug },
      include: { policy: true },
    });

    if (!board) {
      throw new NotFoundException(`board not found: ${boardSlug}`);
    }

    await this.accessPolicyService.assertCanWrite(
      board.policy?.writeRule ?? WriteAccessRule.VERIFIED_MEMBER,
      userId,
    );

    return this.prisma.post.create({
      data: {
        boardId: board.id,
        authorId: userId,
        title: dto.title,
        contentMarkdown: dto.contentMarkdown,
      },
    });
  }

  async findPublicPost(postId: string) {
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

    return {
      post: {
        id: post.id,
        title: post.title,
        contentMarkdown: post.contentMarkdown,
        createdAt: post.createdAt.toISOString(),
        authorName: post.author.nickname,
        board: post.board,
      },
      comments: post.comments.map((comment) => ({
        id: comment.id,
        authorName: comment.author.nickname,
        contentMarkdown: comment.contentMarkdown,
        createdAt: comment.createdAt.toISOString(),
      })),
    };
  }
}

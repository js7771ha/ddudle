import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, WriteAccessRule } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AccessPolicyService } from '../boards/access-policy.service';
import { CreateCommentDto } from './dto/create-comment.dto';

@Injectable()
export class CommentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accessPolicyService: AccessPolicyService,
  ) {}

  async create(postId: string, userId: string, dto: CreateCommentDto) {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      include: {
        board: {
          include: {
            policy: true,
          },
        },
      },
    });

    if (!post) {
      throw new NotFoundException(`post not found: ${postId}`);
    }

    await this.accessPolicyService.assertCanWrite(
      post.board.policy?.writeRule ?? WriteAccessRule.VERIFIED_MEMBER,
      userId,
    );

    return this.prisma.comment.create({
      data: {
        postId,
        authorId: userId,
        contentMarkdown: dto.contentMarkdown,
        imageObjectKeys: toJsonArray(dto.imageObjectKeys),
      },
    });
  }
}

function toJsonArray(values: string[] | undefined): Prisma.JsonArray | undefined {
  if (!values || values.length === 0) {
    return undefined;
  }

  return [...values];
}

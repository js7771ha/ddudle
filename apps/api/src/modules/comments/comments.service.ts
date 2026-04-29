import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, WriteAccessRule } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  DatabaseId,
  parseDatabaseId,
  serializeBigIntIds,
} from '../../prisma/prisma-id';
import { AccessPolicyService } from '../boards/access-policy.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import { UploadsService } from '../uploads/uploads.service';

@Injectable()
export class CommentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accessPolicyService: AccessPolicyService,
    private readonly uploadsService: UploadsService,
  ) {}

  async create(postIdInput: string, userId: DatabaseId, dto: CreateCommentDto) {
    const postId = parseDatabaseId(postIdInput, 'postId');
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
    await this.uploadsService.assertOwnedAttachments(userId, dto.imageObjectKeys);

    const comment = await this.prisma.comment.create({
      data: {
        postId,
        authorId: userId,
        contentMarkdown: dto.contentMarkdown,
        imageObjectKeys: toJsonArray(dto.imageObjectKeys),
      },
    });

    return serializeBigIntIds(comment);
  }
}

function toJsonArray(values: string[] | undefined): Prisma.JsonArray | undefined {
  if (!values || values.length === 0) {
    return undefined;
  }

  return [...values];
}

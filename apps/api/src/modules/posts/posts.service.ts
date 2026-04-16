import { Injectable, NotFoundException } from '@nestjs/common';
import { WriteAccessRule } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AccessPolicyService } from '../boards/access-policy.service';
import { CreatePostDto } from './dto/create-post.dto';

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
}

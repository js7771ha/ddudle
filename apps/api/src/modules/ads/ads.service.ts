import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AdsService {
  constructor(private readonly prisma: PrismaService) {}

  async getBoardAdPolicy(boardSlug: string) {
    const board = await this.prisma.board.findUnique({
      where: { slug: boardSlug },
      include: { policy: true },
    });

    if (!board) {
      throw new NotFoundException(`board not found: ${boardSlug}`);
    }

    return {
      boardSlug,
      showTopAd: board.policy?.showTopAd ?? false,
      showListMiddleAd: board.policy?.showListMiddleAd ?? false,
      showBottomAd: board.policy?.showBottomAd ?? false,
    };
  }
}

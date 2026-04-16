import { Injectable, NotFoundException } from '@nestjs/common';
import { AccessRule, IdentityMode, Prisma, WriteAccessRule } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateBoardPolicyDto } from './dto/update-board-policy.dto';

const adminBoardInclude = {
  policy: true,
} satisfies Prisma.BoardInclude;

@Injectable()
export class BoardsAdminService {
  constructor(private readonly prisma: PrismaService) {}

  async listBoards() {
    const boards = await this.prisma.board.findMany({
      orderBy: [
        { sortOrder: 'asc' },
        { name: 'asc' },
      ],
      include: adminBoardInclude,
    });

    return {
      items: boards.map((board) => serializeBoard(board)),
    };
  }

  async updatePolicy(slug: string, dto: UpdateBoardPolicyDto) {
    const board = await this.prisma.board.findUnique({
      where: { slug },
      include: adminBoardInclude,
    });

    if (!board) {
      throw new NotFoundException(`board not found: ${slug}`);
    }

    const nextPolicy = {
      identityMode: dto.identityMode ?? board.policy?.identityMode ?? IdentityMode.NICKNAME,
      readRule: dto.readRule ?? board.policy?.readRule ?? AccessRule.PUBLIC,
      writeRule: dto.writeRule ?? board.policy?.writeRule ?? WriteAccessRule.VERIFIED_MEMBER,
      showTopAd: dto.showTopAd ?? board.policy?.showTopAd ?? false,
      showListMiddleAd: dto.showListMiddleAd ?? board.policy?.showListMiddleAd ?? false,
      showBottomAd: dto.showBottomAd ?? board.policy?.showBottomAd ?? false,
    };

    const updatedBoard = await this.prisma.board.update({
      where: { id: board.id },
      data: {
        policy: board.policy
          ? {
              update: nextPolicy,
            }
          : {
              create: nextPolicy,
            },
      },
      include: adminBoardInclude,
    });

    return serializeBoard(updatedBoard);
  }
}

function serializeBoard(board: Prisma.BoardGetPayload<{ include: typeof adminBoardInclude }>) {
  return {
    id: board.id,
    slug: board.slug,
    name: board.name,
    isActive: board.isActive,
    sortOrder: board.sortOrder,
    identityMode: board.policy?.identityMode ?? IdentityMode.NICKNAME,
    readRule: board.policy?.readRule ?? AccessRule.PUBLIC,
    writeRule: board.policy?.writeRule ?? WriteAccessRule.VERIFIED_MEMBER,
    showTopAd: board.policy?.showTopAd ?? false,
    showListMiddleAd: board.policy?.showListMiddleAd ?? false,
    showBottomAd: board.policy?.showBottomAd ?? false,
  };
}

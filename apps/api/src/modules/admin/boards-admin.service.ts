import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AccessRule, IdentityMode, Prisma, WriteAccessRule } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { DatabaseId, serializeDatabaseId } from '../../prisma/prisma-id';
import { CreateBoardDto } from './dto/create-board.dto';
import { UpdateBoardDto } from './dto/update-board.dto';
import { UpdateBoardPolicyDto } from './dto/update-board-policy.dto';
import { UpdateBoardVisibilityDto } from './dto/update-board-visibility.dto';

const adminBoardInclude = {
  policy: true,
} satisfies Prisma.BoardInclude;
type AdminBoard = Prisma.BoardGetPayload<{ include: typeof adminBoardInclude }>;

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

  async findBoard(slug: string) {
    return serializeBoard(await this.findBoardOrThrow(slug));
  }

  async createBoard(dto: CreateBoardDto) {
    await this.ensureSlugAvailable(dto.slug);

    try {
      const board = await this.prisma.board.create({
        data: {
          slug: dto.slug,
          name: dto.name,
          isActive: dto.isActive,
          sortOrder: dto.sortOrder,
          policy: {
            create: buildRequiredPolicyPayload(dto),
          },
        },
        include: adminBoardInclude,
      });

      return serializeBoard(board);
    } catch (error) {
      throwIfSlugConflict(error, dto.slug);
      throw error;
    }
  }

  async updateBoard(slug: string, dto: UpdateBoardDto) {
    const board = await this.findBoardOrThrow(slug);
    const nextSlug = dto.slug ?? board.slug;

    if (nextSlug !== board.slug) {
      await this.ensureSlugAvailable(nextSlug, board.id);
    }

    const nextPolicy = hasPolicyFields(dto) ? buildNextPolicyPayload(board, dto) : null;

    try {
      const updatedBoard = await this.prisma.board.update({
        where: { id: board.id },
        data: {
          slug: dto.slug,
          name: dto.name,
          isActive: dto.isActive,
          sortOrder: dto.sortOrder,
          ...(nextPolicy
            ? {
                policy: board.policy
                  ? {
                      update: nextPolicy,
                    }
                  : {
                      create: nextPolicy,
                    },
              }
            : {}),
        },
        include: adminBoardInclude,
      });

      return serializeBoard(updatedBoard);
    } catch (error) {
      throwIfSlugConflict(error, nextSlug);
      throw error;
    }
  }

  async updateVisibility(slug: string, dto: UpdateBoardVisibilityDto) {
    const board = await this.findBoardOrThrow(slug);
    const updatedBoard = await this.prisma.board.update({
      where: { id: board.id },
      data: {
        isActive: dto.isActive,
      },
      include: adminBoardInclude,
    });

    return serializeBoard(updatedBoard);
  }

  async updatePolicy(slug: string, dto: UpdateBoardPolicyDto) {
    const board = await this.findBoardOrThrow(slug);
    const nextPolicy = buildNextPolicyPayload(board, dto);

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

  private async findBoardOrThrow(slug: string) {
    const board = await this.prisma.board.findUnique({
      where: { slug },
      include: adminBoardInclude,
    });

    if (!board) {
      throw new NotFoundException(`board not found: ${slug}`);
    }

    return board;
  }

  private async ensureSlugAvailable(slug: string, boardId?: DatabaseId) {
    const existingBoard = await this.prisma.board.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (existingBoard && existingBoard.id !== boardId) {
      throw new ConflictException(`board slug already exists: ${slug}`);
    }
  }
}

function serializeBoard(board: AdminBoard) {
  return {
    id: serializeDatabaseId(board.id),
    slug: board.slug,
    name: board.name,
    isActive: board.isActive,
    sortOrder: board.sortOrder,
    identityMode: board.policy?.identityMode ?? IdentityMode.NICKNAME,
    readRule: board.policy?.readRule ?? AccessRule.PUBLIC,
    writeRule: board.policy?.writeRule ?? WriteAccessRule.VERIFIED_MEMBER,
    boardTopAd: board.policy?.boardTopAd ?? false,
    boardListMiddleAd: board.policy?.boardListMiddleAd ?? false,
    postTopAd: board.policy?.postTopAd ?? false,
    postBottomAd: board.policy?.postBottomAd ?? false,
  };
}

function buildRequiredPolicyPayload(dto: CreateBoardDto) {
  return {
    identityMode: dto.identityMode,
    readRule: dto.readRule,
    writeRule: dto.writeRule,
    boardTopAd: dto.boardTopAd,
    boardListMiddleAd: dto.boardListMiddleAd,
    postTopAd: dto.postTopAd,
    postBottomAd: dto.postBottomAd,
  };
}

function buildNextPolicyPayload(
  board: AdminBoard,
  dto: UpdateBoardDto | UpdateBoardPolicyDto,
) {
  return {
    identityMode: dto.identityMode ?? board.policy?.identityMode ?? IdentityMode.NICKNAME,
    readRule: dto.readRule ?? board.policy?.readRule ?? AccessRule.PUBLIC,
    writeRule: dto.writeRule ?? board.policy?.writeRule ?? WriteAccessRule.VERIFIED_MEMBER,
    boardTopAd: dto.boardTopAd ?? board.policy?.boardTopAd ?? false,
    boardListMiddleAd:
      dto.boardListMiddleAd ?? board.policy?.boardListMiddleAd ?? false,
    postTopAd: dto.postTopAd ?? board.policy?.postTopAd ?? false,
    postBottomAd: dto.postBottomAd ?? board.policy?.postBottomAd ?? false,
  };
}

function hasPolicyFields(dto: UpdateBoardDto) {
  return (
    dto.identityMode !== undefined ||
    dto.readRule !== undefined ||
    dto.writeRule !== undefined ||
    dto.boardTopAd !== undefined ||
    dto.boardListMiddleAd !== undefined ||
    dto.postTopAd !== undefined ||
    dto.postBottomAd !== undefined
  );
}

function throwIfSlugConflict(error: unknown, slug: string): asserts error is never {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  ) {
    throw new ConflictException(`board slug already exists: ${slug}`);
  }
}

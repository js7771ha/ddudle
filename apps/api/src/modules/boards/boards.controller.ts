import { Controller, Get, Param, Query } from '@nestjs/common';
import { BoardsService } from './boards.service';

@Controller('boards')
export class BoardsController {
  constructor(private readonly boardsService: BoardsService) {}

  @Get()
  findPublicBoards() {
    return this.boardsService.findPublicBoards();
  }

  @Get('all')
  findPublicBoardTree() {
    return this.boardsService.findPublicBoardTree();
  }

  @Get('*slug')
  findPublicBoardPage(
    @Param('slug') slugParam: string | string[],
    @Query('page') pageParam?: string,
  ) {
    return this.boardsService.findPublicBoardPage(
      normalizeSlugParam(slugParam),
      normalizePageParam(pageParam),
    );
  }
}

function normalizeSlugParam(slugParam: string | string[]) {
  if (Array.isArray(slugParam)) {
    return slugParam.join('/');
  }

  return slugParam;
}

function normalizePageParam(pageParam?: string) {
  const page = Number(pageParam ?? '1');

  if (!Number.isInteger(page) || page < 1) {
    return 1;
  }

  return page;
}

import { Controller, Get, Param } from '@nestjs/common';
import { BoardsService } from './boards.service';

@Controller('boards')
export class BoardsController {
  constructor(private readonly boardsService: BoardsService) {}

  @Get()
  findPublicBoards() {
    return this.boardsService.findPublicBoards();
  }

  @Get(':slug')
  findPublicBoardPage(@Param('slug') slug: string) {
    return this.boardsService.findPublicBoardPage(slug);
  }
}

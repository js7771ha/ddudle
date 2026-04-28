import { Injectable } from '@nestjs/common';
import { BoardsService } from '../boards/boards.service';

@Injectable()
export class AdsService {
  constructor(private readonly boardsService: BoardsService) {}

  async getBoardAdPolicy(boardSlug: string) {
    const board = await this.boardsService.findPublicBoardBySlug(boardSlug);

    return {
      boardSlug,
      boardTopAd: board.policy?.boardTopAd ?? false,
      boardListMiddleAd: board.policy?.boardListMiddleAd ?? false,
      postTopAd: board.policy?.postTopAd ?? false,
      postBottomAd: board.policy?.postBottomAd ?? false,
    };
  }
}

import { Injectable } from '@nestjs/common';
import { BoardsService } from '../boards/boards.service';

@Injectable()
export class AdsService {
  constructor(private readonly boardsService: BoardsService) {}

  async getBoardAdPolicy(boardSlug: string) {
    const board = await this.boardsService.findPublicBoardBySlug(boardSlug);

    return {
      boardSlug,
      showTopAd: board.policy?.showTopAd ?? false,
      showListMiddleAd: board.policy?.showListMiddleAd ?? false,
      showBottomAd: board.policy?.showBottomAd ?? false,
    };
  }
}

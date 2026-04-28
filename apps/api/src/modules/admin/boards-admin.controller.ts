import { Body, Controller, Get, Headers, Param, Patch, Post } from '@nestjs/common';
import { AdminAuthzService } from './admin-authz.service';
import { BoardsAdminService } from './boards-admin.service';
import { CreateBoardDto } from './dto/create-board.dto';
import { UpdateBoardDto } from './dto/update-board.dto';
import { UpdateBoardPolicyDto } from './dto/update-board-policy.dto';
import { UpdateBoardVisibilityDto } from './dto/update-board-visibility.dto';

@Controller('admin')
export class BoardsAdminController {
  constructor(
    private readonly adminAuthzService: AdminAuthzService,
    private readonly boardsAdminService: BoardsAdminService,
  ) {}

  @Get('boards')
  async listBoards(@Headers('cookie') cookieHeader: string | undefined) {
    await this.adminAuthzService.requirePermission(cookieHeader, 'board.manage');
    return this.boardsAdminService.listBoards();
  }

  @Get('boards/:slug')
  async getBoard(
    @Headers('cookie') cookieHeader: string | undefined,
    @Param('slug') slug: string,
  ) {
    await this.adminAuthzService.requirePermission(cookieHeader, 'board.manage');
    return {
      board: await this.boardsAdminService.findBoard(slug),
    };
  }

  @Post('boards')
  async createBoard(
    @Headers('cookie') cookieHeader: string | undefined,
    @Body() dto: CreateBoardDto,
  ) {
    await this.adminAuthzService.requirePermission(cookieHeader, 'board.manage');
    return {
      board: await this.boardsAdminService.createBoard(dto),
    };
  }

  @Patch('boards/:slug')
  async updateBoard(
    @Headers('cookie') cookieHeader: string | undefined,
    @Param('slug') slug: string,
    @Body() dto: UpdateBoardDto,
  ) {
    await this.adminAuthzService.requirePermission(cookieHeader, 'board.manage');
    return {
      board: await this.boardsAdminService.updateBoard(slug, dto),
    };
  }

  @Patch('boards/:slug/visibility')
  async updateBoardVisibility(
    @Headers('cookie') cookieHeader: string | undefined,
    @Param('slug') slug: string,
    @Body() dto: UpdateBoardVisibilityDto,
  ) {
    await this.adminAuthzService.requirePermission(cookieHeader, 'board.manage');
    return {
      board: await this.boardsAdminService.updateVisibility(slug, dto),
    };
  }

  @Patch('boards/:slug/policy')
  async updateBoardPolicy(
    @Headers('cookie') cookieHeader: string | undefined,
    @Param('slug') slug: string,
    @Body() dto: UpdateBoardPolicyDto,
  ) {
    await this.adminAuthzService.requirePermission(cookieHeader, 'board.manage');
    return {
      board: await this.boardsAdminService.updatePolicy(slug, dto),
    };
  }
}

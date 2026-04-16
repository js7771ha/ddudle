import { Body, Controller, Get, Headers, Param, Patch } from '@nestjs/common';
import { AdminAuthzService } from './admin-authz.service';
import { BoardsAdminService } from './boards-admin.service';
import { UpdateBoardPolicyDto } from './dto/update-board-policy.dto';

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

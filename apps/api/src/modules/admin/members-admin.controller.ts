import { Body, Controller, Get, Headers, Param, Patch } from '@nestjs/common';
import { AdminAuthzService } from './admin-authz.service';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';
import { MembersAdminService } from './members-admin.service';

@Controller('admin')
export class MembersAdminController {
  constructor(
    private readonly adminAuthzService: AdminAuthzService,
    private readonly membersAdminService: MembersAdminService,
  ) {}

  @Get('members')
  async listMembers(@Headers('cookie') cookieHeader: string | undefined) {
    await this.adminAuthzService.requirePermission(cookieHeader, 'member.manage');
    return this.membersAdminService.listMembers();
  }

  @Patch('members/:userId/status')
  async updateMemberStatus(
    @Headers('cookie') cookieHeader: string | undefined,
    @Param('userId') userId: string,
    @Body() dto: UpdateUserStatusDto,
  ) {
    await this.adminAuthzService.requirePermission(cookieHeader, 'member.manage');
    return {
      member: await this.membersAdminService.updateStatus(userId, dto.status),
    };
  }
}

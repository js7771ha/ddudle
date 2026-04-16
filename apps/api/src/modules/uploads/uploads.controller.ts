import { Body, Controller, Headers, Post } from '@nestjs/common';
import { AccessPolicyService } from '../boards/access-policy.service';
import { CreateUploadDto } from './dto/create-upload.dto';
import { UploadsService } from './uploads.service';

@Controller('uploads')
export class UploadsController {
  constructor(
    private readonly uploadsService: UploadsService,
    private readonly accessPolicyService: AccessPolicyService,
  ) {}

  @Post('presign')
  async createPresignedUpload(
    @Headers('x-user-id') userId: string | undefined,
    @Body() dto: CreateUploadDto,
  ) {
    const actorId = this.accessPolicyService.resolveActorId(userId);
    await this.accessPolicyService.assertVerifiedMember(actorId);

    return this.uploadsService.createPresignedUpload(actorId, dto);
  }
}

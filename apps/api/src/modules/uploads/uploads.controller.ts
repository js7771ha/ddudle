import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  Param,
  Post,
  Put,
  Req,
  Res,
} from '@nestjs/common';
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
    @Req() request: RequestLike,
    @Body() dto: CreateUploadDto,
  ) {
    const actorId = await this.accessPolicyService.resolveSessionActorId(userId, request);
    await this.accessPolicyService.assertVerifiedMember(actorId);

    return this.uploadsService.createPresignedUpload(actorId, dto);
  }

  @Put(':userId/:filename')
  async uploadObject(
    @Param('userId') ownerId: string,
    @Param('filename') filename: string,
    @Headers('x-user-id') userId: string | undefined,
    @Req() request: UploadRequestLike,
  ) {
    const actorId = await this.accessPolicyService.resolveSessionActorId(userId, request);
    await this.accessPolicyService.assertVerifiedMember(actorId);

    if (actorId !== ownerId) {
      throw new ForbiddenException('upload target does not match authenticated user');
    }

    await this.uploadsService.storeUploadedObject(
      `${ownerId}/${filename}`,
      request,
      request.headers?.['content-type'],
    );

    return { ok: true };
  }

  @Get(':userId/:filename')
  async getObject(
    @Param('userId') ownerId: string,
    @Param('filename') filename: string,
    @Res({ passthrough: true }) response: ResponseLike,
  ) {
    const object = await this.uploadsService.readUploadedObject(`${ownerId}/${filename}`);
    response.setHeader('Content-Type', object.contentType);
    response.send(object.buffer);
  }
}

type RequestLike = {
  headers?: {
    cookie?: string;
  };
};

type UploadRequestLike = RequestLike &
  AsyncIterable<Buffer | string> & {
    headers?: {
      cookie?: string;
      'content-type'?: string;
    };
  };

type ResponseLike = {
  send(body: Buffer): void;
  setHeader(name: string, value: string): void;
};

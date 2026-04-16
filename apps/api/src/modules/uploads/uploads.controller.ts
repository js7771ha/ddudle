import {
  Body,
  Controller,
  Get,
  Headers,
  NotFoundException,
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

  @Put('attachments/:filename')
  async uploadObject(
    @Param('filename') filename: string,
    @Headers('x-user-id') userId: string | undefined,
    @Req() request: UploadRequestLike,
  ) {
    const actorId = await this.accessPolicyService.resolveSessionActorId(userId, request);
    await this.accessPolicyService.assertVerifiedMember(actorId);

    await this.uploadsService.storeUploadedObject(
      `attachments/${filename}`,
      actorId,
      request,
      request.headers?.['content-type'],
    );

    return { ok: true };
  }

  @Get('*objectKey')
  async getObject(
    @Param('objectKey') objectKeyParam: string | string[],
    @Headers('x-user-id') userId: string | undefined,
    @Req() request: RequestLike,
    @Res({ passthrough: true }) response: ResponseLike,
  ) {
    const objectKey = normalizeObjectKeyParam(objectKeyParam);
    const [object, actorId] = await Promise.all([
      this.uploadsService.readUploadedObject(objectKey),
      this.accessPolicyService.resolveOptionalSessionActorId(userId, request),
    ]);

    if (actorId !== object.ownerId && !(await this.uploadsService.isPublicAttachment(objectKey))) {
      throw new NotFoundException('uploaded object not found');
    }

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

function normalizeObjectKeyParam(objectKeyParam: string | string[]) {
  if (Array.isArray(objectKeyParam)) {
    return objectKeyParam.join('/');
  }

  return objectKeyParam;
}

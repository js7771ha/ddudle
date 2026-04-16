import { BadRequestException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { CreateUploadDto } from './dto/create-upload.dto';

const allowedImageMimeTypes = new Set([
  'image/gif',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

@Injectable()
export class UploadsService {
  async createPresignedUpload(userId: string, dto: CreateUploadDto) {
    this.assertImage(dto.mimeType, dto.size);
    const baseUrl = this.getConfiguredBaseUrl();

    const extension = extname(dto.filename).toLowerCase();
    const objectKey = `${userId}/${randomUUID()}${extension || ''}`;

    return {
      objectKey,
      method: 'PUT',
      uploadUrl: `${baseUrl}/${objectKey}`,
      headers: {
        'content-type': dto.mimeType,
      },
      expiresInSeconds: 900,
    };
  }

  private assertImage(mimeType: string, size: number) {
    if (!allowedImageMimeTypes.has(mimeType)) {
      throw new BadRequestException('unsupported image mime type');
    }

    if (size > 10 * 1024 * 1024) {
      throw new BadRequestException('image upload exceeds 10MB limit');
    }
  }

  private getConfiguredBaseUrl() {
    const baseUrl = process.env.UPLOADS_PUT_BASE_URL?.trim();

    if (!baseUrl) {
      throw new InternalServerErrorException('upload storage is not configured');
    }

    return baseUrl.replace(/\/+$/, '');
  }
}

import { BadRequestException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { CreateUploadDto } from './dto/create-upload.dto';

const allowedImageTypes = new Map<string, Set<string>>([
  ['image/gif', new Set(['.gif'])],
  ['image/jpeg', new Set(['.jpg', '.jpeg'])],
  ['image/png', new Set(['.png'])],
  ['image/webp', new Set(['.webp'])],
]);

@Injectable()
export class UploadsService {
  async createPresignedUpload(userId: string, dto: CreateUploadDto) {
    const extension = this.assertImage(dto.filename, dto.mimeType, dto.size);
    const baseUrl = this.getConfiguredBaseUrl();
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

  private assertImage(filename: string, mimeType: string, size: number) {
    const allowedExtensions = allowedImageTypes.get(mimeType);
    if (!allowedExtensions) {
      throw new BadRequestException('unsupported image mime type');
    }

    const extension = extname(filename).toLowerCase();
    if (!extension || !allowedExtensions.has(extension)) {
      throw new BadRequestException('unsupported image file extension');
    }

    if (size > 10 * 1024 * 1024) {
      throw new BadRequestException('image upload exceeds 10MB limit');
    }

    return extension;
  }

  private getConfiguredBaseUrl() {
    const baseUrl = process.env.UPLOADS_PUT_BASE_URL?.trim();

    if (!baseUrl) {
      throw new InternalServerErrorException('upload storage is not configured');
    }

    return baseUrl.replace(/\/+$/, '');
  }
}

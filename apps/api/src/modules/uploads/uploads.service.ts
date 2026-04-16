import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, extname } from 'node:path';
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
    const baseUrl = this.getUploadBaseUrl();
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

  async storeUploadedObject(
    objectKey: string,
    body: AsyncIterable<Buffer | string>,
    contentType: string | undefined,
  ) {
    this.assertObjectKey(objectKey);
    const filePath = this.getStoragePath(objectKey);
    const normalizedContentType = this.normalizeStoredContentType(objectKey, contentType);
    const chunks: Buffer[] = [];

    for await (const chunk of body) {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
    }

    const buffer = Buffer.concat(chunks);
    if (buffer.length === 0) {
      throw new BadRequestException('upload body is empty');
    }

    await mkdir(dirname(filePath), { recursive: true });
    await writeFile(filePath, buffer);
    await writeFile(`${filePath}.metadata.json`, JSON.stringify({ contentType: normalizedContentType }));
  }

  async readUploadedObject(objectKey: string) {
    this.assertObjectKey(objectKey);
    const filePath = this.getStoragePath(objectKey);

    try {
      const [buffer, metadata] = await Promise.all([
        readFile(filePath),
        readFile(`${filePath}.metadata.json`, 'utf8').catch(() => ''),
      ]);

      return {
        buffer,
        contentType: this.readStoredContentType(objectKey, metadata),
      };
    } catch {
      throw new NotFoundException('uploaded object not found');
    }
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

  private getUploadBaseUrl() {
    return (process.env.UPLOADS_PUT_BASE_URL?.trim() || '/uploads').replace(/\/+$/, '');
  }

  private normalizeStoredContentType(objectKey: string, contentType: string | undefined) {
    const extension = extname(objectKey).toLowerCase();
    const fallback = extensionToMimeType.get(extension);
    if (!contentType) {
      return fallback ?? 'application/octet-stream';
    }

    if (!allowedImageTypes.has(contentType)) {
      throw new BadRequestException('unsupported image mime type');
    }

    return contentType;
  }

  private readStoredContentType(objectKey: string, metadata: string) {
    if (metadata) {
      try {
        const parsed = JSON.parse(metadata) as { contentType?: string };
        if (parsed.contentType) {
          return parsed.contentType;
        }
      } catch {
        // Ignore invalid metadata and fall back to extension-based detection.
      }
    }

    return extensionToMimeType.get(extname(objectKey).toLowerCase()) ?? 'application/octet-stream';
  }

  private getStoragePath(objectKey: string) {
    return `${this.getStorageRootDir().replace(/\/+$/, '')}/${objectKey}`;
  }

  private getStorageRootDir() {
    return process.env.UPLOADS_STORAGE_DIR?.trim() || '/tmp/ddudle-uploads';
  }

  private assertObjectKey(objectKey: string) {
    if (!/^[A-Za-z0-9/_-]+\.(gif|jpe?g|png|webp)$/i.test(objectKey) || objectKey.includes('..')) {
      throw new BadRequestException('invalid upload object key');
    }
  }
}

const extensionToMimeType = new Map<string, string>([
  ['.gif', 'image/gif'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.png', 'image/png'],
  ['.webp', 'image/webp'],
]);

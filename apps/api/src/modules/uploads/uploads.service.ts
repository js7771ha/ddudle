import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { access, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, extname } from 'node:path';
import { PrismaService } from '../../prisma/prisma.service';
import {
  DatabaseId,
  parseOptionalDatabaseId,
  stringifyDatabaseId,
} from '../../prisma/prisma-id';
import { CreateUploadDto } from './dto/create-upload.dto';

const allowedImageTypes = new Map<string, Set<string>>([
  ['image/gif', new Set(['.gif'])],
  ['image/jpeg', new Set(['.jpg', '.jpeg'])],
  ['image/png', new Set(['.png'])],
  ['image/webp', new Set(['.webp'])],
]);

@Injectable()
export class UploadsService {
  constructor(private readonly prisma: PrismaService) {}

  async createPresignedUpload(_userId: DatabaseId, dto: CreateUploadDto) {
    const extension = this.assertImage(dto.filename, dto.mimeType, dto.size);
    const baseUrl = this.getUploadBaseUrl();
    const objectKey = `attachments/${randomUUID()}${extension || ''}`;
    const grant = {
      ownerId: stringifyDatabaseId(_userId),
      contentType: dto.mimeType,
      maxBytes: dto.size,
      expiresAt: new Date(Date.now() + 900 * 1000).toISOString(),
    } satisfies StoredUploadGrant;
    await this.writeUploadGrant(objectKey, grant);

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
    ownerId: DatabaseId,
    body: AsyncIterable<Buffer | string>,
    contentType: string | undefined,
  ) {
    this.assertObjectKey(objectKey);
    const filePath = this.getStoragePath(objectKey);
    const grant = await this.readUploadGrant(objectKey);

    if (!grant) {
      throw new NotFoundException('upload grant not found');
    }

    if (grant.ownerId !== stringifyDatabaseId(ownerId)) {
      throw new NotFoundException('upload grant not found');
    }

    if (new Date(grant.expiresAt).getTime() <= Date.now()) {
      throw new NotFoundException('upload grant expired');
    }

    const normalizedContentType = this.normalizeStoredContentType(objectKey, contentType);
    if (grant.contentType !== normalizedContentType) {
      throw new BadRequestException('upload content type does not match grant');
    }

    try {
      await access(filePath);
      throw new ConflictException('uploaded object already exists');
    } catch (error) {
      if (!(error instanceof ConflictException)) {
        // File does not exist yet, continue.
      } else {
        throw error;
      }
    }

    const chunks: Buffer[] = [];

    for await (const chunk of body) {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
    }

    const buffer = Buffer.concat(chunks);
    if (buffer.length === 0) {
      throw new BadRequestException('upload body is empty');
    }

    if (buffer.length > grant.maxBytes) {
      throw new BadRequestException('upload body exceeds granted size');
    }

    await mkdir(dirname(filePath), { recursive: true });
    await writeFile(filePath, buffer);
    await writeFile(
      `${filePath}.metadata.json`,
      JSON.stringify({
        contentType: normalizedContentType,
      ownerId: stringifyDatabaseId(ownerId),
      } satisfies StoredUploadMetadata),
    );
    await this.consumeUploadGrant(objectKey);
  }

  async readUploadedObject(objectKey: string) {
    this.assertObjectKey(objectKey);
    const filePath = this.getStoragePath(objectKey);

    try {
      const [buffer, metadata] = await Promise.all([
        readFile(filePath),
        readFile(`${filePath}.metadata.json`, 'utf8').catch(() => ''),
      ]);
      const storedMetadata = this.readStoredMetadata(metadata);

      return {
        buffer,
        contentType: storedMetadata.contentType
          ? this.normalizeStoredContentType(objectKey, storedMetadata.contentType)
          : this.readStoredContentType(objectKey, metadata),
        ownerId: parseOptionalDatabaseId(storedMetadata.ownerId, 'ownerId'),
      };
    } catch {
      throw new NotFoundException('uploaded object not found');
    }
  }

  async isPublicAttachment(objectKey: string) {
    this.assertObjectKey(objectKey);
    const [postRows, commentRows] = await Promise.all([
      this.prisma.$queryRaw<Array<{ id: bigint }>>(Prisma.sql`
        SELECT p.id
        FROM \`Post\` p
        INNER JOIN \`Board\` b
          ON b.id = p.boardId
         AND b.isActive = true
        INNER JOIN \`BoardPolicy\` bp
          ON bp.boardId = b.id
         AND bp.readRule = 'PUBLIC'
        WHERE p.imageObjectKeys IS NOT NULL
          AND JSON_CONTAINS(p.imageObjectKeys, JSON_ARRAY(${objectKey}))
        LIMIT 1
      `),
      this.prisma.$queryRaw<Array<{ id: bigint }>>(Prisma.sql`
        SELECT c.id
        FROM \`Comment\` c
        INNER JOIN \`Post\` p
          ON p.id = c.postId
        INNER JOIN \`Board\` b
          ON b.id = p.boardId
         AND b.isActive = true
        INNER JOIN \`BoardPolicy\` bp
          ON bp.boardId = b.id
         AND bp.readRule = 'PUBLIC'
        WHERE c.imageObjectKeys IS NOT NULL
          AND JSON_CONTAINS(c.imageObjectKeys, JSON_ARRAY(${objectKey}))
        LIMIT 1
      `),
    ]);

    return postRows.length > 0 || commentRows.length > 0;
  }

  async assertOwnedAttachments(ownerId: DatabaseId, objectKeys: string[] | undefined) {
    if (!objectKeys || objectKeys.length === 0) {
      return;
    }

    await Promise.all(objectKeys.map((objectKey) => this.assertOwnedAttachment(ownerId, objectKey)));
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
    const parsed = this.readStoredMetadata(metadata);
    if (parsed.contentType) {
      return parsed.contentType;
    }

    return extensionToMimeType.get(extname(objectKey).toLowerCase()) ?? 'application/octet-stream';
  }

  private readStoredMetadata(metadata: string): StoredUploadMetadata {
    if (!metadata) {
      return {};
    }

    try {
      return JSON.parse(metadata) as StoredUploadMetadata;
    } catch {
      return {};
    }
  }

  private getStoragePath(objectKey: string) {
    return `${this.getStorageRootDir().replace(/\/+$/, '')}/${objectKey}`;
  }

  private getGrantPath(objectKey: string) {
    return `${this.getStorageRootDir().replace(/\/+$/, '')}/.grants/${objectKey}.json`;
  }

  private getStorageRootDir() {
    return process.env.UPLOADS_STORAGE_DIR?.trim() || '/tmp/ddudle-uploads';
  }

  private assertObjectKey(objectKey: string) {
    if (!/^[A-Za-z0-9/_-]+\.(gif|jpe?g|png|webp)$/i.test(objectKey) || objectKey.includes('..')) {
      throw new BadRequestException('invalid upload object key');
    }
  }

  private async assertOwnedAttachment(ownerId: DatabaseId, objectKey: string) {
    this.assertObjectKey(objectKey);
    const filePath = this.getStoragePath(objectKey);

    try {
      const metadata = await Promise.all([
        access(filePath),
        readFile(`${filePath}.metadata.json`, 'utf8').catch(() => ''),
      ]);
      const storedMetadata = this.readStoredMetadata(metadata[1]);

      if (storedMetadata.ownerId !== stringifyDatabaseId(ownerId)) {
        throw new NotFoundException('uploaded object not found');
      }
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      throw new NotFoundException('uploaded object not found');
    }
  }

  private async writeUploadGrant(objectKey: string, grant: StoredUploadGrant) {
    const grantPath = this.getGrantPath(objectKey);
    await mkdir(dirname(grantPath), { recursive: true });
    await writeFile(grantPath, JSON.stringify(grant));
  }

  private async readUploadGrant(objectKey: string) {
    try {
      const raw = await readFile(this.getGrantPath(objectKey), 'utf8');
      return JSON.parse(raw) as StoredUploadGrant;
    } catch {
      return null;
    }
  }

  private async consumeUploadGrant(objectKey: string) {
    const grantPath = this.getGrantPath(objectKey);
    try {
      await rename(grantPath, `${grantPath}.used`);
    } catch {
      // Best-effort cleanup; subsequent overwrites are still blocked by file existence.
    }
  }
}

type StoredUploadMetadata = {
  contentType?: string;
  ownerId?: string;
};

type StoredUploadGrant = {
  ownerId: string;
  contentType: string;
  maxBytes: number;
  expiresAt: string;
};

const extensionToMimeType = new Map<string, string>([
  ['.gif', 'image/gif'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.png', 'image/png'],
  ['.webp', 'image/webp'],
]);

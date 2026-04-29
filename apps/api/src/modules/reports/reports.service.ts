import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  DatabaseId,
  parseDatabaseId,
  serializeBigIntIds,
} from '../../prisma/prisma-id';
import { AccessPolicyService } from '../boards/access-policy.service';
import { CreateReportDto } from './dto/create-report.dto';

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accessPolicyService: AccessPolicyService,
  ) {}

  async create(userId: DatabaseId, dto: CreateReportDto) {
    const targetId = parseDatabaseId(dto.targetId, 'targetId');
    await this.accessPolicyService.assertVerifiedMember(userId);
    await this.assertTargetExists(dto.targetType, targetId);

    const report = await this.prisma.report.create({
      data: {
        reporterId: userId,
        targetType: dto.targetType,
        targetId,
        reason: dto.reason,
      },
    });

    return serializeBigIntIds(report);
  }

  async listOpen() {
    const reports = await this.prisma.report.findMany({
      where: {
        status: 'OPEN',
      },
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        id: true,
        targetType: true,
        targetId: true,
        reason: true,
        status: true,
        createdAt: true,
      },
    });

    return serializeBigIntIds(reports);
  }

  private async assertTargetExists(targetType: CreateReportDto['targetType'], targetId: DatabaseId) {
    if (targetType === 'POST') {
      const post = await this.prisma.post.findUnique({
        where: { id: targetId },
        select: { id: true },
      });

      if (!post) {
        throw new NotFoundException(`post not found: ${targetId}`);
      }

      return;
    }

    if (targetType === 'COMMENT') {
      const comment = await this.prisma.comment.findUnique({
        where: { id: targetId },
        select: { id: true },
      });

      if (!comment) {
        throw new NotFoundException(`comment not found: ${targetId}`);
      }

      return;
    }

    const user = await this.prisma.user.findUnique({
      where: { id: targetId },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException(`user not found: ${targetId}`);
    }
  }
}

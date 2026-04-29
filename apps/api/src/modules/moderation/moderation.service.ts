import { Injectable } from '@nestjs/common';
import { ModerationType, ReportTarget } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { DatabaseId, serializeBigIntIds } from '../../prisma/prisma-id';

type CreateModerationActionInput = {
  actorId: DatabaseId;
  actionType: ModerationType;
  targetType: ReportTarget;
  targetId: DatabaseId;
  note: string;
  reportId?: DatabaseId;
};

@Injectable()
export class ModerationService {
  constructor(private readonly prisma: PrismaService) {}

  async createAction(input: CreateModerationActionInput) {
    const action = await this.prisma.moderationAction.create({
      data: input,
    });

    return serializeBigIntIds(action);
  }
}

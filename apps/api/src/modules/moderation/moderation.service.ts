import { Injectable } from '@nestjs/common';
import { ModerationType, ReportTarget } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

type CreateModerationActionInput = {
  actorId: string;
  actionType: ModerationType;
  targetType: ReportTarget;
  targetId: string;
  note: string;
  reportId?: string;
};

@Injectable()
export class ModerationService {
  constructor(private readonly prisma: PrismaService) {}

  createAction(input: CreateModerationActionInput) {
    return this.prisma.moderationAction.create({
      data: input,
    });
  }
}

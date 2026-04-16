import { Body, Controller, Headers, Param, Post } from '@nestjs/common';
import { AccessPolicyService } from '../boards/access-policy.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import { CommentsService } from './comments.service';

@Controller('posts')
export class CommentsController {
  constructor(
    private readonly commentsService: CommentsService,
    private readonly accessPolicyService: AccessPolicyService,
  ) {}

  @Post(':postId/comments')
  create(
    @Param('postId') postId: string,
    @Headers('x-user-id') userId: string | undefined,
    @Body() dto: CreateCommentDto,
  ) {
    return this.commentsService.create(
      postId,
      this.accessPolicyService.resolveActorId(userId),
      dto,
    );
  }
}

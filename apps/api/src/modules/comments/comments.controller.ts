import { Body, Controller, Headers, Param, Post, UnauthorizedException } from '@nestjs/common';
import { CreateCommentDto } from './dto/create-comment.dto';
import { CommentsService } from './comments.service';

@Controller('posts')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Post(':postId/comments')
  create(
    @Param('postId') postId: string,
    @Headers('x-user-id') userId: string | undefined,
    @Body() dto: CreateCommentDto,
  ) {
    if (!userId?.trim()) {
      throw new UnauthorizedException('authentication required');
    }

    return this.commentsService.create(postId, userId.trim(), dto);
  }
}

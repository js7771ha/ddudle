import { Body, Controller, Headers, Param, Post } from '@nestjs/common';
import { AccessPolicyService } from '../boards/access-policy.service';
import { CreatePostDto } from './dto/create-post.dto';
import { PostsService } from './posts.service';

@Controller('boards')
export class PostsController {
  constructor(
    private readonly postsService: PostsService,
    private readonly accessPolicyService: AccessPolicyService,
  ) {}

  @Post(':slug/posts')
  create(
    @Param('slug') boardSlug: string,
    @Headers('x-user-id') userId: string | undefined,
    @Body() dto: CreatePostDto,
  ) {
    return this.postsService.create(
      boardSlug,
      this.accessPolicyService.resolveActorId(userId),
      dto,
    );
  }
}

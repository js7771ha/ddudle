import { Body, Controller, Get, Headers, Param, Post, Req } from '@nestjs/common';
import { AccessPolicyService } from '../boards/access-policy.service';
import { CreatePostDto } from './dto/create-post.dto';
import { PostsService } from './posts.service';

@Controller()
export class PostsController {
  constructor(
    private readonly postsService: PostsService,
    private readonly accessPolicyService: AccessPolicyService,
  ) {}

  @Get('posts/:postId')
  findPublicPost(@Param('postId') postId: string) {
    return this.postsService.findPublicPost(postId);
  }

  @Post('boards/:slug/posts')
  async create(
    @Param('slug') boardSlug: string,
    @Headers('x-user-id') userId: string | undefined,
    @Req() request: RequestLike,
    @Body() dto: CreatePostDto,
  ) {
    return this.postsService.create(
      boardSlug,
      await this.accessPolicyService.resolveSessionActorId(userId, request),
      dto,
    );
  }
}

type RequestLike = {
  headers?: {
    cookie?: string;
  };
};

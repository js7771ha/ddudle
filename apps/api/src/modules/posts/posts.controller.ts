import { Body, Controller, Headers, Param, Post, UnauthorizedException } from '@nestjs/common';
import { CreatePostDto } from './dto/create-post.dto';
import { PostsService } from './posts.service';

@Controller('boards')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Post(':slug/posts')
  create(
    @Param('slug') boardSlug: string,
    @Headers('x-user-id') userId: string | undefined,
    @Body() dto: CreatePostDto,
  ) {
    if (!userId?.trim()) {
      throw new UnauthorizedException('authentication required');
    }

    return this.postsService.create(boardSlug, userId.trim(), dto);
  }
}

import {
  Body,
  Controller,
  Get,
  Headers,
  Post,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { clearSessionCookie, createSessionCookie } from './session';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: ResponseLike,
  ) {
    const user = await this.authService.login(dto);
    response.setHeader('Set-Cookie', createSessionCookie(user.id));
    return user;
  }

  @Get('me')
  async me(@Headers('cookie') cookieHeader: string | undefined) {
    const user = await this.authService.getSessionUser(cookieHeader);
    if (!user) {
      throw new UnauthorizedException('authentication required');
    }

    return user;
  }

  @Post('verify-email')
  async verifyEmail(
    @Headers('cookie') cookieHeader: string | undefined,
    @Res({ passthrough: true }) response: ResponseLike,
  ) {
    const user = await this.authService.verifyEmail(cookieHeader);
    response.setHeader('Set-Cookie', createSessionCookie(user.id));
    return user;
  }

  @Post('logout')
  logout(@Res({ passthrough: true }) response: ResponseLike) {
    response.setHeader('Set-Cookie', clearSessionCookie());
    return { ok: true };
  }
}

type ResponseLike = {
  setHeader(name: string, value: string): void;
};

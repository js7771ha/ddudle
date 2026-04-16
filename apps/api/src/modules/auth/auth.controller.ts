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
import { VerifyEmailDto } from './dto/verify-email.dto';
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
    response.setHeader('Set-Cookie', createSessionCookie(user.sessionToken));
    return user.user;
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
    @Body() dto: VerifyEmailDto,
  ) {
    return this.authService.verifyEmail(cookieHeader, dto.token);
  }

  @Post('logout')
  async logout(
    @Headers('cookie') cookieHeader: string | undefined,
    @Res({ passthrough: true }) response: ResponseLike,
  ) {
    await this.authService.logout(cookieHeader);
    response.setHeader('Set-Cookie', clearSessionCookie());
    return { ok: true };
  }
}

type ResponseLike = {
  setHeader(name: string, value: string): void;
};

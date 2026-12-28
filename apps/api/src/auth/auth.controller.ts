import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  loginSchema,
  registerSchema,
  type LoginInput,
  type RegisterInput,
  type User as UserDto,
} from '@pitch-in/shared';
import type { Request, Response } from 'express';
import type { Env } from '../config/env.js';
import type { User } from '../users/user.entity.js';
import { AuthGuard, CurrentUser } from './auth.guard.js';
import { AuthService } from './auth.service.js';
import {
  readSessionToken,
  SESSION_COOKIE,
  sessionCookieOptions,
} from './session-cookie.js';

@Controller('auth')
export class AuthController {
  private readonly secureCookies: boolean;

  constructor(
    private readonly auth: AuthService,
    config: ConfigService<Env, true>,
  ) {
    this.secureCookies =
      config.get('NODE_ENV', { infer: true }) === 'production';
  }

  @Post('register')
  async register(
    @Body({ schema: registerSchema }) body: RegisterInput,
    @Res({ passthrough: true }) res: Response,
  ): Promise<UserDto> {
    const user = await this.auth.register(body);
    await this.startSession(user, res);
    return user.toDto();
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body({ schema: loginSchema }) body: LoginInput,
    @Res({ passthrough: true }) res: Response,
  ): Promise<UserDto> {
    const user = await this.auth.login(body);
    await this.startSession(user, res);
    return user.toDto();
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    const token = readSessionToken(req);
    if (token) {
      await this.auth.deleteSession(token);
    }
    res.clearCookie(SESSION_COOKIE, sessionCookieOptions(this.secureCookies));
  }

  @Get('me')
  @UseGuards(AuthGuard)
  me(@CurrentUser() user: User): UserDto {
    return user.toDto();
  }

  private async startSession(user: User, res: Response): Promise<void> {
    const { token, expiresAt } = await this.auth.createSession(user);
    res.cookie(SESSION_COOKIE, token, {
      ...sessionCookieOptions(this.secureCookies),
      expires: expiresAt,
    });
  }
}

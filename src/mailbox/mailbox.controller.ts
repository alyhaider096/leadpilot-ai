import { Controller, Get, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { AuthRequest } from '../auth/auth.types';
import { MailboxService } from './mailbox.service';

@Controller('api/mailbox')
export class MailboxController {
  constructor(private readonly mailbox: MailboxService) {}

  @Get('status')
  @UseGuards(AuthGuard)
  status(@Req() request: AuthRequest) {
    return this.mailbox.status(request.auth.organizationId);
  }

  @Post('google/start')
  @UseGuards(AuthGuard)
  start(@Req() request: AuthRequest) {
    return this.mailbox.start(request.auth.organizationId, request.auth.userId);
  }

  @Post('zoho/start')
  @UseGuards(AuthGuard)
  startZoho(@Req() request: AuthRequest) {
    return this.mailbox.startZoho(request.auth.organizationId, request.auth.userId);
  }

  @Post('disconnect')
  @UseGuards(AuthGuard)
  disconnect(@Req() request: AuthRequest) {
    return this.mailbox.disconnect(request.auth.organizationId);
  }

  @Get('google/callback')
  async callback(@Query('code') code: string | undefined, @Query('state') state: string | undefined, @Query('error') error: string | undefined, @Res() response: Response) {
    const base = process.env.FRONTEND_URL || 'http://127.0.0.1:3101';
    try {
      await this.mailbox.callback(code, state, error);
      response.redirect(303, new URL('/settings?mailbox=connected', base).toString());
    } catch {
      response.redirect(303, new URL('/settings?mailbox=error', base).toString());
    }
  }

  @Get('zoho/callback')
  async callbackZoho(@Query('code') code: string | undefined, @Query('state') state: string | undefined, @Query('error') error: string | undefined, @Res() response: Response) {
    const base = process.env.FRONTEND_URL || 'http://127.0.0.1:3101';
    try {
      await this.mailbox.callbackZoho(code, state, error);
      response.redirect(303, new URL('/settings?mailbox=connected', base).toString());
    } catch {
      response.redirect(303, new URL('/settings?mailbox=error', base).toString());
    }
  }
}

import { BadRequestException, Body, Controller, Get, Headers, Post, Req, UnauthorizedException, UseGuards } from "@nestjs/common";
import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { AuthGuard } from "../auth/auth.guard";
import { AuthRequest } from "../auth/auth.types";
import { replyMode, ZohoRepliesService } from "./zoho-replies.service";

@Controller("api/mailbox/replies")
export class ZohoRepliesController {
  constructor(private readonly replies: ZohoRepliesService) {}

  @Get() @UseGuards(AuthGuard)
  status(@Req() request: AuthRequest) {
    return this.replies.status(request.auth.organizationId);
  }

  @Post("mode") @UseGuards(AuthGuard)
  setMode(@Req() request: AuthRequest, @Body() body: unknown) {
    const input = z.object({ mode: replyMode }).safeParse(body);
    if (!input.success) throw new BadRequestException("Choose a reply mode.");
    return this.replies.setMode(request.auth.organizationId, input.data.mode);
  }

  @Post("sync") @UseGuards(AuthGuard)
  sync(@Req() request: AuthRequest) {
    return this.replies.sync(request.auth.organizationId);
  }

  @Post("draft") @UseGuards(AuthGuard)
  draft(@Req() request: AuthRequest, @Body() body: unknown) {
    const input = z.object({ leadId: z.string().min(1).max(64), messageId: z.string().regex(/^\d{1,30}$/) }).safeParse(body);
    if (!input.success) throw new BadRequestException("Select an imported reply.");
    return this.replies.draft(request.auth.organizationId, input.data.leadId, input.data.messageId);
  }

  @Post("send") @UseGuards(AuthGuard)
  send(@Req() request: AuthRequest, @Body() body: unknown) {
    const input = z.object({ leadId: z.string().min(1).max(64), messageId: z.string().regex(/^\d{1,30}$/),
      text: z.string().min(10).max(850), confirm: z.literal(true) }).safeParse(body);
    if (!input.success) throw new BadRequestException("Confirm the saved reply before sending.");
    return this.replies.sendReviewed(request.auth.organizationId, input.data.leadId, input.data.messageId, input.data.text);
  }

  @Post("scheduled-sync")
  scheduled(@Headers("authorization") authorization?: string) {
    const key = process.env.N8N_MAILBOX_SYNC_TOKEN;
    const organizationId = process.env.N8N_MAILBOX_ORGANIZATION_ID;
    if (!key || key.length < 32 || !organizationId || !authorization) throw new UnauthorizedException();
    const digest = (value: string) => createHash("sha256").update(value).digest();
    if (!timingSafeEqual(digest(authorization), digest("Bearer " + key))) throw new UnauthorizedException();
    return this.replies.sync(organizationId, true);
  }
}

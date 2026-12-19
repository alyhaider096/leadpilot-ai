import { Controller, Param, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { AuthRequest } from '../auth/auth.types';
import { OutreachService } from './outreach.service';

@Controller('api/outreach')
@UseGuards(AuthGuard)
export class OutreachController {
  constructor(private readonly outreach: OutreachService) {}
  @Post('leads/:id/draft')
  draft(@Req() request: AuthRequest, @Param('id') id: string) {
    return this.outreach.draft(request.auth.organizationId, id);
  }
}

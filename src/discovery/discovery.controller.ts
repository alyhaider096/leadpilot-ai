import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { AuthRequest } from '../auth/auth.types';
import { DiscoverySearchDto } from './discovery.dto';
import { DiscoveryService } from './discovery.service';

@Controller('api/discovery')
@UseGuards(AuthGuard)
export class DiscoveryController {
  constructor(private readonly discovery: DiscoveryService) {}
  @Post('search')
  search(@Req() request: AuthRequest, @Body() input: DiscoverySearchDto) {
    return this.discovery.search(request.auth.organizationId, input);
  }
}

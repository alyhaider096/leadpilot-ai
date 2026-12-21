import { ProviderKeysService } from './provider-keys.service';
import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { AuthRequest } from '../auth/auth.types';
import { DiscoveryResearchDto, DiscoverySearchDto, LocalDiscoveryDto, TavilyDiscoveryDto } from './discovery.dto';
import { DiscoveryService } from './discovery.service';

@Controller('api/discovery')
@UseGuards(AuthGuard)
export class DiscoveryController {
  constructor(private readonly discovery: DiscoveryService, private readonly keys: ProviderKeysService) {}
  @Get('providers')
  providers(@Req() request: AuthRequest) { return this.keys.status(request.auth.organizationId); }
  @Post('search')
  search(@Req() request: AuthRequest, @Body() input: DiscoverySearchDto) {
    return this.discovery.search(request.auth.organizationId, input);
  }
  @Post('local')
  searchLocal(@Req() request: AuthRequest, @Body() input: LocalDiscoveryDto) {
    return this.discovery.searchLocal(request.auth.organizationId, input);
  }
  @Post('tavily')
  findCompanies(@Req() request: AuthRequest, @Body() input: TavilyDiscoveryDto) {
    return this.discovery.findCompanies(request.auth.organizationId, input);
  }
  @Post('research')
  research(@Req() request: AuthRequest, @Body() input: DiscoveryResearchDto) {
    return this.discovery.research(request.auth.organizationId, input);
  }
}

import { Body, Controller, Get, Put, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { AuthRequest } from '../auth/auth.types';
import { BusinessProfileService } from './business-profile.service';
import { ProfileDto } from './profile.dto';

@Controller('api/business-profile')
@UseGuards(AuthGuard)
export class BusinessProfileController {
  constructor(private readonly profiles: BusinessProfileService) {}

  @Get()
  get(@Req() request: AuthRequest) {
    return this.profiles.get(request.auth.organizationId);
  }

  @Put()
  save(@Req() request: AuthRequest, @Body() input: ProfileDto) {
    return this.profiles.save(request.auth.organizationId, input);
  }
}

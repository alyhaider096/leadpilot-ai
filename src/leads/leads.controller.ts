import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { AuthRequest } from '../auth/auth.types';
import { CreateLeadDto, UpdateLeadDto } from './leads.dto';
import { LeadsService } from './leads.service';

@Controller('api/leads')
@UseGuards(AuthGuard)
export class LeadsController {
  constructor(private readonly leads: LeadsService) {}

  @Get()
  list(@Req() request: AuthRequest, @Query('status') status?: string) {
    return this.leads.list(request.auth.organizationId, status);
  }

  @Get(':id')
  get(@Req() request: AuthRequest, @Param('id') id: string) {
    return this.leads.get(request.auth.organizationId, id);
  }

  @Post()
  create(@Req() request: AuthRequest, @Body() input: CreateLeadDto) {
    return this.leads.create(request.auth.organizationId, input);
  }

  @Patch(':id')
  update(
    @Req() request: AuthRequest,
    @Param('id') id: string,
    @Body() input: UpdateLeadDto,
  ) {
    return this.leads.update(request.auth.organizationId, id, input);
  }
}

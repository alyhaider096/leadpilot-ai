import { BadRequestException, Body, Controller, Put, Req, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { AuthGuard } from '../auth/auth.guard';
import { AuthRequest } from '../auth/auth.types';
import { providerNames, ProviderKeysService } from './provider-keys.service';

const requestSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('save'), provider: z.enum(providerNames), apiKey: z.string().trim().min(8).max(1024).regex(/^[!-~]+$/), model: z.string().trim().min(1).max(120).regex(/^[a-zA-Z0-9_.:-]+$/).optional() }),
  z.object({ action: z.literal('remove'), provider: z.enum(providerNames) }),
]);

@Controller('api/provider-keys')
@UseGuards(AuthGuard)
export class ProviderKeysController {
  constructor(private readonly keys: ProviderKeysService) {}

  @Put()
  async update(@Req() request: AuthRequest, @Body() body: unknown) {
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException('Check the provider, API key and model ID.');
    const { organizationId } = request.auth;
    const input = parsed.data;
    return input.action === 'save'
      ? this.keys.save(organizationId, input.provider, input.apiKey, input.model)
      : this.keys.remove(organizationId, input.provider);
  }
}

import { Controller, Get } from '@nestjs/common';
import { AGENT_PROFILES } from './agent-profiles';

@Controller('api/agents')
export class AgentsController {
  @Get('profiles')
  profiles() {
    return AGENT_PROFILES;
  }
}

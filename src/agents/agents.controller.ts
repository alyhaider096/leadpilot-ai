import { BadRequestException, Body, Controller, ForbiddenException, Get, Post } from '@nestjs/common';
import { AGENT_PROFILES } from './agent-profiles';
import { LocalModelService } from './local-model.service';
import { QualificationAgent, qualificationInputSchema } from './qualification.agent';

@Controller('api/agents')
export class AgentsController {
  constructor(
    private readonly localModel: LocalModelService,
    private readonly qualification: QualificationAgent,
  ) {}

  @Get('profiles')
  profiles() {
    return AGENT_PROFILES;
  }

  @Get('local-model')
  async localModelStatus() {
    const [chat, embedding] = await Promise.all([
      this.localModel.status(process.env.OLLAMA_MODEL_4B || 'qwen3:4b-instruct'),
      this.localModel.status(process.env.OLLAMA_EMBED_MODEL || 'nomic-embed-text'),
    ]);
    return { chat, embedding };
  }

  @Post('qualify')
  async qualify(@Body() body: unknown) {
    if (process.env.NODE_ENV === 'production') {
      throw new ForbiddenException('Agent preview requires authentication before production use.');
    }
    const parsed = qualificationInputSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        message: 'Invalid qualification input',
        issues: parsed.error.issues.map(({ path, message }) => ({ path, message })),
      });
    }
    return this.qualification.run(parsed.data);
  }
}

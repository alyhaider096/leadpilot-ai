import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { z } from 'zod';
import type { AgentProfile } from './agent-profiles';

const tagsSchema = z.object({
  models: z.array(z.object({ name: z.string() })).default([]),
});
const generateResponseSchema = z.object({ response: z.string() });

@Injectable()
export class LocalModelService {
  private get baseUrl() {
    return process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
  }

  async status(modelName: string) {
    try {
      const response = await fetch(new URL('/api/tags', this.baseUrl), {
        signal: AbortSignal.timeout(3000),
      });
      if (!response.ok) throw new Error('Ollama is unavailable');
      const parsed = tagsSchema.parse(await response.json());
      const installed = parsed.models.some(
        ({ name }) => name === modelName || name === `${modelName}:latest`,
      );
      return { reachable: true, model: modelName, installed };
    } catch {
      return { reachable: false, model: modelName, installed: false };
    }
  }

  async generateJson<T extends z.ZodTypeAny>(
    profile: AgentProfile,
    system: string,
    prompt: string,
    schema: T,
    format: Record<string, unknown> = { type: 'object' },
  ): Promise<z.infer<T>> {
    if (!profile.model) throw new Error(`${profile.id} has no model`);

    let response: Response;
    try {
      response = await fetch(new URL('/api/generate', this.baseUrl), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(profile.model.timeoutMs),
        body: JSON.stringify({
          model: profile.model.name,
          system,
          prompt,
          format,
          think: false,
          stream: false,
          options: {
            temperature: profile.model.temperature,
            top_p: profile.model.topP,
            num_ctx: profile.model.numCtx,
            num_predict: profile.model.maxOutputTokens,
          },
        }),
      });
    } catch {
      throw new ServiceUnavailableException('Local Ollama model is unavailable.');
    }

    if (!response.ok) {
      throw new ServiceUnavailableException(
        `Local Ollama model returned HTTP ${response.status}.`,
      );
    }

    try {
      const envelope = generateResponseSchema.parse(await response.json());
      return schema.parse(JSON.parse(envelope.response));
    } catch {
      throw new ServiceUnavailableException(
        'Local Ollama model returned invalid structured output.',
      );
    }
  }
}

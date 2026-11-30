import { Injectable } from '@nestjs/common';
import { END, StateGraph } from '@langchain/langgraph';
import { z } from 'zod';
import { DnsValidationService } from '../dns-validation/dns-validation.service';
import type { EmailValidationResult } from '../email-validation/email-validation.service';

const emailSchema = z.string().trim().email();

interface VerificationState {
  input: unknown;
  email: string;
  syntaxValid: boolean;
  mxValid: boolean | null;
  status: 'pending' | 'approved' | 'rejected' | 'unavailable';
  reason?: string;
}

@Injectable()
export class EmailVerificationAgent {
  private readonly graph: ReturnType<EmailVerificationAgent['createGraph']>;

  constructor(private readonly dns: DnsValidationService) {
    this.graph = this.createGraph();
  }

  private createGraph() {
    const syntaxGraph = new StateGraph<VerificationState>({
      channels: {
        input: null,
        email: null,
        syntaxValid: null,
        mxValid: null,
        status: null,
        reason: null,
      },
    }).addNode('syntax', (state) => {
      if (typeof state.input !== 'string') {
        return { email: '', syntaxValid: false, status: 'rejected' as const, reason: 'Email must be a string.' };
      }
      const email = state.input.trim();
      const result = emailSchema.safeParse(email);
      return result.success
        ? { email: result.data, syntaxValid: true }
        : { email, syntaxValid: false, status: 'rejected' as const, reason: 'Email address has invalid syntax.' };
    });

    const graph = syntaxGraph.addNode('mx', async (state) => {
      const domain = state.email.slice(state.email.lastIndexOf('@') + 1);
      const result = await this.dns.checkMx(domain);
      return {
        mxValid: result.valid,
        status: result.valid === true ? 'approved' as const : result.valid === false ? 'rejected' as const : 'unavailable' as const,
        reason: result.reason,
      };
    });

    graph.setEntryPoint('syntax');
    graph.addConditionalEdges('syntax', (state) => state.syntaxValid ? 'mx' : 'end', {
      mx: 'mx',
      end: END,
    });
    graph.addEdge('mx', END);
    return graph.compile();
  }

  async run(input: unknown): Promise<EmailValidationResult> {
    const state = await this.graph.invoke({
      input,
      email: '',
      syntaxValid: false,
      mxValid: null,
      status: 'pending',
    });
    return {
      email: state.email,
      valid: state.status === 'approved',
      checks: { syntax: state.syntaxValid, mx: state.mxValid },
      ...(state.reason ? { reason: state.reason } : {}),
    };
  }
}

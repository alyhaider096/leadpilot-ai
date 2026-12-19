import { Module } from '@nestjs/common';
import { AgentsModule } from '../agents/agents.module';
import { AuthModule } from '../auth/auth.module';
import { OutreachController } from './outreach.controller';
import { OutreachService } from './outreach.service';

@Module({ imports: [AuthModule, AgentsModule], controllers: [OutreachController], providers: [OutreachService] })
export class OutreachModule {}

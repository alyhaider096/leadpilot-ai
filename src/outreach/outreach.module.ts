import { MeetingInviteController } from './meeting-invite.controller';
import { FlowController } from './flow.controller';
import { DiscoveryModule } from '../discovery/discovery.module';
import { MailboxModule } from '../mailbox/mailbox.module';
import { Module } from '@nestjs/common';
import { AgentsModule } from '../agents/agents.module';
import { AuthModule } from '../auth/auth.module';
import { OutreachController } from './outreach.controller';
import { OutreachService } from './outreach.service';

@Module({ imports: [AuthModule, AgentsModule, DiscoveryModule, MailboxModule], controllers: [OutreachController,FlowController, MeetingInviteController], providers: [OutreachService] })
export class OutreachModule {}

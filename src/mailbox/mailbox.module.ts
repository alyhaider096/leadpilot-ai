import { Module } from '@nestjs/common';
import { MailboxController } from './mailbox.controller';
import { MailboxService } from './mailbox.service';
import { AuthModule } from '../auth/auth.module';

@Module({ imports: [AuthModule], exports:[MailboxService], controllers: [MailboxController], providers: [MailboxService] })
export class MailboxModule {}

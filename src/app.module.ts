import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { EmailValidationModule } from './email-validation/email-validation.module';
import { BounceDetectionModule } from './bounce-detection/bounce-detection.module';
import { AgentsModule } from './agents/agents.module';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { BusinessProfileModule } from './business-profile/business-profile.module';
import { LeadsModule } from './leads/leads.module';
import { OverviewModule } from './overview/overview.module';
import { DiscoveryModule } from './discovery/discovery.module';
import { OutreachModule } from './outreach/outreach.module';
import { MailboxModule } from './mailbox/mailbox.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    EmailValidationModule,
    BounceDetectionModule,
    DatabaseModule,
    AuthModule,
    BusinessProfileModule,
    LeadsModule,
    OverviewModule,
    DiscoveryModule,
    OutreachModule,
    MailboxModule,
    AgentsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

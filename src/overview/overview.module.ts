import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { OverviewController } from './overview.controller';

@Module({ imports: [AuthModule], controllers: [OverviewController] })
export class OverviewModule {}

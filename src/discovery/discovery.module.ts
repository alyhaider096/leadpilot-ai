import { Module } from '@nestjs/common';
import { DiscoveryController } from './discovery.controller';
import { DiscoveryService } from './discovery.service';
import { OsmProvider } from './osm.provider';
import { AuthModule } from '../auth/auth.module';

@Module({ imports: [AuthModule], controllers: [DiscoveryController], providers: [DiscoveryService, OsmProvider] })
export class DiscoveryModule {}

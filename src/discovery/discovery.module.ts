import { LeadsModule } from "../leads/leads.module";
import { ProviderKeysService } from './provider-keys.service';
import { ProviderKeysController } from './provider-keys.controller';
import { ApolloController } from './apollo.controller';
import { Module } from '@nestjs/common';
import { DiscoveryController } from './discovery.controller';
import { DiscoveryService } from './discovery.service';
import { OsmProvider } from './osm.provider';
import { TavilyProvider } from './tavily.provider';
import { AuthModule } from '../auth/auth.module';

@Module({ imports: [AuthModule, LeadsModule], exports:[DiscoveryService, ProviderKeysService], controllers: [DiscoveryController, ApolloController, ProviderKeysController], providers: [ProviderKeysService, DiscoveryService, OsmProvider, TavilyProvider] })
export class DiscoveryModule {}

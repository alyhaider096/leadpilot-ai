import { Module } from '@nestjs/common';
import { BounceDetectionController } from './bounce-detection.controller';
import { BounceDetectionService } from './bounce-detection.service';

@Module({
  controllers: [BounceDetectionController],
  providers: [BounceDetectionService],
  exports: [BounceDetectionService],
})
export class BounceDetectionModule {}

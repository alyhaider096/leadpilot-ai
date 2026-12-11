import { BadRequestException, Body, Controller, ForbiddenException, HttpCode, Post } from '@nestjs/common';
import { BounceDetectionService, bounceEventSchema } from './bounce-detection.service';

@Controller('api/bounce-detection')
export class BounceDetectionController {
  constructor(private readonly bounceDetection: BounceDetectionService) {}

  @Post('classify')
  @HttpCode(200)
  classify(@Body() body: unknown) {
    if (process.env.NODE_ENV === 'production') {
      throw new ForbiddenException('Bounce preview requires authentication before production use.');
    }
    const parsed = bounceEventSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        message: 'Invalid delivery notification',
        issues: parsed.error.issues.map(({ path, message }) => ({ path, message })),
      });
    }
    return this.bounceDetection.classify(parsed.data);
  }
}

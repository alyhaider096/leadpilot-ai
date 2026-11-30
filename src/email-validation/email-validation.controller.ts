import { Body, Controller, Post } from '@nestjs/common';
import { EmailValidationService } from './email-validation.service';

@Controller('api/email-validation')
export class EmailValidationController {
  constructor(private readonly validation: EmailValidationService) {}

  @Post('validate')
  async validate(@Body() body: { email?: unknown }) {
    return this.validation.validate(body?.email);
  }
}

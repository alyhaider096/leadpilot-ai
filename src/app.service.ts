import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'LeadPilot AI - Email Deliverability and Bounce Detection System';
  }
}

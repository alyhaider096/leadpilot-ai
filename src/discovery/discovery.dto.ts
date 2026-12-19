import { IsIn } from 'class-validator';

export const discoveryCities = ['karachi', 'lahore', 'dubai', 'manchester'] as const;
export const discoveryCategories = ['clinic', 'dentist', 'estate_agent', 'hotel'] as const;

export class DiscoverySearchDto {
  @IsIn(discoveryCities)
  city!: (typeof discoveryCities)[number];

  @IsIn(discoveryCategories)
  category!: (typeof discoveryCategories)[number];
}

import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { ProfileDto } from './profile.dto';

const cleanList = (items: string[]) => [
  ...new Set(items.map((item) => item.trim()).filter(Boolean)),
];

@Injectable()
export class BusinessProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async get(organizationId: string) {
    const profile = await this.prisma.businessProfile.findUnique({
      where: { organizationId },
    });
    return { profile };
  }

  async save(organizationId: string, input: ProfileDto) {
    if (
      input.employeeMin != null &&
      input.employeeMax != null &&
      input.employeeMin > input.employeeMax
    ) {
      throw new BadRequestException(
        'Minimum employees cannot exceed maximum employees.',
      );
    }
    const companyName = input.companyName.trim();
    const data = {
      companyName,
      description: input.description.trim(),
      website: input.website?.trim() || null,
      targetGeographies: cleanList(input.targetGeographies),
      targetIndustries: cleanList(input.targetIndustries),
      employeeMin: input.employeeMin ?? null,
      employeeMax: input.employeeMax ?? null,
      decisionMakerTitles: cleanList(input.decisionMakerTitles),
      exclusionNotes: input.exclusionNotes?.trim() || null,
    };
    if (data.companyName.length < 2 || data.description.length < 10)
      throw new BadRequestException(
        'Add a business name and description of at least 10 characters.',
      );
    const profile = await this.prisma.$transaction(async (tx) => {
      await tx.organization.update({
        where: { id: organizationId },
        data: { name: companyName },
      });
      return tx.businessProfile.upsert({
        where: { organizationId },
        create: { organizationId, ...data },
        update: data,
      });
    });
    return { profile };
  }
}

import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { AuthRequest } from '../auth/auth.types';
import { PrismaService } from '../database/prisma.service';

@Controller('api/overview')
@UseGuards(AuthGuard)
export class OverviewController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async get(@Req() request: AuthRequest) {
    const organizationId = request.auth.organizationId;
    const [groups, recent] = await Promise.all([
      this.prisma.lead.groupBy({ by: ['status'], where: { organizationId }, _count: { _all: true } }),
      this.prisma.lead.findMany({ where: { organizationId }, select: { id: true, companyName: true, status: true, discoveredAt: true, sourceUrl: true }, orderBy: { discoveredAt: 'desc' }, take: 5 }),
    ]);
    const counts = { total: 0, discovered: 0, qualified: 0, approved: 0, rejected: 0, contacted: 0 };
    for (const group of groups) {
      counts.total += group._count._all;
      const key = group.status.toLowerCase() as keyof typeof counts;
      counts[key] = group._count._all;
    }
    return { counts, recent };
  }
}

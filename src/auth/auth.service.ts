import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import * as argon2 from 'argon2';
import { PrismaService } from '../database/prisma.service';
import { LoginDto, RegisterDto } from './auth.dto';
import { AuthContext } from './auth.types';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async register(input: RegisterDto) {
    const email = input.email.trim().toLowerCase();
    const businessName = input.businessName.trim();
    if (businessName.length < 2)
      throw new BadRequestException(
        'Business name must contain at least 2 characters.',
      );
    if (await this.prisma.user.findUnique({ where: { email } })) {
      throw new ConflictException('An account with this email already exists.');
    }
    const passwordHash = await argon2.hash(input.password, {
      type: argon2.argon2id,
    });
    try {
      const account = await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({ data: { email, passwordHash } });
        const organization = await tx.organization.create({
          data: { name: businessName },
        });
        await tx.membership.create({
          data: {
            userId: user.id,
            organizationId: organization.id,
            role: 'OWNER',
          },
        });
        return { user, organization };
      });
      return this.session(
        account.user.id,
        account.user.email,
        account.organization.id,
        account.organization.name,
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'An account with this email already exists.',
        );
      }
      throw error;
    }
  }

  async login(input: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email.trim().toLowerCase() },
      include: { memberships: { include: { organization: true }, take: 1 } },
    });
    if (
      !user ||
      !(await argon2.verify(user.passwordHash, input.password)) ||
      !user.memberships[0]
    ) {
      throw new UnauthorizedException('Invalid email or password.');
    }
    const organization = user.memberships[0].organization;
    return this.session(
      user.id,
      user.email,
      organization.id,
      organization.name,
    );
  }

  async me(auth: AuthContext) {
    const membership = await this.prisma.membership.findUniqueOrThrow({
      where: {
        userId_organizationId: {
          userId: auth.userId,
          organizationId: auth.organizationId,
        },
      },
      include: { user: true, organization: true },
    });
    return {
      user: { id: membership.user.id, email: membership.user.email },
      organization: {
        id: membership.organization.id,
        name: membership.organization.name,
      },
      role: membership.role,
    };
  }

  private async session(
    userId: string,
    email: string,
    organizationId: string,
    name: string,
  ) {
    const accessToken = await this.jwt.signAsync({
      sub: userId,
      organizationId,
    });
    return {
      accessToken,
      user: { id: userId, email },
      organization: { id: organizationId, name },
      role: 'OWNER',
    };
  }
}

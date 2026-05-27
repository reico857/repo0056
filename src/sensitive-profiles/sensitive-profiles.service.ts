import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Role } from '@prisma/client';
import { maskBankCard, maskIdCard, maskPhone } from '../common/utils/mask.util';

@Injectable()
export class SensitiveProfilesService {
  constructor(private prisma: PrismaService) {}

  async findMyProfile(employeeId: string, userRole: Role) {
    const profile = await this.prisma.sensitiveProfile.findUnique({
      where: { employeeId },
      include: {
        employee: {
          include: {
            user: {
              select: { id: true, username: true, role: true },
            },
          },
        },
      },
    });

    if (!profile) {
      throw new NotFoundException('未找到敏感信息档案');
    }

    return this.maskProfile(profile, userRole);
  }

  async findByEmployeeId(employeeId: string, requesterRole: Role) {
    const profile = await this.prisma.sensitiveProfile.findUnique({
      where: { employeeId },
      include: {
        employee: {
          include: {
            user: {
              select: { id: true, username: true, role: true },
            },
          },
        },
      },
    });

    if (!profile) {
      throw new NotFoundException('未找到敏感信息档案');
    }

    return this.maskProfile(profile, requesterRole);
  }

  private maskProfile(profile: any, userRole: Role) {
    const isFinanceOrAdmin =
      userRole === Role.FINANCE || userRole === Role.ADMIN;

    return {
      ...profile,
      bankCardNumber: isFinanceOrAdmin
        ? profile.bankCardNumber
        : maskBankCard(profile.bankCardNumber),
      idCardNumber: isFinanceOrAdmin
        ? profile.idCardNumber
        : profile.idCardNumber
        ? maskIdCard(profile.idCardNumber)
        : null,
      phoneNumber: isFinanceOrAdmin
        ? profile.phoneNumber
        : profile.phoneNumber
        ? maskPhone(profile.phoneNumber)
        : null,
    };
  }
}

import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Role } from '@prisma/client';
import { maskBankCard, maskIdCard, maskPhone } from '../common/utils/mask.util';

@Injectable()
export class EmployeesService {
  constructor(private prisma: PrismaService) {}

  async findAll(requesterRole: Role) {
    const employees = await this.prisma.employee.findMany({
      include: {
        user: {
          select: { id: true, username: true, role: true },
        },
        sensitiveProfile: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return employees.map((emp) => this.maskEmployee(emp, requesterRole));
  }

  async findOne(id: string, requesterRole: Role) {
    const employee = await this.prisma.employee.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, username: true, role: true },
        },
        sensitiveProfile: true,
        changeRequests: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });

    if (!employee) {
      throw new NotFoundException('员工不存在');
    }

    return this.maskEmployee(employee, requesterRole);
  }

  private maskEmployee(employee: any, requesterRole: Role) {
    const isFinanceOrAdmin =
      requesterRole === Role.FINANCE || requesterRole === Role.ADMIN;

    const masked = { ...employee };

    if (masked.sensitiveProfile) {
      masked.sensitiveProfile = {
        ...masked.sensitiveProfile,
        bankCardNumber: isFinanceOrAdmin
          ? masked.sensitiveProfile.bankCardNumber
          : maskBankCard(masked.sensitiveProfile.bankCardNumber),
        idCardNumber: isFinanceOrAdmin
          ? masked.sensitiveProfile.idCardNumber
          : masked.sensitiveProfile.idCardNumber
          ? maskIdCard(masked.sensitiveProfile.idCardNumber)
          : null,
        phoneNumber: isFinanceOrAdmin
          ? masked.sensitiveProfile.phoneNumber
          : masked.sensitiveProfile.phoneNumber
          ? maskPhone(masked.sensitiveProfile.phoneNumber)
          : null,
      };
    }

    if (masked.changeRequests) {
      masked.changeRequests = masked.changeRequests.map((req: any) => {
        const maskedReq = { ...req };
        if (maskedReq.oldValue) {
          try {
            const oldData = JSON.parse(maskedReq.oldValue);
            if (!isFinanceOrAdmin && oldData.bankCardNumber) {
              oldData.bankCardNumber = maskBankCard(oldData.bankCardNumber);
            }
            maskedReq.oldValue = JSON.stringify(oldData);
          } catch {}
        }
        if (maskedReq.newValue) {
          try {
            const newData = JSON.parse(maskedReq.newValue);
            if (!isFinanceOrAdmin && newData.bankCardNumber) {
              newData.bankCardNumber = maskBankCard(newData.bankCardNumber);
            }
            maskedReq.newValue = JSON.stringify(newData);
          } catch {}
        }
        return maskedReq;
      });
    }

    return masked;
  }
}

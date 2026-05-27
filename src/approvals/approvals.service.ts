import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ChangeStatus, Role } from '@prisma/client';
import { RejectRequestDto } from './dto/reject-request.dto';
import { maskBankCard } from '../common/utils/mask.util';

@Injectable()
export class ApprovalsService {
  constructor(private prisma: PrismaService) {}

  async getPendingRequests(userRole: Role) {
    const requests = await this.prisma.changeRequest.findMany({
      where: {
        status: ChangeStatus.PENDING,
      },
      orderBy: { createdAt: 'asc' },
      include: {
        employee: {
          select: { id: true, name: true, employeeNumber: true, department: true },
        },
      },
    });

    return this.maskRequests(requests, userRole);
  }

  async approveRequest(requestId: string, reviewerId: string, userRole: Role) {
    const request = await this.prisma.changeRequest.findUnique({
      where: { id: requestId },
      include: {
        employee: {
          select: { id: true, name: true, employeeNumber: true },
        },
      },
    });

    if (!request) {
      throw new NotFoundException('变更申请不存在');
    }

    if (request.status !== ChangeStatus.PENDING) {
      throw new BadRequestException('只有待审核的申请才能批准');
    }

    let newBankCardNumber = '';
    let newBankName = '';

    try {
      if (!request.newValue) {
        throw new BadRequestException('申请数据格式错误');
      }
      const newData = JSON.parse(request.newValue);
      newBankCardNumber = newData.bankCardNumber;
      newBankName = newData.bankName;
    } catch {
      throw new BadRequestException('申请数据格式错误');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const updatedRequest = await tx.changeRequest.update({
        where: { id: requestId },
        data: {
          status: ChangeStatus.APPROVED,
          reviewerId,
          reviewedAt: new Date(),
        },
        include: {
          employee: {
            select: { id: true, name: true, employeeNumber: true },
          },
        },
      });

      await tx.sensitiveProfile.update({
        where: { employeeId: request.employeeId },
        data: {
          bankCardNumber: newBankCardNumber,
          bankName: newBankName,
        },
      });

      await tx.approvalLog.create({
        data: {
          requestId,
          reviewerId,
          action: ChangeStatus.APPROVED,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: reviewerId,
          action: 'APPROVE_CHANGE_REQUEST',
          resourceType: 'ChangeRequest',
          resourceId: requestId,
          details: `批准银行卡变更申请，员工ID: ${request.employeeId}`,
        },
      });

      return updatedRequest;
    });

    return this.maskRequest(result, userRole);
  }

  async rejectRequest(
    requestId: string,
    reviewerId: string,
    rejectRequestDto: RejectRequestDto,
    userRole: Role,
  ) {
    const request = await this.prisma.changeRequest.findUnique({
      where: { id: requestId },
      include: {
        employee: {
          select: { id: true, name: true, employeeNumber: true },
        },
      },
    });

    if (!request) {
      throw new NotFoundException('变更申请不存在');
    }

    if (request.status !== ChangeStatus.PENDING) {
      throw new BadRequestException('只有待审核的申请才能驳回');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const updatedRequest = await tx.changeRequest.update({
        where: { id: requestId },
        data: {
          status: ChangeStatus.REJECTED,
          rejectionReason: rejectRequestDto.reason,
          reviewerId,
          reviewedAt: new Date(),
        },
        include: {
          employee: {
            select: { id: true, name: true, employeeNumber: true },
          },
        },
      });

      await tx.approvalLog.create({
        data: {
          requestId,
          reviewerId,
          action: ChangeStatus.REJECTED,
          reason: rejectRequestDto.reason,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: reviewerId,
          action: 'REJECT_CHANGE_REQUEST',
          resourceType: 'ChangeRequest',
          resourceId: requestId,
          details: `驳回银行卡变更申请，原因: ${rejectRequestDto.reason}`,
        },
      });

      return updatedRequest;
    });

    return this.maskRequest(result, userRole);
  }

  private maskRequests(requests: any[], userRole: Role) {
    return requests.map((request) => this.maskRequest(request, userRole));
  }

  private maskRequest(request: any, userRole: Role) {
    const isFinanceOrAdmin =
      userRole === Role.FINANCE || userRole === Role.ADMIN;

    const maskedRequest = { ...request };

    if (request.oldValue) {
      try {
        const oldData = JSON.parse(request.oldValue);
        if (!isFinanceOrAdmin && oldData.bankCardNumber) {
          oldData.bankCardNumber = maskBankCard(oldData.bankCardNumber);
        }
        maskedRequest.oldValue = JSON.stringify(oldData);
      } catch {}
    }

    if (request.newValue) {
      try {
        const newData = JSON.parse(request.newValue);
        if (!isFinanceOrAdmin && newData.bankCardNumber) {
          newData.bankCardNumber = maskBankCard(newData.bankCardNumber);
        }
        maskedRequest.newValue = JSON.stringify(newData);
      } catch {}
    }

    return maskedRequest;
  }
}

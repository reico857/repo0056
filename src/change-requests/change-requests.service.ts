import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ChangeStatus, Role } from '@prisma/client';
import { SubmitChangeDto } from './dto/submit-change.dto';
import { MockBankProvider } from '../common/providers/mock-bank.provider';
import { maskBankCard } from '../common/utils/mask.util';

@Injectable()
export class ChangeRequestsService {
  constructor(
    private prisma: PrismaService,
    private mockBankProvider: MockBankProvider,
  ) {}

  async submitBankCardChange(
    employeeId: string,
    requesterId: string,
    submitChangeDto: SubmitChangeDto,
  ) {
    const existingPending = await this.prisma.changeRequest.findFirst({
      where: {
        employeeId,
        fieldName: 'bankCardNumber',
        status: ChangeStatus.PENDING,
      },
    });

    if (existingPending) {
      throw new BadRequestException(
        '已有待审核的银行卡变更申请，请先撤回或等待审核完成',
      );
    }

    const validation = await this.mockBankProvider.validate(
      submitChangeDto.bankCardNumber,
    );
    if (!validation.valid) {
      throw new BadRequestException(validation.message);
    }

    const sensitiveProfile = await this.prisma.sensitiveProfile.findUnique({
      where: { employeeId },
    });

    if (!sensitiveProfile) {
      throw new NotFoundException('未找到员工敏感信息档案');
    }

    const oldSnapshot = JSON.stringify({
      bankCardNumber: sensitiveProfile.bankCardNumber,
      bankName: sensitiveProfile.bankName,
    });

    const newSnapshot = JSON.stringify({
      bankCardNumber: submitChangeDto.bankCardNumber,
      bankName: submitChangeDto.bankName,
    });

    const request = await this.prisma.changeRequest.create({
      data: {
        employeeId,
        fieldName: 'bankCardNumber',
        oldValue: oldSnapshot,
        newValue: newSnapshot,
        status: ChangeStatus.PENDING,
        requesterId,
      },
      include: {
        employee: {
          select: { id: true, name: true, employeeNumber: true },
        },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: requesterId,
        action: 'SUBMIT_CHANGE_REQUEST',
        resourceType: 'ChangeRequest',
        resourceId: request.id,
        details: `提交银行卡变更申请`,
      },
    });

    return request;
  }

  async withdrawRequest(requestId: string, employeeId: string) {
    const request = await this.prisma.changeRequest.findUnique({
      where: { id: requestId },
    });

    if (!request) {
      throw new NotFoundException('变更申请不存在');
    }

    if (request.employeeId !== employeeId) {
      throw new ForbiddenException('只能撤回自己的申请');
    }

    if (request.status !== ChangeStatus.PENDING) {
      throw new BadRequestException('只有待审核的申请才能撤回');
    }

    const updatedRequest = await this.prisma.changeRequest.update({
      where: { id: requestId },
      data: {
        status: ChangeStatus.WITHDRAWN,
      },
      include: {
        employee: {
          select: { id: true, name: true, employeeNumber: true },
        },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: employeeId,
        action: 'WITHDRAW_CHANGE_REQUEST',
        resourceType: 'ChangeRequest',
        resourceId: requestId,
        details: `撤回银行卡变更申请`,
      },
    });

    return updatedRequest;
  }

  async getMyRequests(
    employeeId: string,
    userRole: Role,
    status?: ChangeStatus,
  ) {
    const where: any = {
      employeeId,
    };

    if (status) {
      where.status = status;
    }

    const requests = await this.prisma.changeRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        employee: {
          select: { id: true, name: true, employeeNumber: true },
        },
      },
    });

    return this.maskRequests(requests, userRole);
  }

  async getRequestById(requestId: string, userRole: Role, employeeId?: string) {
    const request = await this.prisma.changeRequest.findUnique({
      where: { id: requestId },
      include: {
        employee: {
          select: { id: true, name: true, employeeNumber: true },
        },
        approvalLogs: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!request) {
      throw new NotFoundException('变更申请不存在');
    }

    if (userRole === Role.EMPLOYEE && request.employeeId !== employeeId) {
      throw new ForbiddenException('只能查看自己的申请');
    }

    return this.maskRequest(request, userRole);
  }

  async getHistory(
    employeeId: string,
    userRole: Role,
    requesterEmployeeId?: string,
  ) {
    const where: any = {
      NOT: { status: ChangeStatus.PENDING },
    };

    if (userRole === Role.EMPLOYEE) {
      where.employeeId = employeeId;
    } else if (requesterEmployeeId) {
      where.employeeId = requesterEmployeeId;
    }

    const requests = await this.prisma.changeRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        employee: {
          select: { id: true, name: true, employeeNumber: true },
        },
        approvalLogs: true,
      },
    });

    return this.maskRequests(requests, userRole);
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

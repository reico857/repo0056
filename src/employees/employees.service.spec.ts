import { Test, TestingModule } from '@nestjs/testing';
import { EmployeesService } from './employees.service';
import { PrismaService } from '../prisma/prisma.service';
import { Role } from '@prisma/client';
import { NotFoundException } from '@nestjs/common';

const mockEmployeeWithProfile = {
  id: 'emp-1',
  userId: 'user-1',
  name: '张三',
  employeeNumber: 'EMP001',
  department: '技术部',
  position: '高级工程师',
  createdAt: new Date('2026-05-01T10:00:00Z'),
  updatedAt: new Date('2026-05-02T10:00:00Z'),
  user: {
    id: 'user-1',
    username: 'zhangsan',
    role: Role.EMPLOYEE,
  },
  sensitiveProfile: {
    id: 'sp-1',
    employeeId: 'emp-1',
    bankCardNumber: '6222021234567890123',
    bankName: '工商银行',
    idCardNumber: '110101199001011234',
    phoneNumber: '13800138000',
    createdAt: new Date('2026-05-01T10:00:00Z'),
    updatedAt: new Date('2026-05-02T10:00:00Z'),
  },
};

const mockEmployeeWithoutProfile = {
  id: 'emp-2',
  userId: 'user-2',
  name: '李四',
  employeeNumber: 'EMP002',
  department: '财务部',
  position: '财务专员',
  createdAt: new Date('2026-05-01T09:00:00Z'),
  updatedAt: new Date('2026-05-02T09:00:00Z'),
  user: {
    id: 'user-2',
    username: 'lisi',
    role: Role.FINANCE,
  },
  sensitiveProfile: null,
};

const mockChangeRequests = Array.from({ length: 15 }, (_, i) => ({
  id: `req-${i + 1}`,
  employeeId: 'emp-1',
  fieldName: 'bankCardNumber',
  oldValue: JSON.stringify({ bankCardNumber: `6222021234567890${100 + i}` }),
  newValue: JSON.stringify({ bankCardNumber: `6222029876543210${100 + i}` }),
  status: 'APPROVED' as const,
  rejectionReason: null,
  requesterId: 'user-1',
  reviewerId: 'user-3',
  createdAt: new Date(`2026-05-${String(15 - i).padStart(2, '0')}T10:00:00Z`),
  updatedAt: new Date(`2026-05-${String(15 - i).padStart(2, '0')}T12:00:00Z`),
  reviewedAt: new Date(`2026-05-${String(15 - i).padStart(2, '0')}T11:00:00Z`),
}));

describe('EmployeesService', () => {
  let service: EmployeesService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmployeesService,
        {
          provide: PrismaService,
          useValue: {
            employee: {
              findMany: jest.fn(),
              findUnique: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<EmployeesService>(EmployeesService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  describe('findAll', () => {
    describe('主路径 - 员工列表查询', () => {
      it('应该返回所有员工，按创建时间降序排列', async () => {
        const mockEmployees = [mockEmployeeWithProfile, mockEmployeeWithoutProfile];
        jest.spyOn(prisma.employee, 'findMany').mockResolvedValue(mockEmployees);

        const result = await service.findAll(Role.EMPLOYEE);

        expect(prisma.employee.findMany).toHaveBeenCalledWith({
          include: {
            user: { select: { id: true, username: true, role: true } },
            sensitiveProfile: true,
          },
          orderBy: { createdAt: 'desc' },
        });
        expect(result.length).toBe(2);
      });
    });

    describe('主路径 - 员工列表脱敏', () => {
      it('当请求者为 EMPLOYEE 角色时，应该脱敏敏感信息', async () => {
        jest.spyOn(prisma.employee, 'findMany').mockResolvedValue([mockEmployeeWithProfile]);

        const result = await service.findAll(Role.EMPLOYEE);
        const employee = result[0];

        expect(employee.sensitiveProfile.bankCardNumber).toMatch(/^\*\*\*\*0123$/);
        expect(employee.sensitiveProfile.idCardNumber).toBe('110101********1234');
        expect(employee.sensitiveProfile.phoneNumber).toBe('138****8000');
      });

      it('当请求者为 FINANCE 角色时，不应该脱敏敏感信息', async () => {
        jest.spyOn(prisma.employee, 'findMany').mockResolvedValue([mockEmployeeWithProfile]);

        const result = await service.findAll(Role.FINANCE);
        const employee = result[0];

        expect(employee.sensitiveProfile.bankCardNumber).toBe('6222021234567890123');
        expect(employee.sensitiveProfile.idCardNumber).toBe('110101199001011234');
        expect(employee.sensitiveProfile.phoneNumber).toBe('13800138000');
      });

      it('当请求者为 ADMIN 角色时，不应该脱敏敏感信息', async () => {
        jest.spyOn(prisma.employee, 'findMany').mockResolvedValue([mockEmployeeWithProfile]);

        const result = await service.findAll(Role.ADMIN);
        const employee = result[0];

        expect(employee.sensitiveProfile.bankCardNumber).toBe('6222021234567890123');
        expect(employee.sensitiveProfile.idCardNumber).toBe('110101199001011234');
        expect(employee.sensitiveProfile.phoneNumber).toBe('13800138000');
      });
    });

    describe('边界路径 - 员工没有 sensitiveProfile', () => {
      it('当员工没有 sensitiveProfile 时，应该正常返回，不抛异常', async () => {
        jest.spyOn(prisma.employee, 'findMany').mockResolvedValue([mockEmployeeWithoutProfile]);

        const result = await service.findAll(Role.EMPLOYEE);

        expect(result[0].sensitiveProfile).toBeNull();
      });

      it('当员工列表为空时，应该返回空数组', async () => {
        jest.spyOn(prisma.employee, 'findMany').mockResolvedValue([]);

        const result = await service.findAll(Role.EMPLOYEE);

        expect(result).toEqual([]);
      });
    });

    describe('边界路径 - sensitiveProfile 字段为 null', () => {
      it('当 idCardNumber 为 null 时，应该保持为 null，不尝试脱敏', async () => {
        const employeeWithNullFields = {
          ...mockEmployeeWithProfile,
          sensitiveProfile: {
            ...mockEmployeeWithProfile.sensitiveProfile,
            idCardNumber: null,
            phoneNumber: null,
          },
        };
        jest.spyOn(prisma.employee, 'findMany').mockResolvedValue([employeeWithNullFields]);

        const result = await service.findAll(Role.EMPLOYEE);

        expect(result[0].sensitiveProfile.idCardNumber).toBeNull();
        expect(result[0].sensitiveProfile.phoneNumber).toBeNull();
      });
    });
  });

  describe('findOne', () => {
    describe('主路径 - 员工详情查询', () => {
      it('应该返回员工详情，包含近10条申请', async () => {
        const employeeWithRequests = {
          ...mockEmployeeWithProfile,
          changeRequests: mockChangeRequests.slice(0, 10),
        };
        jest.spyOn(prisma.employee, 'findUnique').mockResolvedValue(employeeWithRequests);

        const result = await service.findOne('emp-1', Role.EMPLOYEE);

        expect(prisma.employee.findUnique).toHaveBeenCalledWith({
          where: { id: 'emp-1' },
          include: {
            user: { select: { id: true, username: true, role: true } },
            sensitiveProfile: true,
            changeRequests: {
              orderBy: { createdAt: 'desc' },
              take: 10,
            },
          },
        });
        expect(result.changeRequests).toBeDefined();
        expect(result.changeRequests.length).toBe(10);
      });
    });

    describe('主路径 - 员工详情脱敏', () => {
      it('当请求者为 EMPLOYEE 角色时，应该脱敏敏感信息和申请中的银行卡号', async () => {
        const employeeWithRequests = {
          ...mockEmployeeWithProfile,
          changeRequests: [mockChangeRequests[0]],
        };
        jest.spyOn(prisma.employee, 'findUnique').mockResolvedValue(employeeWithRequests);

        const result = await service.findOne('emp-1', Role.EMPLOYEE);

        expect(result.sensitiveProfile.bankCardNumber).toMatch(/^\*\*\*\*0123$/);

        const oldValue = JSON.parse(result.changeRequests[0].oldValue);
        const newValue = JSON.parse(result.changeRequests[0].newValue);
        expect(oldValue.bankCardNumber).toMatch(/^\*\*\*\*0100$/);
        expect(newValue.bankCardNumber).toMatch(/^\*\*\*\*0100$/);
      });

      it('当请求者为 FINANCE 角色时，不应该脱敏敏感信息和申请中的银行卡号', async () => {
        const employeeWithRequests = {
          ...mockEmployeeWithProfile,
          changeRequests: [mockChangeRequests[0]],
        };
        jest.spyOn(prisma.employee, 'findUnique').mockResolvedValue(employeeWithRequests);

        const result = await service.findOne('emp-1', Role.FINANCE);

        expect(result.sensitiveProfile.bankCardNumber).toBe('6222021234567890123');

        const oldValue = JSON.parse(result.changeRequests[0].oldValue);
        const newValue = JSON.parse(result.changeRequests[0].newValue);
        expect(oldValue.bankCardNumber).toBe('6222021234567890100');
        expect(newValue.bankCardNumber).toBe('6222029876543210100');
      });
    });

    describe('边界路径 - 员工不存在', () => {
      it('当员工不存在时，应该抛出 NotFoundException', async () => {
        jest.spyOn(prisma.employee, 'findUnique').mockResolvedValue(null);

        await expect(service.findOne('non-existent-id', Role.EMPLOYEE)).rejects.toThrow(
          NotFoundException,
        );
        await expect(service.findOne('non-existent-id', Role.EMPLOYEE)).rejects.toThrow(
          '员工不存在',
        );
      });
    });

    describe('边界路径 - 员工没有 sensitiveProfile', () => {
      it('当员工没有 sensitiveProfile 时，应该正常返回详情，不抛异常', async () => {
        const employeeWithoutProfileWithRequests = {
          ...mockEmployeeWithoutProfile,
          changeRequests: mockChangeRequests.slice(0, 5),
        };
        jest.spyOn(prisma.employee, 'findUnique').mockResolvedValue(employeeWithoutProfileWithRequests);

        const result = await service.findOne('emp-2', Role.EMPLOYEE);

        expect(result.sensitiveProfile).toBeNull();
        expect(result.changeRequests.length).toBe(5);
      });
    });

    describe('边界路径 - 员工没有变更申请', () => {
      it('当员工没有 changeRequests 时，应该不包含 changeRequests 字段或为空数组', async () => {
        const employeeWithoutRequests = {
          ...mockEmployeeWithProfile,
          changeRequests: [],
        };
        jest.spyOn(prisma.employee, 'findUnique').mockResolvedValue(employeeWithoutRequests);

        const result = await service.findOne('emp-1', Role.EMPLOYEE);

        expect(result.changeRequests).toEqual([]);
      });
    });

    describe('边界路径 - 变更申请中 oldValue/newValue 不是有效 JSON', () => {
      it('当 oldValue 不是有效 JSON 时，应该保持原值，不抛异常', async () => {
        const requestWithInvalidJson = {
          ...mockChangeRequests[0],
          oldValue: 'not-valid-json',
          newValue: '{invalid-json',
        };
        const employeeWithInvalidRequests = {
          ...mockEmployeeWithProfile,
          changeRequests: [requestWithInvalidJson],
        };
        jest.spyOn(prisma.employee, 'findUnique').mockResolvedValue(employeeWithInvalidRequests);

        const result = await service.findOne('emp-1', Role.EMPLOYEE);

        expect(result.changeRequests[0].oldValue).toBe('not-valid-json');
        expect(result.changeRequests[0].newValue).toBe('{invalid-json');
      });

      it('当 oldValue 为 null 时，应该保持为 null', async () => {
        const requestWithNullValues = {
          ...mockChangeRequests[0],
          oldValue: null,
          newValue: null,
        };
        const employeeWithNullRequests = {
          ...mockEmployeeWithProfile,
          changeRequests: [requestWithNullValues],
        };
        jest.spyOn(prisma.employee, 'findUnique').mockResolvedValue(employeeWithNullRequests);

        const result = await service.findOne('emp-1', Role.EMPLOYEE);

        expect(result.changeRequests[0].oldValue).toBeNull();
        expect(result.changeRequests[0].newValue).toBeNull();
      });
    });
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { AuditLogsService } from './audit-logs.service';
import { PrismaService } from '../prisma/prisma.service';

const mockAuditLogs = [
  {
    id: 'log-1',
    userId: 'user-1',
    action: 'LOGIN',
    resourceType: 'User',
    resourceId: 'user-1',
    details: 'User logged in',
    createdAt: new Date('2026-05-03T10:00:00Z'),
  },
  {
    id: 'log-2',
    userId: 'user-2',
    action: 'UPDATE',
    resourceType: 'Employee',
    resourceId: 'emp-1',
    details: 'Employee updated',
    createdAt: new Date('2026-05-03T09:00:00Z'),
  },
  {
    id: 'log-3',
    userId: 'user-1',
    action: 'VIEW',
    resourceType: 'Employee',
    resourceId: 'emp-1',
    details: 'Employee viewed',
    createdAt: new Date('2026-05-03T08:00:00Z'),
  },
];

describe('AuditLogsService', () => {
  let service: AuditLogsService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuditLogsService,
        {
          provide: PrismaService,
          useValue: {
            auditLog: {
              findMany: jest.fn(),
              count: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<AuditLogsService>(AuditLogsService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  describe('findAll', () => {
    describe('主路径 - 分页查询', () => {
      it('应该返回分页后的审计日志和总数', async () => {
        const skip = 0;
        const take = 10;
        const expectedLogs = mockAuditLogs.slice(0, 2);
        const total = mockAuditLogs.length;

        jest.spyOn(prisma.auditLog, 'findMany').mockResolvedValue(expectedLogs);
        jest.spyOn(prisma.auditLog, 'count').mockResolvedValue(total);

        const result = await service.findAll(skip, take);

        expect(prisma.auditLog.findMany).toHaveBeenCalledWith({
          skip,
          take,
          orderBy: { createdAt: 'desc' },
        });
        expect(prisma.auditLog.count).toHaveBeenCalled();
        expect(result).toEqual({
          data: expectedLogs,
          total,
          skip,
          take,
        });
      });
    });

    describe('边界路径 - 默认值处理', () => {
      it('当 skip 为 undefined 时，应该使用默认值 0', async () => {
        const take = 10;
        const defaultSkip = 0;

        jest.spyOn(prisma.auditLog, 'findMany').mockResolvedValue(mockAuditLogs);
        jest.spyOn(prisma.auditLog, 'count').mockResolvedValue(mockAuditLogs.length);

        await service.findAll(undefined, take);

        expect(prisma.auditLog.findMany).toHaveBeenCalledWith({
          skip: defaultSkip,
          take,
          orderBy: { createdAt: 'desc' },
        });
      });

      it('当 skip 为 0 时，应该使用 0', async () => {
        const skip = 0;
        const take = 10;

        jest.spyOn(prisma.auditLog, 'findMany').mockResolvedValue(mockAuditLogs);
        jest.spyOn(prisma.auditLog, 'count').mockResolvedValue(mockAuditLogs.length);

        await service.findAll(skip, take);

        expect(prisma.auditLog.findMany).toHaveBeenCalledWith({
          skip,
          take,
          orderBy: { createdAt: 'desc' },
        });
      });

      it('当 take 为 undefined 时，应该使用默认值 50', async () => {
        const skip = 0;
        const defaultTake = 50;

        jest.spyOn(prisma.auditLog, 'findMany').mockResolvedValue(mockAuditLogs);
        jest.spyOn(prisma.auditLog, 'count').mockResolvedValue(mockAuditLogs.length);

        await service.findAll(skip, undefined);

        expect(prisma.auditLog.findMany).toHaveBeenCalledWith({
          skip,
          take: defaultTake,
          orderBy: { createdAt: 'desc' },
        });
      });

      it('当 take 为 0 时，应该使用默认值 50（因为 0 是 falsy）', async () => {
        const skip = 0;
        const take = 0;
        const defaultTake = 50;

        jest.spyOn(prisma.auditLog, 'findMany').mockResolvedValue([]);
        jest.spyOn(prisma.auditLog, 'count').mockResolvedValue(0);

        await service.findAll(skip, take);

        expect(prisma.auditLog.findMany).toHaveBeenCalledWith({
          skip,
          take: defaultTake,
          orderBy: { createdAt: 'desc' },
        });
      });

      it('当 skip 和 take 都为 undefined 时，应该使用默认值', async () => {
        const defaultSkip = 0;
        const defaultTake = 50;

        jest.spyOn(prisma.auditLog, 'findMany').mockResolvedValue(mockAuditLogs);
        jest.spyOn(prisma.auditLog, 'count').mockResolvedValue(mockAuditLogs.length);

        const result = await service.findAll();

        expect(prisma.auditLog.findMany).toHaveBeenCalledWith({
          skip: defaultSkip,
          take: defaultTake,
          orderBy: { createdAt: 'desc' },
        });
        expect(result.skip).toBe(defaultSkip);
        expect(result.take).toBe(defaultTake);
      });

      it('当没有审计日志时，应该返回空数组和总数 0', async () => {
        jest.spyOn(prisma.auditLog, 'findMany').mockResolvedValue([]);
        jest.spyOn(prisma.auditLog, 'count').mockResolvedValue(0);

        const result = await service.findAll();

        expect(result.data).toEqual([]);
        expect(result.total).toBe(0);
      });
    });
  });

  describe('findByUserId', () => {
    describe('主路径 - 按用户查询', () => {
      it('应该返回指定用户的所有审计日志，按创建时间降序排列', async () => {
        const userId = 'user-1';
        const userLogs = mockAuditLogs.filter((log) => log.userId === userId);

        jest.spyOn(prisma.auditLog, 'findMany').mockResolvedValue(userLogs);

        const result = await service.findByUserId(userId);

        expect(prisma.auditLog.findMany).toHaveBeenCalledWith({
          where: { userId },
          orderBy: { createdAt: 'desc' },
        });
        expect(result).toEqual(userLogs);
        expect(result.every((log) => log.userId === userId)).toBe(true);
      });
    });

    describe('边界路径 - 空结果', () => {
      it('当用户没有审计日志时，应该返回空数组', async () => {
        const userId = 'non-existent-user';

        jest.spyOn(prisma.auditLog, 'findMany').mockResolvedValue([]);

        const result = await service.findByUserId(userId);

        expect(result).toEqual([]);
      });
    });
  });
});

import { Controller, Get, UseGuards, Query, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AuditLogsService } from './audit-logs.service';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '@prisma/client';

@Controller('audit-logs')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class AuditLogsController {
  constructor(private readonly auditLogsService: AuditLogsService) {}

  @Get()
  @Roles(Role.ADMIN)
  findAll(
    @Query('skip') skip: string,
    @Query('take') take: string,
  ) {
    const skipNum = skip ? parseInt(skip, 10) : 0;
    const takeNum = take ? parseInt(take, 10) : 50;
    return this.auditLogsService.findAll(skipNum, takeNum);
  }

  @Get('me')
  @Roles(Role.EMPLOYEE, Role.FINANCE, Role.ADMIN)
  findMyLogs(@Request() req) {
    const user = req.user;
    return this.auditLogsService.findByUserId(user.userId);
  }
}

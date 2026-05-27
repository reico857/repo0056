import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ChangeRequestsService } from './change-requests.service';
import { SubmitChangeDto } from './dto/submit-change.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role, ChangeStatus } from '@prisma/client';

@Controller('change-requests')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class ChangeRequestsController {
  constructor(
    private readonly changeRequestsService: ChangeRequestsService,
  ) {}

  @Post('submit-bank-card')
  @Roles(Role.EMPLOYEE, Role.FINANCE, Role.ADMIN)
  submitBankCardChange(@Body() submitChangeDto: SubmitChangeDto, @Request() req) {
    const user = req.user;
    return this.changeRequestsService.submitBankCardChange(
      user.employeeId,
      user.userId,
      submitChangeDto,
    );
  }

  @Post(':id/withdraw')
  @Roles(Role.EMPLOYEE, Role.FINANCE, Role.ADMIN)
  withdrawRequest(@Param('id') requestId: string, @Request() req) {
    const user = req.user;
    return this.changeRequestsService.withdrawRequest(
      requestId,
      user.employeeId,
    );
  }

  @Get('me')
  @Roles(Role.EMPLOYEE, Role.FINANCE, Role.ADMIN)
  getMyRequests(@Query('status') status: string, @Request() req) {
    const user = req.user;
    const changeStatus = status ? (status as ChangeStatus) : undefined;
    return this.changeRequestsService.getMyRequests(
      user.employeeId,
      user.role,
      changeStatus,
    );
  }

  @Get('history')
  @Roles(Role.EMPLOYEE, Role.FINANCE, Role.ADMIN)
  getHistory(
    @Query('employeeId') employeeId: string,
    @Request() req,
  ) {
    const user = req.user;
    return this.changeRequestsService.getHistory(
      user.employeeId,
      user.role,
      employeeId,
    );
  }

  @Get(':id')
  @Roles(Role.EMPLOYEE, Role.FINANCE, Role.ADMIN)
  getRequestById(@Param('id') requestId: string, @Request() req) {
    const user = req.user;
    return this.changeRequestsService.getRequestById(
      requestId,
      user.role,
      user.employeeId,
    );
  }
}

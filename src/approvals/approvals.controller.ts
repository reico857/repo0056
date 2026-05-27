import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApprovalsService } from './approvals.service';
import { RejectRequestDto } from './dto/reject-request.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '@prisma/client';

@Controller('approvals')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class ApprovalsController {
  constructor(private readonly approvalsService: ApprovalsService) {}

  @Get('pending')
  @Roles(Role.FINANCE, Role.ADMIN)
  getPendingRequests(@Request() req) {
    const user = req.user;
    return this.approvalsService.getPendingRequests(user.role);
  }

  @Post(':id/approve')
  @Roles(Role.FINANCE, Role.ADMIN)
  approveRequest(@Param('id') requestId: string, @Request() req) {
    const user = req.user;
    return this.approvalsService.approveRequest(
      requestId,
      user.userId,
      user.role,
    );
  }

  @Post(':id/reject')
  @Roles(Role.FINANCE, Role.ADMIN)
  rejectRequest(
    @Param('id') requestId: string,
    @Body() rejectRequestDto: RejectRequestDto,
    @Request() req,
  ) {
    const user = req.user;
    return this.approvalsService.rejectRequest(
      requestId,
      user.userId,
      rejectRequestDto,
      user.role,
    );
  }
}

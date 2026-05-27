import { Controller, Get, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { SensitiveProfilesService } from './sensitive-profiles.service';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '@prisma/client';

@Controller('sensitive-profiles')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class SensitiveProfilesController {
  constructor(
    private readonly sensitiveProfilesService: SensitiveProfilesService,
  ) {}

  @Get('me')
  @Roles(Role.EMPLOYEE, Role.FINANCE, Role.ADMIN)
  getMyProfile(@Request() req) {
    const user = req.user;
    return this.sensitiveProfilesService.findMyProfile(
      user.employeeId,
      user.role,
    );
  }
}

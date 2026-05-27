import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { SensitiveProfilesModule } from './sensitive-profiles/sensitive-profiles.module';
import { ChangeRequestsModule } from './change-requests/change-requests.module';
import { ApprovalsModule } from './approvals/approvals.module';
import { AuditLogsModule } from './audit-logs/audit-logs.module';
import { EmployeesModule } from './employees/employees.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    AuthModule,
    SensitiveProfilesModule,
    ChangeRequestsModule,
    ApprovalsModule,
    AuditLogsModule,
    EmployeesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

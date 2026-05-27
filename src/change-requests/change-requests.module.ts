import { Module } from '@nestjs/common';
import { ChangeRequestsService } from './change-requests.service';
import { ChangeRequestsController } from './change-requests.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { MockBankProvider } from '../common/providers/mock-bank.provider';

@Module({
  imports: [PrismaModule],
  controllers: [ChangeRequestsController],
  providers: [ChangeRequestsService, MockBankProvider],
  exports: [ChangeRequestsService],
})
export class ChangeRequestsModule {}

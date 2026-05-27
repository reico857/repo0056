import { Module } from '@nestjs/common';
import { SensitiveProfilesService } from './sensitive-profiles.service';
import { SensitiveProfilesController } from './sensitive-profiles.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [SensitiveProfilesController],
  providers: [SensitiveProfilesService],
  exports: [SensitiveProfilesService],
})
export class SensitiveProfilesModule {}

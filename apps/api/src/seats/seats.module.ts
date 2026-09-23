import { Module } from '@nestjs/common';
import { SeatsController } from './seats.controller';
import { SeatsService } from './seats.service';
import { RateLimitModule } from '../rate-limit/rate-limit.module';
import { JwtModule } from '@nestjs/jwt';

@Module({
  imports: [RateLimitModule, JwtModule.register({})],
  controllers: [SeatsController],
  providers: [SeatsService],
  exports: [SeatsService],
})
export class SeatsModule {}

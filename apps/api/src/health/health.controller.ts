import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Response } from 'express';
import { PrismaService } from '../database/prisma.service';
import { RedisService } from '../redis/redis.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService
  ) {}

  @Get()
  @ApiOperation({ summary: 'System liveness and readiness check' })
  @ApiResponse({ status: 200, description: 'All systems operational' })
  async checkGeneral(@Res() res: Response) {
    const isDbHealthy = await this.prisma.isHealthy();
    const isRedisHealthy = await this.redis.isHealthy();
    const allHealthy = isDbHealthy && isRedisHealthy;

    const payload = {
      status: allHealthy ? 'UP' : 'DOWN',
      services: {
        database: isDbHealthy ? 'UP' : 'DOWN',
        redis: isRedisHealthy ? 'UP' : 'DOWN',
      },
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    };

    return res
      .status(allHealthy ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE)
      .json(payload);
  }

  @Get('database')
  @ApiOperation({ summary: 'PostgreSQL health check' })
  async checkDatabase(@Res() res: Response) {
    const isDbHealthy = await this.prisma.isHealthy();
    return res
      .status(isDbHealthy ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE)
      .json({
        service: 'PostgreSQL',
        status: isDbHealthy ? 'UP' : 'DOWN',
        timestamp: new Date().toISOString(),
      });
  }

  @Get('redis')
  @ApiOperation({ summary: 'Redis health check' })
  async checkRedis(@Res() res: Response) {
    const isRedisHealthy = await this.redis.isHealthy();
    return res
      .status(isRedisHealthy ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE)
      .json({
        service: 'Redis',
        status: isRedisHealthy ? 'UP' : 'DOWN',
        timestamp: new Date().toISOString(),
      });
  }
}

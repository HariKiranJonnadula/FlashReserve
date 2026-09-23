import { Controller, Get, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsOptional, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { ClusterService, ClusterScalingState } from './cluster.service';

export class SimulateLoadDto {
  @ApiProperty({ description: 'Simulated concurrent active users (5 to 2000)', example: 350 })
  @IsOptional()
  @IsNumber()
  @Min(5)
  @Max(2000)
  @Type(() => Number)
  concurrentUsers?: number;
}

@ApiTags('Cluster & Autoscaling')
@Controller('api/v1/cluster')
export class ClusterController {
  constructor(private readonly clusterService: ClusterService) {}

  @Get('scaling-state')
  @ApiOperation({ summary: 'Get live Kubernetes Pod fleet status and HPA telemetry' })
  @ApiResponse({ status: 200, description: 'Current cluster scaling state and Pod list' })
  getScalingState(): ClusterScalingState {
    return this.clusterService.getScalingState();
  }

  @Post('simulate-load')
  @ApiOperation({ summary: 'Simulate concurrent user traffic rush to trigger HPA scaling' })
  @ApiResponse({ status: 200, description: 'Updated cluster scaling state after load adjustment' })
  simulateLoad(@Body() dto: SimulateLoadDto): ClusterScalingState {
    const users = Number(dto?.concurrentUsers) || 25;
    return this.clusterService.simulateLoad(users);
  }
}

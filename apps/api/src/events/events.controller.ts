import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { EventsService } from './events.service';
import { RateLimit } from '../rate-limit/rate-limit.decorator';
import { RateLimitGuard } from '../rate-limit/rate-limit.guard';

@ApiTags('Events')
@Controller('api/v1/events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  @UseGuards(RateLimitGuard)
  @RateLimit({ max: 100, windowMs: 60000, keyPrefix: 'events_list' })
  @ApiOperation({ summary: 'List all active events with live inventory summary' })
  @ApiResponse({ status: 200, description: 'Events retrieved successfully' })
  async getEvents() {
    return this.eventsService.findAll();
  }

  @Get(':id')
  @UseGuards(RateLimitGuard)
  @RateLimit({ max: 100, windowMs: 60000, keyPrefix: 'events_detail' })
  @ApiOperation({ summary: 'Get details for a specific event' })
  @ApiResponse({ status: 200, description: 'Event details retrieved' })
  async getEventById(@Param('id') id: string) {
    return this.eventsService.findOne(id);
  }
}

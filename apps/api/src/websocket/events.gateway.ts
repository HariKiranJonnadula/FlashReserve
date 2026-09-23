import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { RedisService } from '../redis/redis.service';
import {
  SeatHeldSocketPayload,
  SeatReleasedSocketPayload,
  SeatBookedSocketPayload,
  SocketEventType,
} from '@flash-reserve/shared-types';

export const REDIS_EVENTS_CHANNEL = 'events:broadcast';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
  path: '/socket.io',
})
export class EventsGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(EventsGateway.name);

  constructor(private readonly redisService: RedisService) {}

  afterInit(server: Server) {
    this.logger.log('⚡ WebSocket Gateway Initialized');
    this.setupRedisSubscriber();
  }

  handleConnection(client: Socket) {
    const eventId = client.handshake.query.eventId as string;
    if (eventId) {
      client.join(`event:${eventId}`);
      this.logger.log(`Client [${client.id}] joined room: event:${eventId}`);
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client [${client.id}] disconnected`);
  }

  @SubscribeMessage('subscribe_event')
  handleSubscribeEvent(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { eventId: string }
  ) {
    if (data?.eventId) {
      client.join(`event:${data.eventId}`);
      client.emit('subscribed', { eventId: data.eventId, success: true });
    }
  }

  @SubscribeMessage('unsubscribe_event')
  handleUnsubscribeEvent(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { eventId: string }
  ) {
    if (data?.eventId) {
      client.leave(`event:${data.eventId}`);
    }
  }

  @SubscribeMessage('ping_timer')
  handlePingTimer(@ConnectedSocket() client: Socket) {
    client.emit('timer_sync', {
      type: SocketEventType.TIMER_SYNC,
      serverTime: Date.now(),
    });
  }

  private setupRedisSubscriber() {
    const sub = this.redisService.getSubClient();
    if (!sub) {
      this.logger.warn('Redis subscriber client unavailable during setup');
      return;
    }
    sub.subscribe(REDIS_EVENTS_CHANNEL, (err) => {
      if (err) {
        this.logger.error(`❌ Failed to subscribe to Redis events channel: ${err.message}`);
      } else {
        this.logger.log(`📡 Subscribed to Redis Pub/Sub channel: ${REDIS_EVENTS_CHANNEL}`);
      }
    });

    sub.on('message', (channel, message) => {
      if (channel === REDIS_EVENTS_CHANNEL) {
        try {
          const payload = JSON.parse(message);
          this.broadcastToRoom(payload);
        } catch (e) {
          this.logger.error(`Error decoding Redis Pub/Sub message: ${e.message}`);
        }
      }
    });
  }

  private broadcastToRoom(payload: any) {
    if (payload?.eventId) {
      this.server.to(`event:${payload.eventId}`).emit(payload.type, payload);
    } else {
      this.server.emit(payload.type, payload);
    }
  }

  // Helper method for local triggers if needed
  async broadcastSeatHeld(payload: SeatHeldSocketPayload) {
    await this.redisService.publishEvent(REDIS_EVENTS_CHANNEL, payload);
  }

  async broadcastSeatReleased(payload: SeatReleasedSocketPayload) {
    await this.redisService.publishEvent(REDIS_EVENTS_CHANNEL, payload);
  }

  async broadcastSeatBooked(payload: SeatBookedSocketPayload) {
    await this.redisService.publishEvent(REDIS_EVENTS_CHANNEL, payload);
  }
}

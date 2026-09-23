import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import {
  HOLD_SEAT_LUA,
  RELEASE_SEAT_LUA,
  CONFIRM_SEAT_LUA,
  RATE_LIMIT_LUA,
  RELEASE_LOCK_LUA,
  RateLimitResult,
} from '@flash-reserve/lua-scripts';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis;
  private pubClient: Redis;
  private subClient: Redis;

  constructor(private readonly configService: ConfigService) {
    this.initClients();
  }

  private initClients() {
    if (this.client) return;

    const redisUrl = this.configService.get<string>('redis.url') || 'redis://localhost:6379';
    const redisHost = this.configService.get<string>('redis.host') || 'localhost';
    const redisPort = this.configService.get<number>('redis.port') || 6379;
    const redisPassword = this.configService.get<string>('redis.password');

    const isCloudUrl = redisUrl && !redisUrl.includes('localhost');

    const options: any = isCloudUrl
      ? {
          retryStrategy: (times: number) => Math.min(times * 100, 3000),
          maxRetriesPerRequest: 3,
        }
      : {
          host: redisHost,
          port: redisPort,
          password: redisPassword || undefined,
          lazyConnect: false,
          retryStrategy: (times: number) => Math.min(times * 100, 3000),
          maxRetriesPerRequest: 3,
        };

    this.client = isCloudUrl ? new Redis(redisUrl, options) : new Redis(options);
    this.pubClient = isCloudUrl ? new Redis(redisUrl, options) : new Redis(options);
    this.subClient = isCloudUrl ? new Redis(redisUrl, options) : new Redis(options);


    this.client.on('connect', () => this.logger.log('✅ Connected to Redis (Primary)'));
    this.client.on('error', (err) => this.logger.error('❌ Redis Primary Error:', err.message));

    this.registerLuaScripts();
  }

  onModuleInit() {
    this.initClients();
  }

  onModuleDestroy() {
    this.client?.disconnect();
    this.pubClient?.disconnect();
    this.subClient?.disconnect();
    this.logger.log('🔌 Disconnected from Redis instances');
  }

  private registerLuaScripts() {
    // Register custom commands on the Redis client instance
    this.client.defineCommand('holdSeat', {
      numberOfKeys: 2,
      lua: HOLD_SEAT_LUA,
    });

    this.client.defineCommand('releaseSeat', {
      numberOfKeys: 2,
      lua: RELEASE_SEAT_LUA,
    });

    this.client.defineCommand('confirmSeat', {
      numberOfKeys: 2,
      lua: CONFIRM_SEAT_LUA,
    });

    this.client.defineCommand('slidingRateLimit', {
      numberOfKeys: 1,
      lua: RATE_LIMIT_LUA,
    });

    this.client.defineCommand('releaseLock', {
      numberOfKeys: 1,
      lua: RELEASE_LOCK_LUA,
    });
  }

  // Atomic distributed lock acquisition: SET lock:seat:<seatId> <userId> NX PX 3000
  async acquireLock(key: string, value: string, ttlMs: number = 3000): Promise<boolean> {
    const result = await this.client.set(key, value, 'PX', ttlMs, 'NX');
    return result === 'OK';
  }

  // Safe lock release via atomic Lua script verifying ownership
  async releaseLock(key: string, value: string): Promise<boolean> {
    const result = await (this.client as any).releaseLock(key, value);
    return result === 1;
  }

  // Add seat to Redis seat_expiry_queue sorted set (epoch seconds)
  async addToExpiryQueue(seatId: string, expiresAtEpochSec: number): Promise<number> {
    return this.client.zadd('seat_expiry_queue', expiresAtEpochSec, seatId);
  }

  // Remove seat from Redis seat_expiry_queue sorted set
  async removeFromExpiryQueue(seatId: string): Promise<number> {
    return this.client.zrem('seat_expiry_queue', seatId);
  }

  getClient(): Redis {
    return this.client;
  }

  getPubClient(): Redis {
    return this.pubClient;
  }

  getSubClient(): Redis {
    return this.subClient;
  }

  // Key builders
  getSeatKey(eventId: string, seatId: string): string {
    return `event:${eventId}:seat:${seatId}`;
  }

  getHoldExpiryKey(eventId: string): string {
    return `event:${eventId}:hold-expiry`;
  }

  // Atomic Lua wrapper: Hold Seat
  async holdSeat(params: {
    eventId: string;
    seatId: string;
    userId: string;
    holdToken: string;
    expiresAt: number;
    ttlSeconds: number;
    price: number;
  }): Promise<boolean> {
    const seatKey = this.getSeatKey(params.eventId, params.seatId);
    const expiryKey = this.getHoldExpiryKey(params.eventId);
    const now = Date.now();

    const result = await (this.client as any).holdSeat(
      seatKey,
      expiryKey,
      params.userId,
      params.holdToken,
      params.expiresAt.toString(),
      params.ttlSeconds.toString(),
      params.seatId,
      params.price.toString(),
      now.toString()
    );

    return result === 1;
  }

  // Atomic Lua wrapper: Release Seat
  async releaseSeat(params: {
    eventId: string;
    seatId: string;
    holdToken?: string;
  }): Promise<boolean> {
    const seatKey = this.getSeatKey(params.eventId, params.seatId);
    const expiryKey = this.getHoldExpiryKey(params.eventId);
    const token = params.holdToken || '*';

    const result = await (this.client as any).releaseSeat(
      seatKey,
      expiryKey,
      token,
      params.seatId
    );

    return result === 1;
  }

  // Atomic Lua wrapper: Confirm Seat
  async confirmSeat(params: {
    eventId: string;
    seatId: string;
    userId: string;
    holdToken: string;
  }): Promise<{ success: boolean; errorCode?: string }> {
    const seatKey = this.getSeatKey(params.eventId, params.seatId);
    const expiryKey = this.getHoldExpiryKey(params.eventId);
    const now = Date.now();

    const result = await (this.client as any).confirmSeat(
      seatKey,
      expiryKey,
      params.userId,
      params.holdToken,
      params.seatId,
      now.toString()
    );

    if (result === 1) return { success: true };
    if (result === -1) return { success: false, errorCode: 'SEAT_NOT_HELD' };
    if (result === -2) return { success: false, errorCode: 'HOLD_NOT_OWNED' };
    if (result === -3) return { success: false, errorCode: 'INVALID_HOLD_TOKEN' };
    if (result === -4) return { success: false, errorCode: 'SEAT_ALREADY_BOOKED' };
    if (result === -5) return { success: false, errorCode: 'HOLD_EXPIRED' };
    return { success: false, errorCode: 'INTERNAL_ERROR' };
  }

  // Atomic Lua wrapper: Rate Limiter
  async checkRateLimit(
    key: string,
    windowMs: number,
    maxRequests: number,
    requestId: string
  ): Promise<RateLimitResult> {
    const now = Date.now();
    const result = await (this.client as any).slidingRateLimit(
      `ratelimit:${key}`,
      now.toString(),
      windowMs.toString(),
      maxRequests.toString(),
      requestId
    );

    const [allowed, remaining, retryAfterSeconds] = result;
    return {
      allowed: allowed === 1,
      remaining: Number(remaining),
      retryAfterSeconds: Number(retryAfterSeconds),
    };
  }

  // Publish Event
  async publishEvent(channel: string, payload: any): Promise<number> {
    return this.pubClient.publish(channel, JSON.stringify(payload));
  }

  // Health check
  async isHealthy(): Promise<boolean> {
    try {
      const pong = await this.client.ping();
      return pong === 'PONG';
    } catch {
      return false;
    }
  }
}

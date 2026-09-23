import Redis from 'ioredis';
import { config } from './config';
import { RELEASE_SEAT_LUA } from '@flash-reserve/lua-scripts';

const isCloudUrl = config.redisUrl && !config.redisUrl.includes('localhost');

const redisOptions = isCloudUrl
  ? {
      retryStrategy: (times: number) => Math.min(times * 100, 3000),
      maxRetriesPerRequest: 3,
    }
  : {
      host: config.redisHost,
      port: config.redisPort,
      password: config.redisPassword,
      retryStrategy: (times: number) => Math.min(times * 100, 3000),
      maxRetriesPerRequest: 3,
    };

export const redis = isCloudUrl ? new Redis(config.redisUrl, redisOptions) : new Redis(redisOptions);
export const pubRedis = isCloudUrl ? new Redis(config.redisUrl, redisOptions) : new Redis(redisOptions);

// Register custom Lua release script
redis.defineCommand('releaseSeat', {
  numberOfKeys: 2,
  lua: RELEASE_SEAT_LUA,
});


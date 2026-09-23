import * as fs from 'fs';
import * as path from 'path';

// Load raw lua script contents
export const HOLD_SEAT_LUA = `
local status = redis.call("HGET", KEYS[1], "status")
local currentExpiresAt = redis.call("HGET", KEYS[1], "expiresAt")
local currentTime = tonumber(ARGV[7]) or 0

if status == "CONFIRMED" then
    return 0
end

if status == "HELD" then
    if currentExpiresAt and currentTime < tonumber(currentExpiresAt) then
        return 0
    end
    local oldToken = redis.call("HGET", KEYS[1], "holdToken")
    if oldToken then
        redis.call("ZREM", KEYS[2], ARGV[5] .. ":" .. oldToken)
    end
end

redis.call("HSET", KEYS[1],
    "status", "HELD",
    "userId", ARGV[1],
    "holdToken", ARGV[2],
    "expiresAt", ARGV[3],
    "price", ARGV[6],
    "seatId", ARGV[5]
)

redis.call("EXPIRE", KEYS[1], tonumber(ARGV[4]))

local zsetMember = ARGV[5] .. ":" .. ARGV[2]
redis.call("ZADD", KEYS[2], tonumber(ARGV[3]), zsetMember)

return 1
`;

export const RELEASE_SEAT_LUA = `
local status = redis.call("HGET", KEYS[1], "status")
local currentToken = redis.call("HGET", KEYS[1], "holdToken")

if status == "CONFIRMED" then
    return -1
end

if status == "HELD" then
    if ARGV[1] == "*" or currentToken == ARGV[1] then
        redis.call("DEL", KEYS[1])
        if currentToken then
            redis.call("ZREM", KEYS[2], ARGV[2] .. ":" .. currentToken)
        end
        return 1
    end
end

return 0
`;

export const RELEASE_LOCK_LUA = `
if redis.call("get", KEYS[1]) == ARGV[1] then
    return redis.call("del", KEYS[1])
else
    return 0
end
`;

export const CONFIRM_SEAT_LUA = `
local status = redis.call("HGET", KEYS[1], "status")
local currentUserId = redis.call("HGET", KEYS[1], "userId")
local currentToken = redis.call("HGET", KEYS[1], "holdToken")
local expiresAt = redis.call("HGET", KEYS[1], "expiresAt")
local currentTime = tonumber(ARGV[4]) or 0

if status == "CONFIRMED" then
    return -4
end

if status ~= "HELD" then
    return -1
end

if currentUserId ~= ARGV[1] then
    return -2
end

if currentToken ~= ARGV[2] then
    return -3
end

if expiresAt and currentTime > tonumber(expiresAt) then
    return -5
end

redis.call("HSET", KEYS[1], "status", "CONFIRMED")
redis.call("PERSIST", KEYS[1])

local zsetMember = ARGV[3] .. ":" .. ARGV[2]
redis.call("ZREM", KEYS[2], zsetMember)

return 1
`;

export const RATE_LIMIT_LUA = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local windowMs = tonumber(ARGV[2])
local maxRequests = tonumber(ARGV[3])
local member = ARGV[4]

local clearBefore = now - windowMs
redis.call("ZREMRANGEBYSCORE", key, "-inf", clearBefore)

local currentCount = redis.call("ZCARD", key)

if currentCount < maxRequests then
    redis.call("ZADD", key, now, member)
    redis.call("PEXPIRE", key, windowMs)
    local remaining = maxRequests - currentCount - 1
    return {1, remaining, math.floor(windowMs / 1000)}
else
    local oldest = redis.call("ZRANGE", key, 0, 0, "WITHSCORES")
    local retryAfter = 1
    if oldest and #oldest >= 2 then
        local oldestScore = tonumber(oldest[2])
        retryAfter = math.max(1, math.ceil((oldestScore + windowMs - now) / 1000))
    end
    return {0, 0, retryAfter}
end
`;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

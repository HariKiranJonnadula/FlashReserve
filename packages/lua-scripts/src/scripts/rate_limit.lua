-- ATOMIC SLIDING WINDOW RATE LIMITER SCRIPT
-- KEYS[1]: ratelimit:{key}
-- ARGV[1]: currentTime (timestamp in ms)
-- ARGV[2]: windowMs (e.g. 60000)
-- ARGV[3]: maxRequests (e.g. 10)
-- ARGV[4]: uniqueRequestId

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

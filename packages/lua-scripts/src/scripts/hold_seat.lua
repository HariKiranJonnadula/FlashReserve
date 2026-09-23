-- HOLD SEAT ATOMIC SCRIPT
-- KEYS[1]: event:{eventId}:seat:{seatId}
-- KEYS[2]: event:{eventId}:hold-expiry
-- ARGV[1]: userId
-- ARGV[2]: holdToken
-- ARGV[3]: expiresAt (timestamp in ms)
-- ARGV[4]: ttlSeconds (e.g. 600)
-- ARGV[5]: seatId
-- ARGV[6]: price
-- ARGV[7]: currentTime (timestamp in ms)

local status = redis.call("HGET", KEYS[1], "status")
local currentExpiresAt = redis.call("HGET", KEYS[1], "expiresAt")
local currentTime = tonumber(ARGV[7]) or 0

if status == "CONFIRMED" then
    return 0 -- Conflict: already booked permanently
end

if status == "HELD" then
    if currentExpiresAt and currentTime < tonumber(currentExpiresAt) then
        return 0 -- Conflict: currently held by an active user
    end
    -- If current hold is expired, allow takeover and clean previous ZSET entry
    local oldToken = redis.call("HGET", KEYS[1], "holdToken")
    if oldToken then
        redis.call("ZREM", KEYS[2], ARGV[5] .. ":" .. oldToken)
    end
end

-- Atomically transition to HELD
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

return 1 -- Success

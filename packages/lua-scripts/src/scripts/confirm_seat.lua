-- CONFIRM SEAT ATOMIC SCRIPT
-- KEYS[1]: event:{eventId}:seat:{seatId}
-- KEYS[2]: event:{eventId}:hold-expiry
-- ARGV[1]: userId
-- ARGV[2]: holdToken
-- ARGV[3]: seatId
-- ARGV[4]: currentTime (timestamp in ms)

local status = redis.call("HGET", KEYS[1], "status")
local currentUserId = redis.call("HGET", KEYS[1], "userId")
local currentToken = redis.call("HGET", KEYS[1], "holdToken")
local expiresAt = redis.call("HGET", KEYS[1], "expiresAt")
local currentTime = tonumber(ARGV[4]) or 0

if status == "CONFIRMED" then
    return -4 -- Already confirmed
end

if status ~= "HELD" then
    return -1 -- Not currently held
end

if currentUserId ~= ARGV[1] then
    return -2 -- Hold belongs to another user
end

if currentToken ~= ARGV[2] then
    return -3 -- Hold token mismatch
end

if expiresAt and currentTime > tonumber(expiresAt) then
    return -5 -- Hold has expired
end

-- Transition state in Redis to permanent CONFIRMED
redis.call("HSET", KEYS[1], "status", "CONFIRMED")
redis.call("PERSIST", KEYS[1]) -- Remove TTL

-- Clean up hold expiry queue
local zsetMember = ARGV[3] .. ":" .. ARGV[2]
redis.call("ZREM", KEYS[2], zsetMember)

return 1 -- Success

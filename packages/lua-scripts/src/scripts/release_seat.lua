-- RELEASE SEAT ATOMIC SCRIPT
-- KEYS[1]: event:{eventId}:seat:{seatId}
-- KEYS[2]: event:{eventId}:hold-expiry
-- ARGV[1]: holdToken (or "*" for wildcard / worker forced release)
-- ARGV[2]: seatId

local status = redis.call("HGET", KEYS[1], "status")
local currentToken = redis.call("HGET", KEYS[1], "holdToken")

-- If seat is already CONFIRMED, never release
if status == "CONFIRMED" then
    return -1
end

if status == "HELD" then
    if ARGV[1] == "*" or currentToken == ARGV[1] then
        redis.call("DEL", KEYS[1])
        if currentToken then
            redis.call("ZREM", KEYS[2], ARGV[2] .. ":" .. currentToken)
        end
        return 1 -- Success
    end
end

return 0 -- Not held or token mismatch

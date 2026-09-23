describe('Distributed Rate Limiter Unit Tests', () => {
  class SlidingWindowRateLimiterMock {
    private requests: number[] = [];
    constructor(private windowMs: number, private maxRequests: number) {}

    check(currentTime: number): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
      const clearBefore = currentTime - this.windowMs;
      this.requests = this.requests.filter((t) => t > clearBefore);

      if (this.requests.length < this.maxRequests) {
        this.requests.push(currentTime);
        return {
          allowed: true,
          remaining: this.maxRequests - this.requests.length,
          retryAfterSeconds: Math.floor(this.windowMs / 1000),
        };
      }

      const oldest = this.requests[0];
      const retryAfterSeconds = Math.max(1, Math.ceil((oldest + this.windowMs - currentTime) / 1000));
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds,
      };
    }
  }

  it('should allow up to max requests within the sliding window', () => {
    const limiter = new SlidingWindowRateLimiterMock(60000, 10); // 10 req / min
    const now = 1000000;

    for (let i = 0; i < 10; i++) {
      const res = limiter.check(now + i * 100);
      expect(res.allowed).toBe(true);
      expect(res.remaining).toBe(9 - i);
    }

    // 11th request should be rejected
    const rejected = limiter.check(now + 1500);
    expect(rejected.allowed).toBe(false);
    expect(rejected.remaining).toBe(0);
    expect(rejected.retryAfterSeconds).toBeGreaterThan(0);
  });

  it('should reset quota after the window period passes', () => {
    const limiter = new SlidingWindowRateLimiterMock(60000, 5);
    const start = 1000000;

    for (let i = 0; i < 5; i++) {
      limiter.check(start + i * 100);
    }

    expect(limiter.check(start + 1000).allowed).toBe(false);

    // Advance time by 61 seconds
    const later = start + 61000;
    const res = limiter.check(later);
    expect(res.allowed).toBe(true);
    expect(res.remaining).toBe(4);
  });
});

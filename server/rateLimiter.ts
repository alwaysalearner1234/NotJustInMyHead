export interface RateLimiterOptions {
  limit: number;
  windowMs: number;
}

export interface RateLimiter {
  allow(clientId: string, now: number): boolean;
}

/**
 * Sliding-window rate limiter. A request is allowed only if fewer than
 * `limit` previously allowed requests from the same client fall within the
 * preceding `windowMs`. Rejected requests are not counted.
 */
export function createRateLimiter(
  options: RateLimiterOptions = { limit: 10, windowMs: 60000 },
): RateLimiter {
  const { limit, windowMs } = options;
  const allowed = new Map<string, number[]>();

  return {
    allow(clientId: string, now: number): boolean {
      const prior = allowed.get(clientId) ?? [];
      // Keep timestamps within the window (now - windowMs, now].
      const recent = prior.filter((t) => t > now - windowMs);
      if (recent.length >= limit) {
        allowed.set(clientId, recent);
        return false;
      }
      recent.push(now);
      allowed.set(clientId, recent);
      return true;
    },
  };
}

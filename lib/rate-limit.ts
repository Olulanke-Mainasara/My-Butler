import "server-only";

/**
 * Sliding-window rate limiter kept in this server instance's memory.
 *
 * Enough to stop one account from hammering the Gemini key from a script,
 * but not a hard guarantee: every serverless instance has its own memory, so
 * the effective limit grows with the number of warm instances, and it resets
 * on each deploy. A database- or Redis-backed counter is the durable fix.
 */
const hitsByKey = new Map<string, number[]>();

// Keys of users who stopped sending requests would otherwise live forever.
const SWEEP_THRESHOLD = 5_000;

function sweep(now: number, windowMs: number) {
  for (const [key, hits] of hitsByKey) {
    if (hits.length === 0 || now - hits[hits.length - 1] >= windowMs) {
      hitsByKey.delete(key);
    }
  }
}

export function checkRateLimit(
  key: string,
  { limit, windowMs }: { limit: number; windowMs: number },
): { allowed: true } | { allowed: false; retryAfterSeconds: number } {
  const now = Date.now();
  if (hitsByKey.size > SWEEP_THRESHOLD) sweep(now, windowMs);

  const recent = (hitsByKey.get(key) ?? []).filter(
    (time) => now - time < windowMs,
  );

  if (recent.length >= limit) {
    hitsByKey.set(key, recent);
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((windowMs - (now - recent[0])) / 1000),
    };
  }

  recent.push(now);
  hitsByKey.set(key, recent);
  return { allowed: true };
}

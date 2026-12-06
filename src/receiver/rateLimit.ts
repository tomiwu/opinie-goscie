export type RateLimiter = {
  allow(clientIp: string, now: Date, limitPerHour: number): boolean;
};

export function createRateLimiter(): RateLimiter {
  const hits = new Map<string, number[]>();
  return {
    allow(clientIp: string, now: Date, limitPerHour: number): boolean {
      const windowStart = now.getTime() - 60 * 60 * 1000;
      const recent = (hits.get(clientIp) ?? []).filter((t) => t > windowStart);
      if (recent.length >= limitPerHour) {
        hits.set(clientIp, recent);
        return false;
      }
      recent.push(now.getTime());
      hits.set(clientIp, recent);
      return true;
    },
  };
}

import "dotenv/config";
import { createClient } from "redis";

const rawRedisUrl = process.env.REDIS_URL?.trim();

function buildRedisSocketOptions(url?: string) {
  const reconnectStrategy = (retries: number) =>
    retries >= 3 ? false : retries * 250;

  if (!url) return { reconnectStrategy };

  try {
    const parsed = new URL(url);
    if (parsed.protocol === "rediss:") {
      return {
        tls: true as const,
        servername: parsed.hostname,
        reconnectStrategy,
      };
    }
  } catch {
    // Let redis report invalid URL clearly during connect()
  }

  return { reconnectStrategy };
}

const redis = createClient({
  url: rawRedisUrl,
  socket: buildRedisSocketOptions(rawRedisUrl),
});

redis.on("error", (err) => {
  console.error("Redis error:", err.message);
});

export async function connectRedis() {
  if (!rawRedisUrl) {
    console.log("REDIS_URL not set — skipping Redis cache");
    return;
  }
  if (!redis.isOpen) {
    await redis.connect();
    console.log("Redis connected successfully");
  }
}

export async function clearUserReportsCache(userId: string) {
  if (!redis.isReady) return;

  try {
    const keys: string[] = [];
    for await (const batch of redis.scanIterator({
      MATCH: `reports:${userId}:*`,
      COUNT: 100,
    })) {
      if (Array.isArray(batch)) {
        keys.push(...batch);
      } else {
        keys.push(batch);
      }
    }

    if (keys.length > 0) {
      await redis.del(keys);
    }
  } catch (err) {
    console.error("Failed to clear report cache:", err);
  }
}

export default redis;

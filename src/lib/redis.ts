import { Redis } from '@upstash/redis';

const redisUrl = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const redisToken = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

// Wspólny klient Redis do galerii i cache'owania (null gdy brak konfiguracji)
export const redis = redisUrl && redisToken
    ? new Redis({ url: redisUrl, token: redisToken })
    : null;

/**
 * Helper do cache'owania odpowiedzi w Redisie.
 * Gdy Redis nie jest skonfigurowany lub wystąpi błąd sieciowy, wywołuje bezpośrednio `fetcher`.
 */
export async function getOrSetCache<T>(
    key: string,
    ttlSeconds: number,
    fetcher: () => Promise<T>,
): Promise<T> {
    if (redis) {
        try {
            const cached = await redis.get<T>(key);
            if (cached !== null && cached !== undefined) {
                return cached;
            }
        } catch (err) {
            console.warn(`[Cache] Read failed for "${key}":`, err);
        }
    }

    const value = await fetcher();

    if (redis) {
        try {
            await redis.set(key, value, { ex: ttlSeconds });
        } catch (err) {
            console.warn(`[Cache] Write failed for "${key}":`, err);
        }
    }

    return value;
}

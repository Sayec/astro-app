import { redis } from './redis';
import type { GalleryItem } from '@/types';

const KEY_PREFIX = 'gallery:';

function getRedisClient() {
    if (!redis) {
        throw new Error('Redis is not configured. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.');
    }
    return redis;
}

export async function getAllGalleryItems(): Promise<GalleryItem[]> {
    const client = getRedisClient();
    // Uwaga: KEYS jest O(N), ale wystarcza dla małej osobistej galerii.
    // Przy dużej liczbie zdjęć warto migrować na indeks (Set/Sorted Set).
    const keys = await client.keys(`${KEY_PREFIX}*`);
    if (keys.length === 0) return [];

    const items = await client.mget<GalleryItem[]>(...keys);
    return items
        .filter((item): item is GalleryItem => item !== null)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function saveGalleryItem(item: GalleryItem): Promise<void> {
    const client = getRedisClient();
    await client.set(`${KEY_PREFIX}${item.id}`, item);
}

export async function deleteGalleryItem(id: string): Promise<boolean> {
    const client = getRedisClient();
    const deleted = await client.del(`${KEY_PREFIX}${id}`);
    return deleted > 0;
}

import { NextRequest, NextResponse } from 'next/server';
import type { ApodData } from '@/types';
import { getOrSetCache } from '@/lib/redis';

const CACHE_TTL_SECONDS = 86400; // 24 h
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const dateParam = searchParams.get('date');

    if (dateParam !== null && dateParam !== '' && !DATE_RE.test(dateParam)) {
        return NextResponse.json({ error: 'Invalid date format (expected YYYY-MM-DD)' }, { status: 400 });
    }

    const date = dateParam || null;
    const apiKey = process.env.NASA_API_KEY || 'DEMO_KEY';
    const cacheKey = `cache:apod:${date || 'today'}`;

    try {
        const data = await getOrSetCache<ApodData>(cacheKey, CACHE_TTL_SECONDS, async () => {
            const url = new URL('https://api.nasa.gov/planetary/apod');
            url.searchParams.set('api_key', apiKey);
            if (date) url.searchParams.set('date', date);

            const response = await fetch(url.toString(), { cache: 'no-store' });
            if (!response.ok) {
                const errorBody = await response.text();
                throw new Error(`NASA API error: ${response.status} - ${errorBody}`);
            }
            return response.json() as Promise<ApodData>;
        });

        return NextResponse.json<ApodData>(data);
    } catch (error) {
        console.error('[NASA APOD] Error:', error);
        return NextResponse.json({ error: 'Failed to fetch NASA APOD' }, { status: 500 });
    }
}

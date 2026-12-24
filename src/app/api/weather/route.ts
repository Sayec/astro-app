import { NextRequest, NextResponse } from 'next/server';
import type { AstroWeatherResponse } from '@/types';
import { parseLocationParams } from '@/lib/location';
import { getOrSetCache } from '@/lib/redis';

const CACHE_TTL_SECONDS = 600; // 10 min

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const { lat, lon, cacheKey: locKey } = parseLocationParams(searchParams);
    const cacheKey = `cache:weather:${locKey}`;

    try {
        const data = await getOrSetCache<AstroWeatherResponse>(cacheKey, CACHE_TTL_SECONDS, async () => {
            const url = `https://www.7timer.info/bin/api.pl?product=astro&lon=${encodeURIComponent(lon)}&lat=${encodeURIComponent(lat)}&output=json`;
            const response = await fetch(url, { cache: 'no-store' });
            if (!response.ok) {
                throw new Error(`7Timer API error: ${response.status}`);
            }
            return response.json() as Promise<AstroWeatherResponse>;
        });

        return NextResponse.json<AstroWeatherResponse>(data);
    } catch (error) {
        console.error('[7Timer] Error:', error);
        return NextResponse.json({ error: 'Failed to fetch astro weather data' }, { status: 500 });
    }
}

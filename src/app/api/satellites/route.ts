import { NextRequest, NextResponse } from 'next/server';
import type { SatelliteData, SatellitePass, SatelliteResponse } from '@/types';
import { parseBoundedInt, parseLocationParams } from '@/lib/location';
import { getOrSetCache } from '@/lib/redis';

const CACHE_TTL_SECONDS = 300; // 5 min

const SATELLITES: Record<string, number> = {
    ISS: 25544,
    Hubble: 20580,
    TIANGONG: 48274,
};

export async function GET(request: NextRequest) {
    const apiKey = process.env.N2YO_API_KEY;
    if (!apiKey) {
        return NextResponse.json({ error: 'N2YO API key not configured' }, { status: 500 });
    }

    const { searchParams } = new URL(request.url);
    const { lat, lon, cacheKey: locKey } = parseLocationParams(searchParams);
    const alt = parseBoundedInt(searchParams.get('alt'), 0, 10000, 100);
    const days = parseBoundedInt(searchParams.get('days'), 1, 10, 5);
    const minVisibility = parseBoundedInt(searchParams.get('minvis'), 0, 3600, 60);

    const cacheKey = `cache:satellites:${locKey}:${alt}:${days}:${minVisibility}`;

    try {
        const resultData = await getOrSetCache<SatelliteData>(cacheKey, CACHE_TTL_SECONDS, async () => {
            const results = await Promise.allSettled(
                Object.entries(SATELLITES).map(async ([name, noradId]) => {
                    const url = `https://api.n2yo.com/rest/v1/satellite/visualpasses/${noradId}/${lat}/${lon}/${alt}/${days}/${minVisibility}/?apiKey=${encodeURIComponent(apiKey)}`;
                    const response = await fetch(url, { cache: 'no-store' });

                    if (!response.ok) {
                        console.warn(`[N2YO] Failed for ${name}: ${response.status}`);
                        return [] as SatellitePass[];
                    }

                    const data = (await response.json()) as SatelliteResponse;
                    return (data.passes || []).map((pass) => ({
                        ...pass,
                        satname: name,
                        satid: noradId,
                    }));
                })
            );

            const allPasses: SatellitePass[] = [];
            for (const result of results) {
                if (result.status === 'fulfilled') {
                    allPasses.push(...result.value);
                }
            }

            allPasses.sort((a, b) => a.startUTC - b.startUTC);

            return {
                location: { lat, lon },
                passes: allPasses,
                count: allPasses.length,
            };
        });

        return NextResponse.json<SatelliteData>(resultData);
    } catch (error) {
        console.error('[N2YO] Error:', error);
        return NextResponse.json({ error: 'Failed to fetch satellite data' }, { status: 500 });
    }
}

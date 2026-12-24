import { NextRequest, NextResponse } from 'next/server';
import { getMoonPhase } from '@/lib/moonPhase';
import { parseLocationParams } from '@/lib/location';
import { getOrSetCache } from '@/lib/redis';
import type { SkyData } from '@/types';

const CACHE_TTL_SECONDS = 3600; // 1 hour
const TWILIGHT_OFFSET_MS = 90 * 60 * 1000; // 1.5h

/** Parse Open-Meteo local wall-clock timestamp ("YYYY-MM-DDTHH:mm") as UTC epoch ms. */
function parseWallClockMs(timestamp: string): number {
    const [datePart, timePart = '00:00'] = timestamp.split('T');
    const [year, month, day] = datePart.split('-').map(Number);
    const [hour, minute] = timePart.split(':').map(Number);
    return Date.UTC(year, month - 1, day, hour, minute);
}

function formatWallClockTime(ms: number): string {
    const d = new Date(ms);
    return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const { lat, lon, cacheKey: locKey } = parseLocationParams(searchParams);
    const cacheKey = `cache:sky:${locKey}`;

    try {
        const skyData = await getOrSetCache<SkyData>(cacheKey, CACHE_TTL_SECONDS, async () => {
            const meteoUrl = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&daily=sunrise,sunset&timezone=auto&forecast_days=1`;
            const response = await fetch(meteoUrl, { cache: 'no-store' });

            if (!response.ok) {
                throw new Error(`Open-Meteo API error: ${response.status}`);
            }

            const meteoData = await response.json();
            const sunrise: string = meteoData.daily.sunrise[0];
            const sunset: string = meteoData.daily.sunset[0];

            const sunriseMs = parseWallClockMs(sunrise);
            const sunsetMs = parseWallClockMs(sunset);

            const dayLengthMs = sunsetMs - sunriseMs;
            const dayLengthHours = Math.round((dayLengthMs / (1000 * 60 * 60)) * 10) / 10;

            return {
                moon: getMoonPhase(new Date()),
                sunrise: sunrise.split('T')[1] || sunrise,
                sunset: sunset.split('T')[1] || sunset,
                dayLengthHours,
                darkHoursStart: formatWallClockTime(sunsetMs + TWILIGHT_OFFSET_MS),
                darkHoursEnd: formatWallClockTime(sunriseMs - TWILIGHT_OFFSET_MS),
            };
        });

        return NextResponse.json<SkyData>(skyData);
    } catch (error) {
        console.error('[Sky] Error:', error);
        return NextResponse.json({ error: 'Failed to fetch sky data' }, { status: 500 });
    }
}

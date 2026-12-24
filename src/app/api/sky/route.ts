import { NextRequest, NextResponse } from 'next/server';
import { Body, Observer, SearchAltitude, SearchRiseSet } from 'astronomy-engine';
import { getMoonPhase } from '@/lib/moonPhase';
import { parseLocationParams } from '@/lib/location';
import { getOrSetCache } from '@/lib/redis';
import type { SkyData } from '@/types';

const CACHE_TTL_SECONDS = 3600; // 1 hour

function formatTimeInZone(date: Date | null, timeZone: string): string | null {
    if (!date) return null;
    try {
        return new Intl.DateTimeFormat('en-GB', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
            timeZone,
        }).format(date);
    } catch {
        return `${String(date.getUTCHours()).padStart(2, '0')}:${String(date.getUTCMinutes()).padStart(2, '0')}`;
    }
}

function getLocalMiddayUTC(now: Date, timeZone: string): Date {
    try {
        const parts = new Intl.DateTimeFormat('en-CA', {
            timeZone,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).formatToParts(now);

        const year = Number(parts.find(p => p.type === 'year')?.value);
        const month = Number(parts.find(p => p.type === 'month')?.value);
        const day = Number(parts.find(p => p.type === 'day')?.value);
        return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
    } catch {
        return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 12, 0, 0));
    }
}

async function resolveTimezone(lat: number, lon: number): Promise<string> {
    try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&daily=sunrise&timezone=auto&forecast_days=1`;
        const response = await fetch(url, { cache: 'no-store' });
        if (!response.ok) return 'Europe/Warsaw';
        const data = (await response.json()) as { timezone?: string };
        return data.timezone || 'Europe/Warsaw';
    } catch {
        return 'Europe/Warsaw';
    }
}

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const { lat, lon, cacheKey: locKey } = parseLocationParams(searchParams);
    const cacheKey = `cache:sky:v2:${locKey}`;

    try {
        const skyData = await getOrSetCache<SkyData>(cacheKey, CACHE_TTL_SECONDS, async () => {
            const now = new Date();
            const timezone = await resolveTimezone(lat, lon);
            const observer = new Observer(lat, lon, 100);

            // Start of today (local ~00:00) and local midday for clean sunrise/sunset/twilight searches
            const localMidday = getLocalMiddayUTC(now, timezone);
            const localDayStart = new Date(localMidday.getTime() - 12 * 3600 * 1000);

            const sunriseTime = SearchRiseSet(Body.Sun, observer, +1, localDayStart, 1.5);
            const sunsetTime = SearchRiseSet(Body.Sun, observer, -1, localMidday, 1.5);
            const nextSunriseTime = sunsetTime
                ? SearchRiseSet(Body.Sun, observer, +1, sunsetTime.date, 1.5)
                : null;

            const dayLengthHours = sunriseTime && sunsetTime
                ? Math.round(((sunsetTime.date.getTime() - sunriseTime.date.getTime()) / 3_600_000) * 10) / 10
                : 0;

            // Real astronomical twilight (-18°); falls back to nautical (-12°) during white nights
            const nightSearchStart = sunsetTime?.date ?? localMidday;
            const astroDusk = SearchAltitude(Body.Sun, observer, -1, nightSearchStart, 1, -18);
            const astroDawn = astroDusk
                ? SearchAltitude(Body.Sun, observer, +1, astroDusk.date, 1, -18)
                : null;

            const astronomicalNight = Boolean(astroDusk && astroDawn);

            let darkStartDate = astroDusk?.date ?? null;
            let darkEndDate = astroDawn?.date ?? null;

            if (!astronomicalNight) {
                const nautDusk = SearchAltitude(Body.Sun, observer, -1, nightSearchStart, 1, -12);
                const nautDawn = nautDusk
                    ? SearchAltitude(Body.Sun, observer, +1, nautDusk.date, 1, -12)
                    : null;
                darkStartDate = nautDusk?.date ?? sunsetTime?.date ?? null;
                darkEndDate = nautDawn?.date ?? nextSunriseTime?.date ?? null;
            }

            // Real moonrise & moonset for today
            const moonriseTime = SearchRiseSet(Body.Moon, observer, +1, localDayStart, 1.5);
            const moonsetTime = SearchRiseSet(Body.Moon, observer, -1, localDayStart, 1.5);

            return {
                moon: getMoonPhase(now),
                sunrise: formatTimeInZone(sunriseTime?.date ?? null, timezone) ?? '—',
                sunset: formatTimeInZone(sunsetTime?.date ?? null, timezone) ?? '—',
                dayLengthHours,
                darkHoursStart: formatTimeInZone(darkStartDate, timezone) ?? '—',
                darkHoursEnd: formatTimeInZone(darkEndDate, timezone) ?? '—',
                astronomicalNight,
                moonrise: formatTimeInZone(moonriseTime?.date ?? null, timezone),
                moonset: formatTimeInZone(moonsetTime?.date ?? null, timezone),
                darkHoursStartISO: darkStartDate?.toISOString() ?? null,
                darkHoursEndISO: darkEndDate?.toISOString() ?? null,
                sunsetISO: sunsetTime?.date.toISOString() ?? null,
                sunriseISO: nextSunriseTime?.date.toISOString() ?? null,
                timezone,
            };
        });

        return NextResponse.json<SkyData>(skyData);
    } catch (error) {
        console.error('[Sky] Error:', error);
        return NextResponse.json({ error: 'Failed to fetch sky data' }, { status: 500 });
    }
}

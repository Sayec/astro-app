import { CLOUD_LABELS, SEEING_LABELS, parseInitDate } from '@/lib/weatherFormat';
import type { AstroWeatherPoint, AstroWeatherResponse, SkyData } from '@/types';

export type VerdictLevel = 'go' | 'maybe' | 'nogo';

export interface TonightVerdict {
    level: VerdictLevel;
    badge: string;
    emoji: string;
    summary: string;
    avgCloudIndex: number;
    cloudLabel: string;
    seeingLabel: string;
    maxWindIndex: number;
    pointsUsed: number;
}

const THREE_HOURS_MS = 3 * 3600 * 1000;

/**
 * Compute a Go / No-Go astrophotography verdict specifically from the night window
 * (astronomical twilight, falling back to sunset–sunrise), ignoring daytime hours.
 */
export function computeTonightVerdict(
    weather: AstroWeatherResponse | null,
    sky: SkyData | null,
): TonightVerdict | null {
    if (!weather || !sky) return null;

    const startISO = sky.darkHoursStartISO || sky.sunsetISO;
    const endISO = sky.darkHoursEndISO || sky.sunriseISO;
    if (!startISO || !endISO) return null;

    const windowStart = new Date(startISO).getTime();
    const windowEnd = new Date(endISO).getTime();
    if (!Number.isFinite(windowStart) || !Number.isFinite(windowEnd) || windowEnd <= windowStart) {
        return null;
    }

    const initDate = parseInitDate(weather.init);
    const nightPoints: AstroWeatherPoint[] = weather.dataseries.filter(point => {
        const ptStart = initDate.getTime() + point.timepoint * 3600 * 1000;
        const ptEnd = ptStart + THREE_HOURS_MS;
        return ptEnd > windowStart && ptStart < windowEnd;
    });

    const validClouds = nightPoints.map(p => p.cloudcover).filter(v => v >= 1 && v <= 9);
    if (validClouds.length === 0) return null;

    const avgCloudIndex = Math.round(validClouds.reduce((sum, v) => sum + v, 0) / validClouds.length);
    const validSeeing = nightPoints.map(p => p.seeing).filter(v => v >= 1 && v <= 8);
    const avgSeeingIndex = validSeeing.length
        ? Math.round(validSeeing.reduce((sum, v) => sum + v, 0) / validSeeing.length)
        : 0;
    const validWind = nightPoints.map(p => p.wind10m?.speed ?? 0).filter(v => v >= 1 && v <= 8);
    const maxWindIndex = validWind.length ? Math.max(...validWind) : 0;
    const moonIllum = sky.moon.illumination;

    // Weighted score 0–100 (clouds matter most, then wind, moon, seeing)
    let score = 100;
    score -= Math.max(0, avgCloudIndex - 1) * 11; // 1=0% (-0), 5=~50% (-44), 9=~100% (-88)
    if (maxWindIndex >= 4) score -= (maxWindIndex - 3) * 10; // strong wind hurts guiding
    if (avgSeeingIndex >= 5) score -= (avgSeeingIndex - 4) * 5;
    score -= Math.round((moonIllum / 100) * 18); // bright moon mainly hurts broadband targets

    let level: VerdictLevel;
    let badge: string;
    let emoji: string;

    if (avgCloudIndex >= 7 || score < 38) {
        level = 'nogo';
        badge = 'Odpuść';
        emoji = '🔴';
    } else if (avgCloudIndex >= 4 || score < 68) {
        level = 'maybe';
        badge = 'Warunkowo';
        emoji = '🟡';
    } else {
        level = 'go';
        badge = 'Warto!';
        emoji = '🟢';
    }

    const cloudLabel = CLOUD_LABELS[avgCloudIndex] || '—';
    const seeingLabel = SEEING_LABELS[avgSeeingIndex] || '—';

    const parts: string[] = [`chmury w nocy: ${cloudLabel}`];
    if (maxWindIndex >= 4) parts.push('silny wiatr');
    parts.push(`Księżyc ${moonIllum}%`);

    return {
        level,
        badge,
        emoji,
        summary: parts.join(' • '),
        avgCloudIndex,
        cloudLabel,
        seeingLabel,
        maxWindIndex,
        pointsUsed: nightPoints.length,
    };
}

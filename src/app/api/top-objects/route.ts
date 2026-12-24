import { NextRequest, NextResponse } from 'next/server';
import { DSO_CATALOG } from '@/lib/dsoCatalog';
import { calculateVisibility } from '@/lib/dsoVisibility';
import { parseLocationParams } from '@/lib/location';
import { getMoonPhase } from '@/lib/moonPhase';
import { getOrSetCache } from '@/lib/redis';
import type { TopObjectItem, TopObjectsResponse } from '@/types';

const CACHE_TTL_SECONDS = 3600; // 1 hour

function buildReason(
    moonIllum: number,
    maxAlt: number,
    currentAlt: number,
    isAboveHorizon: boolean,
    isInBestPeriod: boolean,
): string {
    const parts: string[] = [];
    if (moonIllum <= 20) parts.push('Ciemna noc (niska faza Księżyca)');
    else if (moonIllum <= 50) parts.push('Umiarkowane światło Księżyca');
    else parts.push('Silna poświata Księżyca');

    if (isAboveHorizon) parts.push(`obiekt teraz na wys. ${Math.round(currentAlt)}°`);
    else parts.push(`maks. wys. ${Math.round(maxAlt)}°`);

    if (isInBestPeriod) parts.push('teraz idealny sezon');
    return parts.join(', ');
}

function scoreToRating(score: number): number {
    if (score >= 75) return 5;
    if (score >= 60) return 4;
    if (score >= 45) return 3;
    if (score >= 30) return 2;
    return 1;
}

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const { lat, lon, cacheKey: locKey } = parseLocationParams(searchParams);
        const cacheKey = `cache:top-objects:v2:${locKey}`;

        const resultData = await getOrSetCache<TopObjectsResponse>(cacheKey, CACHE_TTL_SECONDS, async () => {
            const now = new Date();
            const moonIllum = getMoonPhase(now).illumination;
            const currentMonth = now.getMonth() + 1;

            const scored: Array<{ item: TopObjectItem; score: number }> = [];

            for (const obj of DSO_CATALOG) {
                const vis = calculateVisibility(obj.ra, obj.dec, lat, lon, now);
                if (vis.neverRises || vis.maxAltitude < 10) continue;

                const isInBestPeriod = vis.bestMonths.includes(currentMonth);
                let score = 0;
                score += Math.min(30, vis.maxAltitude * 0.4);
                if (vis.isAboveHorizon) score += Math.min(25, Math.max(0, vis.currentAltitude) * 0.5);
                score += (100 - moonIllum) * 0.25;
                if (isInBestPeriod) score += 20;

                scored.push({
                    score,
                    item: {
                        id: obj.id,
                        name: obj.name,
                        type: obj.type,
                        emoji: obj.emoji,
                        rating: scoreToRating(score),
                        reason: buildReason(moonIllum, vis.maxAltitude, vis.currentAltitude, vis.isAboveHorizon, isInBestPeriod),
                        maxAltitude: Math.round(vis.maxAltitude),
                        currentAltitude: Math.round(vis.currentAltitude),
                        isAboveHorizon: vis.isAboveHorizon,
                        bestSeason: vis.bestSeason,
                        sizeArcmin: obj.sizeArcmin,
                    },
                });
            }

            scored.sort((a, b) => b.score - a.score);
            const objects: TopObjectItem[] = scored.slice(0, 6).map(entry => entry.item);

            return { objects, moonIllumination: moonIllum };
        });

        return NextResponse.json<TopObjectsResponse>(resultData);
    } catch (error) {
        console.error('[TopObjects] Error:', error);
        return NextResponse.json({ error: 'Failed to compute top objects' }, { status: 500 });
    }
}

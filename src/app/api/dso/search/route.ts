import { NextRequest, NextResponse } from 'next/server';
import { calculateVisibility } from '@/lib/dsoVisibility';
import { parseLocationParams } from '@/lib/location';
import type { DSOSearchResult } from '@/types';

interface AstronomyAPICrossId {
    name: string;
}

interface AstronomyAPISearchItem {
    id: string;
    name: string;
    type: { name: string; id: string };
    subType?: { id: string } | null;
    position: {
        equatorial: {
            rightAscension: { hours: string; string: string };
            declination: { degrees: string; string: string };
        };
        constellation?: { name: string; short: string };
    };
    crossIdentification?: AstronomyAPICrossId[];
}

interface AstronomyAPISearchResponse {
    data?: AstronomyAPISearchItem[];
}

function getAuthString(): string {
    const appId = process.env.ASTRONOMY_APP_ID || '';
    const appSecret = process.env.ASTRONOMY_APP_SECRET || '';
    return Buffer.from(`${appId}:${appSecret}`).toString('base64');
}

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const term = (searchParams.get('q') || '').trim();
    if (!term || term.length < 2) {
        return NextResponse.json<{ results: DSOSearchResult[] }>({ results: [] });
    }

    const { lat, lon } = parseLocationParams(searchParams);
    const searchUrl = `https://api.astronomyapi.com/api/v2/search?term=${encodeURIComponent(term)}&match_type=fuzzy&limit=8`;

    try {
        const response = await fetch(searchUrl, {
            headers: { Authorization: `Basic ${getAuthString()}` },
            next: { revalidate: 60 },
        });

        if (!response.ok) {
            const errText = await response.text();
            console.error(`[DSO Search] API error: ${response.status}`, errText);
            throw new Error(`AstronomyAPI error: ${response.status}`);
        }

        const apiData = (await response.json()) as AstronomyAPISearchResponse;
        const now = new Date();

        const results: DSOSearchResult[] = (apiData.data || []).map((item) => {
            const raHours = Number.parseFloat(item.position.equatorial.rightAscension.hours);
            const decDeg = Number.parseFloat(item.position.equatorial.declination.degrees);
            const visibility = calculateVisibility(raHours, decDeg, lat, lon, now);

            const allNames = [...new Set((item.crossIdentification || []).map(ci => ci.name))];

            return {
                id: item.id,
                name: item.name,
                type: item.type.name,
                typeId: item.type.id,
                subType: item.subType?.id || null,
                constellation: item.position.constellation?.name || '—',
                constellationShort: item.position.constellation?.short || '—',
                ra: { hours: raHours, string: item.position.equatorial.rightAscension.string },
                dec: { degrees: decDeg, string: item.position.equatorial.declination.string },
                alternativeNames: allNames,
                visibility,
            };
        });

        return NextResponse.json<{ results: DSOSearchResult[] }>({ results });
    } catch (error) {
        console.error('[DSO Search] Error:', error);
        return NextResponse.json({ error: 'Failed to search objects' }, { status: 500 });
    }
}

import type { Location } from '@/types';

export const DEFAULT_LOCATION: Location = {
    lat: 51.20,
    lon: 19.93,
    name: 'Skotniki',
};

export function roundCoord(value: number, decimals = 2): number {
    const factor = 10 ** decimals;
    return Math.round(value * factor) / factor;
}

export function parseBoundedFloat(
    raw: string | null,
    min: number,
    max: number,
    fallback: number,
): number {
    if (raw === null || raw.trim() === '') return fallback;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed < min || parsed > max) return fallback;
    return parsed;
}

export function parseBoundedInt(
    raw: string | null,
    min: number,
    max: number,
    fallback: number,
): number {
    if (raw === null || raw.trim() === '') return fallback;
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed) || parsed < min || parsed > max) return fallback;
    return parsed;
}

export interface ParsedLocation {
    lat: number;
    lon: number;
    cacheKey: string;
}

export function parseLocationParams(searchParams: URLSearchParams): ParsedLocation {
    const defaultLat = parseBoundedFloat(
        process.env.DEFAULT_LAT ?? null,
        -90,
        90,
        DEFAULT_LOCATION.lat,
    );
    const defaultLon = parseBoundedFloat(
        process.env.DEFAULT_LON ?? null,
        -180,
        180,
        DEFAULT_LOCATION.lon,
    );

    const lat = parseBoundedFloat(searchParams.get('lat'), -90, 90, defaultLat);
    const lon = parseBoundedFloat(searchParams.get('lon'), -180, 180, defaultLon);

    return {
        lat,
        lon,
        cacheKey: `${roundCoord(lat).toFixed(2)}:${roundCoord(lon).toFixed(2)}`,
    };
}

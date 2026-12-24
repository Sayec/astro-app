import type {
    AstroWeatherResponse,
    SkyData,
    ApodData,
    SatelliteData,
    GalleryItem,
    DSOSearchResult,
    TopObjectsResponse,
} from '@/types';

const API_BASE = '/api';

function buildLocationQuery(
    lat?: number,
    lon?: number,
    extra?: Record<string, string>,
): string {
    const params = new URLSearchParams(extra);
    if (lat !== undefined) params.set('lat', lat.toString());
    if (lon !== undefined) params.set('lon', lon.toString());
    const query = params.toString();
    return query ? `?${query}` : '';
}

export async function fetchWeather(
    lat?: number,
    lon?: number,
    signal?: AbortSignal,
): Promise<AstroWeatherResponse> {
    const res = await fetch(`${API_BASE}/weather${buildLocationQuery(lat, lon)}`, { signal });
    if (!res.ok) throw new Error('Failed to fetch weather');
    return res.json();
}

export async function fetchSky(
    lat?: number,
    lon?: number,
    signal?: AbortSignal,
): Promise<SkyData> {
    const res = await fetch(`${API_BASE}/sky${buildLocationQuery(lat, lon)}`, { signal });
    if (!res.ok) throw new Error('Failed to fetch sky data');
    return res.json();
}

export async function fetchApod(date?: string, signal?: AbortSignal): Promise<ApodData> {
    const query = date ? `?date=${encodeURIComponent(date)}` : '';
    const res = await fetch(`${API_BASE}/apod${query}`, { signal });
    if (!res.ok) throw new Error('Failed to fetch APOD');
    return res.json();
}

export async function fetchSatellites(
    lat?: number,
    lon?: number,
    signal?: AbortSignal,
): Promise<SatelliteData> {
    const res = await fetch(`${API_BASE}/satellites${buildLocationQuery(lat, lon)}`, { signal });
    if (!res.ok) throw new Error('Failed to fetch satellites');
    return res.json();
}

export async function fetchGallery(signal?: AbortSignal): Promise<GalleryItem[]> {
    const res = await fetch(`${API_BASE}/gallery`, { signal });
    if (!res.ok) throw new Error('Failed to fetch gallery');
    return res.json();
}

export async function deletePhoto(id: string, adminKey: string): Promise<void> {
    const res = await fetch(`${API_BASE}/gallery/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { 'x-admin-key': adminKey },
    });
    if (!res.ok) throw new Error('Delete failed');
}

export async function searchDSO(
    query: string,
    lat?: number,
    lon?: number,
    signal?: AbortSignal,
): Promise<DSOSearchResult[]> {
    const res = await fetch(
        `${API_BASE}/dso/search${buildLocationQuery(lat, lon, { q: query })}`,
        { signal },
    );
    if (!res.ok) throw new Error('Failed to search DSO');
    const data = (await res.json()) as { results?: DSOSearchResult[] };
    return data.results || [];
}

export async function fetchTopObjects(
    lat?: number,
    lon?: number,
    signal?: AbortSignal,
): Promise<TopObjectsResponse> {
    const res = await fetch(`${API_BASE}/top-objects${buildLocationQuery(lat, lon)}`, { signal });
    if (!res.ok) throw new Error('Failed to fetch top objects');
    return res.json();
}

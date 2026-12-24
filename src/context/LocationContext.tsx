'use client';

import { createContext, useCallback, useContext, useSyncExternalStore, type ReactNode } from 'react';
import { DEFAULT_LOCATION } from '@/lib/location';
import type { Location } from '@/types';

const STORAGE_KEY = 'astroview:location';
const listeners = new Set<() => void>();

let cachedRaw: string | null | undefined = undefined;
let cachedLocation: Location = DEFAULT_LOCATION;

function isValidLocation(value: unknown): value is Location {
    if (!value || typeof value !== 'object') return false;
    const candidate = value as Record<string, unknown>;
    return (
        typeof candidate.lat === 'number' &&
        Number.isFinite(candidate.lat) &&
        candidate.lat >= -90 &&
        candidate.lat <= 90 &&
        typeof candidate.lon === 'number' &&
        Number.isFinite(candidate.lon) &&
        candidate.lon >= -180 &&
        candidate.lon <= 180 &&
        typeof candidate.name === 'string' &&
        candidate.name.trim().length > 0
    );
}

function getLocationSnapshot(): Location {
    let raw: string | null = null;
    try {
        raw = window.localStorage.getItem(STORAGE_KEY);
    } catch {
        return DEFAULT_LOCATION;
    }

    if (raw === cachedRaw) return cachedLocation;
    cachedRaw = raw;

    if (!raw) {
        cachedLocation = DEFAULT_LOCATION;
        return cachedLocation;
    }

    try {
        const parsed = JSON.parse(raw) as unknown;
        cachedLocation = isValidLocation(parsed) ? parsed : DEFAULT_LOCATION;
    } catch {
        cachedLocation = DEFAULT_LOCATION;
    }

    return cachedLocation;
}

function getServerLocationSnapshot(): Location {
    return DEFAULT_LOCATION;
}

function subscribe(callback: () => void): () => void {
    listeners.add(callback);

    function handleStorage(e: StorageEvent) {
        if (e.key === STORAGE_KEY) callback();
    }

    window.addEventListener('storage', handleStorage);
    return () => {
        listeners.delete(callback);
        window.removeEventListener('storage', handleStorage);
    };
}

function persistLocation(next: Location) {
    try {
        const serialized = JSON.stringify(next);
        window.localStorage.setItem(STORAGE_KEY, serialized);
        cachedRaw = serialized;
        cachedLocation = next;
    } catch {
        cachedLocation = next;
    }
    for (const listener of listeners) listener();
}

interface LocationContextValue {
    location: Location;
    setLocation: (next: Location) => void;
}

const LocationContext = createContext<LocationContextValue>({
    location: DEFAULT_LOCATION,
    setLocation: () => {},
});

export function LocationProvider({ children }: { children: ReactNode }) {
    const location = useSyncExternalStore(
        subscribe,
        getLocationSnapshot,
        getServerLocationSnapshot,
    );

    const setLocation = useCallback((next: Location) => {
        persistLocation(next);
    }, []);

    return (
        <LocationContext.Provider value={{ location, setLocation }}>
            {children}
        </LocationContext.Provider>
    );
}

export function useLocation(): LocationContextValue {
    return useContext(LocationContext);
}

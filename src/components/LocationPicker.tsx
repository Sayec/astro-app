'use client';

import { useState, useRef, useEffect } from 'react';
import type { Location } from '@/types';
import './LocationPicker.css';

interface Props {
    location: Location;
    onLocationChange: (loc: Location) => void;
}

interface GeoResult {
    name: string;
    admin1?: string;
    country: string;
    latitude: number;
    longitude: number;
}

export default function LocationPicker({ location, onLocationChange }: Props) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<GeoResult[]>([]);
    const [searching, setSearching] = useState(false);
    const [gpsLoading, setGpsLoading] = useState(false);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const abortRef = useRef<AbortController | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    // Clear timers/requests on unmount
    useEffect(() => {
        return () => {
            if (debounceRef.current) clearTimeout(debounceRef.current);
            abortRef.current?.abort();
        };
    }, []);

    // Close dropdown on outside click or Escape
    useEffect(() => {
        if (!open) return;

        function handleClickOutside(e: MouseEvent) {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setOpen(false);
            }
        }
        function handleKeyDown(e: KeyboardEvent) {
            if (e.key === 'Escape') setOpen(false);
        }

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [open]);

    async function search(q: string) {
        abortRef.current?.abort();
        if (q.trim().length < 2) {
            setResults([]);
            setSearching(false);
            return;
        }

        const controller = new AbortController();
        abortRef.current = controller;
        setSearching(true);
        try {
            const res = await fetch(
                `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q.trim())}&count=6&language=pl&format=json`,
                { signal: controller.signal },
            );
            const data = await res.json();
            if (!controller.signal.aborted) {
                setResults(data.results || []);
            }
        } catch {
            if (!controller.signal.aborted) {
                setResults([]);
            }
        } finally {
            if (!controller.signal.aborted) {
                setSearching(false);
            }
        }
    }

    function handleInput(e: React.ChangeEvent<HTMLInputElement>) {
        const q = e.target.value;
        setQuery(q);
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => search(q), 350);
    }

    function pick(r: GeoResult) {
        onLocationChange({
            lat: r.latitude,
            lon: r.longitude,
            name: [r.name, r.admin1, r.country].filter(Boolean).join(', '),
        });
        setOpen(false);
        setQuery('');
        setResults([]);
    }

    function useGPS() {
        if (!navigator.geolocation) return;
        setGpsLoading(true);
        navigator.geolocation.getCurrentPosition(
            async pos => {
                const { latitude, longitude } = pos.coords;
                let name = `${latitude.toFixed(2)}°N, ${longitude.toFixed(2)}°E`;
                try {
                    const res = await fetch(
                        `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&accept-language=pl`,
                    );
                    const data = await res.json();
                    name = data.address?.city || data.address?.town || data.address?.village || data.display_name || name;
                } catch {
                    // Fallback to coordinates
                }
                onLocationChange({ lat: latitude, lon: longitude, name });
                setGpsLoading(false);
                setOpen(false);
            },
            () => setGpsLoading(false),
            { timeout: 10000 },
        );
    }

    return (
        <div className="loc-picker" ref={containerRef}>
            <button
                type="button"
                className="loc-trigger"
                onClick={() => setOpen(o => !o)}
                title="Zmień lokalizację"
                aria-expanded={open}
            >
                📍 {location.name}
            </button>

            {open && (
                <div className="loc-dropdown">
                    <div className="loc-search-row">
                        <input
                            className="loc-input"
                            type="text"
                            placeholder="Wpisz miasto..."
                            value={query}
                            onChange={handleInput}
                            autoFocus
                        />
                        <button
                            type="button"
                            className="loc-gps-btn"
                            onClick={useGPS}
                            disabled={gpsLoading}
                            title="Użyj mojej lokalizacji"
                        >
                            {gpsLoading ? '⏳' : '🎯'}
                        </button>
                    </div>
                    {searching && <div className="loc-status">Szukam...</div>}
                    {results.length > 0 && (
                        <ul className="loc-results">
                            {results.map((r, i) => (
                                <li
                                    key={`${r.name}-${r.latitude}-${r.longitude}-${i}`}
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => pick(r)}
                                    onKeyDown={e => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            pick(r);
                                        }
                                    }}
                                >
                                    <span className="loc-city">{r.name}</span>
                                    <span className="loc-region">{[r.admin1, r.country].filter(Boolean).join(', ')}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                    {!searching && query.trim().length >= 2 && results.length === 0 && (
                        <div className="loc-status">Brak wyników</div>
                    )}
                </div>
            )}
        </div>
    );
}

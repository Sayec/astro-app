'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { searchDSO } from '@/api';
import { EXAMPLE_OBJECTS } from '@/lib/dsoDisplay';
import type { DSOSearchResult, Location } from '@/types';
import DSOResultCard from '@/components/dso/DSOResultCard';
import './ObjectSearch.css';

export default function ObjectSearch({ location }: { location: Location }) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<DSOSearchResult[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [searched, setSearched] = useState(false);
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const abortRef = useRef<AbortController | null>(null);

    useEffect(() => {
        return () => {
            if (debounceRef.current) clearTimeout(debounceRef.current);
            abortRef.current?.abort();
        };
    }, []);

    const doSearch = useCallback((term: string) => {
        abortRef.current?.abort();
        const trimmed = term.trim();
        if (trimmed.length < 2) {
            setResults([]);
            setSearched(false);
            setError('');
            setLoading(false);
            return;
        }

        const controller = new AbortController();
        abortRef.current = controller;
        setLoading(true);
        setSearched(true);
        setError('');

        searchDSO(trimmed, location.lat, location.lon, controller.signal)
            .then(res => {
                if (!controller.signal.aborted) {
                    setResults(res);
                    setLoading(false);
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setResults([]);
                    setError('Nie udało się wyszukać obiektów.');
                    setLoading(false);
                }
            });
    }, [location.lat, location.lon]);

    const handleInputChange = (value: string) => {
        setQuery(value);
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => doSearch(value), 400);
    };

    const handleTagClick = (tag: string) => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        setQuery(tag);
        doSearch(tag);
    };

    const handleClear = () => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        abortRef.current?.abort();
        setQuery('');
        setResults([]);
        setSearched(false);
        setError('');
        setExpandedId(null);
        setLoading(false);
    };

    const toggleExpand = (id: string) => {
        setExpandedId(prev => (prev === id ? null : id));
    };

    const currentMonth = new Date().getMonth() + 1;

    return (
        <div className="module-card object-search">
            <div className="module-header">
                <h2>🔍 Wyszukiwarka Obiektów</h2>
                <span className="module-subtitle">AstronomyAPI • DSO Katalog</span>
            </div>

            <div className="dso-search-box">
                <span className="dso-search-icon">🔭</span>
                <input
                    type="text"
                    value={query}
                    onChange={e => handleInputChange(e.target.value)}
                    placeholder="Wpisz nazwę obiektu (M42, NGC 7000, Andromeda...)"
                    id="dso-search-input"
                />
                {query && (
                    <button type="button" className="dso-search-clear" onClick={handleClear} aria-label="Wyczyść">✕</button>
                )}
            </div>

            {!searched && !loading && (
                <div className="dso-hint">
                    <p>Wyszukaj obiekt Deep Sky i sprawdź, kiedy najlepiej go obserwować 🌌</p>
                    <div className="hint-examples">
                        {EXAMPLE_OBJECTS.map(ex => (
                            <button
                                key={ex}
                                type="button"
                                className="hint-tag"
                                onClick={() => handleTagClick(ex)}
                            >
                                {ex}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {loading && (
                <div className="dso-loading">
                    <span className="spinner">🔄</span> Szukam obiektów...
                </div>
            )}

            {error && !loading && (
                <div className="dso-no-results">❌ {error}</div>
            )}

            {searched && !loading && !error && results.length === 0 && (
                <div className="dso-no-results">
                    Nie znaleziono obiektów dla „{query}&quot; 😞
                </div>
            )}

            {!loading && results.length > 0 && (
                <div className="dso-results">
                    {results.map(obj => (
                        <DSOResultCard
                            key={obj.id}
                            obj={obj}
                            isExpanded={expandedId === obj.id}
                            currentMonth={currentMonth}
                            onToggle={toggleExpand}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

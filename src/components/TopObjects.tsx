'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchTopObjects } from '@/api';
import { useApiData } from '@/hooks/useApiData';
import { DEFAULT_RIG, evaluateObjectFit, getMoonTip } from '@/lib/fov';
import type { Location, TopObjectItem } from '@/types';
import FovPreview from '@/components/FovPreview';
import './TopObjects.css';

const CLOSE_ANIMATION_MS = 220;

function Stars({ count }: { count: number }) {
    return (
        <span className="star-rating" aria-label={`${count} z 5 gwiazdek`}>
            {Array.from({ length: 5 }, (_, i) => (
                <span key={i} className={`star ${i < count ? 'filled' : 'empty'}`}>★</span>
            ))}
        </span>
    );
}

function ratingClass(r: number): string {
    if (r >= 4) return 'rating-great';
    if (r >= 3) return 'rating-good';
    return 'rating-fair';
}

interface TopObjectExpandedProps {
    obj: TopObjectItem;
    moonIllumination: number;
    origin: string;
    closing: boolean;
    onClose: () => void;
}

function TopObjectExpanded({ obj, moonIllumination, origin, closing, onClose }: TopObjectExpandedProps) {
    const panelRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleKeyDown(e: KeyboardEvent) {
            if (e.key === 'Escape') onClose();
        }
        function handleClickOutside(e: MouseEvent) {
            if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
                onClose();
            }
        }
        window.addEventListener('keydown', handleKeyDown);
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [onClose]);

    const sizeArcmin: [number, number] | null = obj.sizeArcmin ?? null;
    const fit = sizeArcmin ? evaluateObjectFit(sizeArcmin, DEFAULT_RIG) : null;
    const moonTip = getMoonTip(obj.type, moonIllumination);

    return (
        <div
            ref={panelRef}
            className={`top-object-expanded ${ratingClass(obj.rating)} ${closing ? 'closing' : 'opening'}`}
            style={{ transformOrigin: origin }}
        >
            <div className="toe-layout">
                <div className="toe-main">
                    <div className="toe-header">
                        <div className="toe-title-group">
                            <span className="toe-emoji">{obj.emoji}</span>
                            <div>
                                <div className="toe-id-row">
                                    <span className="toe-id">{obj.id}</span>
                                    <span className="toe-type">{obj.type}</span>
                                    {fit && (
                                        <span className={`toe-fit-badge fit-${fit.level}`}>
                                            {fit.label} ({fit.maxFillPct}%)
                                        </span>
                                    )}
                                    <Stars count={obj.rating} />
                                </div>
                                <h3 className="toe-name">{obj.name}</h3>
                            </div>
                        </div>
                        <button type="button" className="toe-close" onClick={onClose} aria-label="Wróć do listy">
                            ✕ Wróć
                        </button>
                    </div>

                    <p className="toe-reason">
                        {obj.reason}
                        {moonTip ? ` • ${moonTip}` : ''}
                    </p>

                    <div className="toe-stats">
                        <div className="toe-stat">
                            <span className="toe-stat-label">Aktualna wys.</span>
                            <span className={`toe-stat-value ${obj.isAboveHorizon ? 'meta-above' : 'meta-below'}`}>
                                {obj.isAboveHorizon ? `▲ ${obj.currentAltitude}°` : `▼ ${obj.currentAltitude}°`}
                            </span>
                        </div>
                        <div className="toe-stat">
                            <span className="toe-stat-label">Maks. wys.</span>
                            <span className="toe-stat-value">{obj.maxAltitude}°</span>
                        </div>
                        <div className="toe-stat">
                            <span className="toe-stat-label">Sezon</span>
                            <span className="toe-stat-value">{obj.bestSeason}</span>
                        </div>
                        <div className="toe-stat">
                            <span className="toe-stat-label">Rozmiar</span>
                            <span className="toe-stat-value">
                                {sizeArcmin ? `${sizeArcmin[0]}′×${sizeArcmin[1]}′` : '—'}
                            </span>
                        </div>
                    </div>
                </div>

                {fit && sizeArcmin && (
                    <div className="toe-fov-side">
                        <FovPreview fov={fit.fov} sizeArcmin={sizeArcmin} label={obj.id} compact />
                        <span className="toe-fov-meta">
                            {DEFAULT_RIG.focalLengthMm}mm • {fit.fov.pixelScaleArcsec}&quot;/px
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function TopObjects({ location }: { location: Location }) {
    const { data, loading, error } = useApiData(
        signal => fetchTopObjects(location.lat, location.lon, signal),
        [location.lat, location.lon],
    );
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [closing, setClosing] = useState(false);
    const [origin, setOrigin] = useState('50% 50%');
    const stageRef = useRef<HTMLDivElement>(null);
    const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
        };
    }, []);

    const openObject = useCallback((id: string, sourceEl: HTMLElement | null) => {
        if (closeTimerRef.current) {
            clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
        }

        if (sourceEl && stageRef.current) {
            const stageRect = stageRef.current.getBoundingClientRect();
            const cardRect = sourceEl.getBoundingClientRect();
            const x = ((cardRect.left + cardRect.width / 2 - stageRect.left) / stageRect.width) * 100;
            const y = ((cardRect.top + cardRect.height / 2 - stageRect.top) / stageRect.height) * 100;
            setOrigin(`${Math.round(x)}% ${Math.round(y)}%`);
        } else {
            setOrigin('50% 50%');
        }

        setClosing(false);
        setSelectedId(id);
    }, []);

    const closeObject = useCallback(() => {
        if (!selectedId || closing) return;
        setClosing(true);
        closeTimerRef.current = setTimeout(() => {
            setSelectedId(null);
            setClosing(false);
            closeTimerRef.current = null;
        }, CLOSE_ANIMATION_MS);
    }, [selectedId, closing]);

    if (loading) return <div className="module-card loading">⏳ Szukam najlepszych obiektów na dziś...</div>;
    if (error) return <div className="module-card error">❌ {error}</div>;
    if (!data || data.objects.length === 0) return null;

    const selectedObj = selectedId ? data.objects.find(o => o.id === selectedId) ?? null : null;

    return (
        <div className="module-card top-objects">
            <div className="module-header">
                <h2>🏆 Top obiekty na dziś wieczór</h2>
                <span className="module-subtitle">
                    {selectedObj && !closing
                        ? 'Kliknij obok, „Wróć” lub Esc'
                        : `Księżyc ${data.moonIllumination}% • Kliknij obiekt, aby sprawdzić kadr`}
                </span>
            </div>

            <div className="top-objects-stage" ref={stageRef}>
                <div
                    className={`top-objects-grid ${selectedObj && !closing ? 'hidden' : 'visible'}`}
                    aria-hidden={Boolean(selectedObj && !closing)}
                >
                    {data.objects.map((obj) => {
                        const fit = obj.sizeArcmin ? evaluateObjectFit(obj.sizeArcmin, DEFAULT_RIG) : null;

                        return (
                            <div
                                key={obj.id}
                                role="button"
                                tabIndex={selectedObj ? -1 : 0}
                                className={`top-object-card ${ratingClass(obj.rating)}`}
                                onClick={e => openObject(obj.id, e.currentTarget)}
                                onKeyDown={e => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        openObject(obj.id, e.currentTarget);
                                    }
                                }}
                            >
                                <div className="top-object-header">
                                    <span className="top-object-emoji">{obj.emoji}</span>
                                    <div className="top-object-id-info">
                                        <span className="top-object-id">{obj.id}</span>
                                        <span className="top-object-type">{obj.type}</span>
                                    </div>
                                    <Stars count={obj.rating} />
                                </div>
                                <div className="top-object-name" title={obj.name}>{obj.name}</div>
                                <div className="top-object-meta-row">
                                    {obj.isAboveHorizon
                                        ? <span className="meta-above">▲ {obj.currentAltitude}° nad horyzontem</span>
                                        : <span className="meta-below">▼ pod horyzontem (maks. {obj.maxAltitude}°)</span>
                                    }
                                    {fit ? (
                                        <span className={`card-fit-pill fit-${fit.level}`}>{fit.shortLabel}</span>
                                    ) : (
                                        <span className="top-object-season">{obj.bestSeason}</span>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {selectedObj && (
                    <TopObjectExpanded
                        obj={selectedObj}
                        moonIllumination={data.moonIllumination}
                        origin={origin}
                        closing={closing}
                        onClose={closeObject}
                    />
                )}
            </div>
        </div>
    );
}

'use client';

import { useState } from 'react';
import { fetchApod } from '@/api';
import { useApiData } from '@/hooks/useApiData';
import './NasaApod.css';

function getTodayDateString(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function shiftDateString(dateStr: string, offsetDays: number): string {
    const [year, month, day] = dateStr.split('-').map(Number);
    const utc = new Date(Date.UTC(year, month - 1, day + offsetDays));
    const y = utc.getUTCFullYear();
    const m = String(utc.getUTCMonth() + 1).padStart(2, '0');
    const d = String(utc.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function openExternal(url: string) {
    window.open(url, '_blank', 'noopener,noreferrer');
}

export default function NasaApod() {
    const [expanded, setExpanded] = useState(false);
    const [currentDate, setCurrentDate] = useState<string>('');
    const today = getTodayDateString();

    const { data, loading, error } = useApiData(
        signal => fetchApod(currentDate || undefined, signal),
        [currentDate],
    );

    const activeDate = currentDate || data?.date || today;
    const isToday = activeDate >= today;

    function goToDay(offset: number) {
        const nextDate = shiftDateString(activeDate, offset);
        if (nextDate > today) return;
        setExpanded(false);
        setCurrentDate(nextDate === today ? '' : nextDate);
    }

    if (loading) return <div className="module-card loading">⏳ Ładowanie zdjęcia dnia...</div>;
    if (error) {
        return (
            <div className="module-card nasa-apod">
                <div className="module-header">
                    <h2>📸 Zdjęcie Dnia – NASA</h2>
                    <div className="apod-nav">
                        <button type="button" className="nav-btn" onClick={() => goToDay(-1)} aria-label="Poprzedni dzień">←</button>
                        <span className="apod-date">{activeDate}</span>
                        <button type="button" className="nav-btn" onClick={() => goToDay(1)} disabled={isToday} aria-label="Następny dzień">→</button>
                    </div>
                </div>
                <div className="module-card error">❌ {error}</div>
            </div>
        );
    }
    if (!data) return null;

    return (
        <div className="module-card nasa-apod">
            <div className="module-header">
                <h2>📸 Zdjęcie Dnia – NASA</h2>
                <div className="apod-nav">
                    <button type="button" className="nav-btn" onClick={() => goToDay(-1)} aria-label="Poprzedni dzień">←</button>
                    <span className="apod-date">{data.date}</span>
                    <button type="button" className="nav-btn" onClick={() => goToDay(1)} disabled={isToday} aria-label="Następny dzień">→</button>
                </div>
            </div>

            <div className="apod-content">
                {data.media_type === 'image' ? (
                    <div className="apod-image-wrapper">
                        <img
                            src={data.url}
                            alt={data.title}
                            className="apod-image"
                            onClick={() => data.hdurl && openExternal(data.hdurl)}
                        />
                        {data.hdurl && (
                            <button
                                type="button"
                                className="hd-badge"
                                onClick={() => data.hdurl && openExternal(data.hdurl)}
                            >
                                HD
                            </button>
                        )}
                    </div>
                ) : data.url.includes('youtube') || data.url.includes('youtu.be') ? (
                    <div className="apod-video-wrapper">
                        <iframe src={data.url} title={data.title} allowFullScreen></iframe>
                    </div>
                ) : (
                    <div className="apod-video-link">
                        <a href={data.url} target="_blank" rel="noopener noreferrer">
                            🎬 Otwórz wideo w nowej karcie →
                        </a>
                    </div>
                )}

                <div className="apod-info">
                    <h3 className="apod-title">{data.title}</h3>
                    {data.copyright && <span className="apod-copyright">© {data.copyright}</span>}
                    <p className={`apod-explanation ${expanded ? 'expanded' : ''}`}>
                        {data.explanation}
                    </p>
                    {data.explanation.length > 300 && (
                        <button type="button" className="expand-btn" onClick={() => setExpanded(prev => !prev)}>
                            {expanded ? 'Zwiń ▲' : 'Czytaj więcej ▼'}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

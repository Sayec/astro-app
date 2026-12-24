'use client';

import type { TonightVerdict } from '@/lib/tonightVerdict';
import type { SkyData } from '@/types';
import './TonightSky.css';

interface TonightSkyProps {
    data: SkyData | null;
    loading: boolean;
    error: string;
    verdict?: TonightVerdict | null;
}

export default function TonightSky({ data, loading, error, verdict }: TonightSkyProps) {
    if (loading) return <div className="module-card loading">⏳ Ładowanie danych o niebie...</div>;
    if (error) return <div className="module-card error">❌ {error}</div>;
    if (!data) return null;

    const illum = data.moon.illumination;
    const isAstronomical = data.astronomicalNight ?? true;

    const verdictClass = verdict
        ? verdict.level === 'go'
            ? 'great'
            : verdict.level === 'maybe'
                ? 'ok'
                : 'bad'
        : illum <= 30
            ? 'great'
            : illum <= 60
                ? 'ok'
                : 'bad';

    return (
        <div className="module-card tonight-sky">
            <div className="module-header">
                <h2>🌙 Dzisiejsze Niebo</h2>
                <span className="module-subtitle">
                    {new Date().toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' })}
                </span>
            </div>

            <div className="sky-content">
                <div className="moon-section">
                    <div className="moon-disc">
                        <div className="moon-emoji">{data.moon.emoji}</div>
                    </div>
                    <div className="moon-info">
                        <div className="moon-phase-name">{data.moon.phase}</div>
                        <div className="moon-illumination">{illum}% oświetlenia • dzień {data.moon.ageDays}</div>
                        <div className="moon-rise-set">
                            <span>↑ {data.moonrise ?? '—'}</span>
                            <span>↓ {data.moonset ?? '—'}</span>
                        </div>
                        <div className="moon-upcoming">
                            <div className="moon-event">
                                <span className="moon-event-icon">🌕</span>
                                <span className="moon-event-label">Pełnia</span>
                                <span className="moon-event-date">{data.moon.nextFullMoon}</span>
                                <span className="moon-event-days">
                                    {data.moon.daysToFullMoon === 0 ? 'dziś!' : `za ${data.moon.daysToFullMoon} dn.`}
                                </span>
                            </div>
                            <div className="moon-event">
                                <span className="moon-event-icon">🌑</span>
                                <span className="moon-event-label">Nów</span>
                                <span className="moon-event-date">{data.moon.nextNewMoon}</span>
                                <span className="moon-event-days">
                                    {data.moon.daysToNewMoon === 0 ? 'dziś!' : `za ${data.moon.daysToNewMoon} dn.`}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="times-grid">
                    <div className="time-item">
                        <span className="time-icon">🌅</span>
                        <span className="time-label">Wschód</span>
                        <span className="time-value">{data.sunrise}</span>
                    </div>
                    <div className="time-item">
                        <span className="time-icon">🌇</span>
                        <span className="time-label">Zachód</span>
                        <span className="time-value">{data.sunset}</span>
                    </div>
                    <div className="time-item">
                        <span className="time-icon">☀️</span>
                        <span className="time-label">Dzień</span>
                        <span className="time-value">{data.dayLengthHours}h</span>
                    </div>
                    <div className="time-item highlight">
                        <span className="time-icon">🔭</span>
                        <span className="time-label">
                            {isAstronomical ? 'Noc astronomiczna' : 'Zmierzch żeglarski'}
                        </span>
                        <span className="time-value">{data.darkHoursStart} – {data.darkHoursEnd}</span>
                    </div>
                </div>

                <div className={`obs-quality ${verdictClass}`}>
                    {verdict ? (
                        <>
                            <strong>{verdict.emoji} Dziś: {verdict.badge}</strong>
                            <span className="verdict-detail"> — {verdict.summary}</span>
                        </>
                    ) : (
                        <>
                            {illum <= 30 && '🟢 Świetna noc na deep-sky! Mało światła Księżyca.'}
                            {illum > 30 && illum <= 60 && '🟡 Dobra noc na jasne obiekty i planety.'}
                            {illum > 60 && '🔴 Dużo poświaty Księżyca – trudne warunki dla mgławic.'}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { fetchWeather } from '@/api';
import { useApiData } from '@/hooks/useApiData';
import {
    CLOUD_LABELS,
    SEEING_LABELS,
    TRANSPARENCY_LABELS,
    getCloudIcon,
    getQualityClass,
    groupWeatherByDay,
} from '@/lib/weatherFormat';
import type { Location } from '@/types';
import WeatherHourlyDetail from '@/components/weather/WeatherHourlyDetail';
import './AstroWeather.css';

export default function AstroWeather({ location }: { location: Location }) {
    const { data, loading, error } = useApiData(
        signal => fetchWeather(location.lat, location.lon, signal),
        [location.lat, location.lon],
    );

    const [expandedDay, setExpandedDay] = useState<number>(-1);
    const [closingDay, setClosingDay] = useState<number>(-1);
    const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const initTime = data?.init || '';
    const days = useMemo(() => {
        if (!data) return [];
        return groupWeatherByDay(data.dataseries.slice(0, 32), data.init || '').slice(0, 4);
    }, [data]);

    useEffect(() => {
        return () => {
            if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
        };
    }, []);

    const handleDayClick = (i: number) => {
        if (closeTimerRef.current) {
            clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
        }

        if (expandedDay === i) {
            setClosingDay(i);
            setExpandedDay(-1);
            closeTimerRef.current = setTimeout(() => {
                setClosingDay(-1);
                closeTimerRef.current = null;
            }, 300);
        } else {
            setClosingDay(-1);
            setExpandedDay(i);
        }
    };

    if (loading) return <div className="module-card loading">⏳ Ładowanie prognozy...</div>;
    if (error) return <div className="module-card error">❌ {error}</div>;

    return (
        <div className="module-card astro-weather">
            <div className="module-header">
                <h2>🌤️ Prognoza Astropogody</h2>
                <span className="module-subtitle">7Timer! • do 4 dni</span>
            </div>

            <div className="weather-body">
                <div className="day-cards" style={{ gridTemplateColumns: `repeat(${Math.max(1, days.length)}, 1fr)` }}>
                    {days.map((day, i) => {
                        const isOpen = expandedDay === i;
                        const isClosing = closingDay === i;
                        return (
                            <React.Fragment key={day.label}>
                                <div
                                    role="button"
                                    tabIndex={0}
                                    aria-expanded={isOpen}
                                    className={`day-card ${getQualityClass(day.avgCloud)} ${isOpen ? 'active' : ''}`}
                                    onClick={() => handleDayClick(i)}
                                    onKeyDown={e => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            handleDayClick(i);
                                        }
                                    }}
                                    style={{ gridRow: '1', gridColumn: `${i + 1}` }}
                                >
                                    <div className="day-label">{day.label}</div>
                                    <div className="day-icon">{getCloudIcon(day.avgCloud)}</div>
                                    <div className="day-cloud">{CLOUD_LABELS[day.avgCloud] || '—'}{day.incomplete ? ' *' : ''}</div>
                                    <div className="day-stats">
                                        <span className={`seeing-dot ${getQualityClass(day.avgSeeing)}`} title={`Seeing: ${SEEING_LABELS[day.avgSeeing] || '?'}`}></span>
                                        <span className={`transp-dot ${getQualityClass(day.avgTransparency)}`} title={`Transp: ${TRANSPARENCY_LABELS[day.avgTransparency] || '?'}`}></span>
                                        <span className="day-temp">{day.maxTemp}° / {day.minTemp}°{day.incomplete ? ' *' : ''}</span>
                                    </div>
                                    <div className="day-expand-hint">{isOpen || isClosing ? '▲' : '▼'}</div>
                                </div>

                                {(isOpen || isClosing) && (
                                    <WeatherHourlyDetail day={day} initTime={initTime} closing={isClosing} />
                                )}
                            </React.Fragment>
                        );
                    })}
                </div>
            </div>

            <div className="weather-legend">
                <div className="legend-section">
                    <span className="legend-title">Zachmurzenie:</span>
                    <span className="legend-item"><span className="dot excellent"></span> 0-19%</span>
                    <span className="legend-item"><span className="dot good"></span> 19-44%</span>
                    <span className="legend-item"><span className="dot average"></span> 44-69%</span>
                    <span className="legend-item"><span className="dot poor"></span> 69-100%</span>
                </div>
                <div className="legend-section">
                    <span className="legend-title">Seeing:</span>
                    <span className="legend-item"><span className="dot excellent"></span> &lt;0.75&quot;</span>
                    <span className="legend-item"><span className="dot good"></span> 0.75-1.25&quot;</span>
                    <span className="legend-item"><span className="dot average"></span> 1.25-2&quot;</span>
                    <span className="legend-item"><span className="dot poor"></span> &gt;2&quot;</span>
                </div>
                <div className="legend-section">
                    <span className="legend-title">Transp:</span>
                    <span className="legend-item"><span className="dot excellent"></span> Doskonała</span>
                    <span className="legend-item"><span className="dot good"></span> Ponadprzeciętna</span>
                    <span className="legend-item"><span className="dot average"></span> Średnia</span>
                    <span className="legend-item"><span className="dot poor"></span> Słaba</span>
                </div>
            </div>

            {days.some(d => d.incomplete) && (
                <div className="weather-footnote">* Dane za ten dzień są niepełne — zakresy mogą być niedokładne</div>
            )}
        </div>
    );
}

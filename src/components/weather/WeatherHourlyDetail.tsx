'use client';

import {
    CLOUD_LABELS,
    SEEING_LABELS,
    TRANSPARENCY_LABELS,
    getCloudIcon,
    getHourLabel,
    getQualityClass,
    type DayGroup,
} from '@/lib/weatherFormat';

interface WeatherHourlyDetailProps {
    day: DayGroup;
    initTime: string;
    closing: boolean;
}

export default function WeatherHourlyDetail({ day, initTime, closing }: WeatherHourlyDetailProps) {
    return (
        <div
            className={`hourly-detail ${closing ? 'closing' : ''}`}
            style={{ gridRow: '2', gridColumn: '1 / -1' }}
        >
            <div className="hourly-title">{day.label} — szczegóły co 3h</div>
            <div className="hourly-grid">
                {day.points.map((point) => (
                    <div key={point.timepoint} className={`weather-cell ${getQualityClass(point.cloudcover)}`}>
                        <div className="weather-hour">{getHourLabel(point.timepoint, initTime)}</div>
                        <div className="weather-cloud-icon">{getCloudIcon(point.cloudcover)}</div>
                        <div className="weather-cloud-text">{CLOUD_LABELS[point.cloudcover] || '—'}</div>
                        <div className="weather-detail">
                            <span className={`seeing-dot ${getQualityClass(point.seeing)}`}></span>
                            Seeing: {SEEING_LABELS[point.seeing] || '?'}
                        </div>
                        <div className="weather-detail">
                            Transp: {TRANSPARENCY_LABELS[point.transparency] || '?'}
                        </div>
                        <div className="weather-temp">{point.temp2m > -999 ? `${point.temp2m}°C` : '—'}</div>
                    </div>
                ))}
            </div>
        </div>
    );
}

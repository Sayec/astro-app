'use client';

import { useMemo } from 'react';
import { fetchSky, fetchWeather } from '@/api';
import { useLocation } from '@/context/LocationContext';
import { useApiData } from '@/hooks/useApiData';
import { computeTonightVerdict } from '@/lib/tonightVerdict';
import AstroWeather from '@/components/AstroWeather';
import TonightSky from '@/components/TonightSky';
import TopObjects from '@/components/TopObjects';

export default function TodayView() {
    const { location } = useLocation();
    const sky = useApiData(
        signal => fetchSky(location.lat, location.lon, signal),
        [location.lat, location.lon],
    );
    const weather = useApiData(
        signal => fetchWeather(location.lat, location.lon, signal),
        [location.lat, location.lon],
    );

    const verdict = useMemo(
        () => computeTonightVerdict(weather.data, sky.data),
        [weather.data, sky.data],
    );

    return (
        <div className="dashboard-grid view-today">
            <AstroWeather
                key={`${location.lat}:${location.lon}`}
                data={weather.data}
                loading={weather.loading}
                error={weather.error}
            />
            <TonightSky
                data={sky.data}
                loading={sky.loading}
                error={sky.error}
                verdict={verdict}
            />
            <div className="full-width view-today-bottom">
                <TopObjects location={location} />
            </div>
        </div>
    );
}

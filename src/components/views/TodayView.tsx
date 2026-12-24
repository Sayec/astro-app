'use client';

import { fetchSky } from '@/api';
import { useLocation } from '@/context/LocationContext';
import { useApiData } from '@/hooks/useApiData';
import AstroWeather from '@/components/AstroWeather';
import TonightSky from '@/components/TonightSky';
import TopObjects from '@/components/TopObjects';

export default function TodayView() {
    const { location } = useLocation();
    const sky = useApiData(
        signal => fetchSky(location.lat, location.lon, signal),
        [location.lat, location.lon],
    );

    return (
        <div className="dashboard-grid view-today">
            <AstroWeather key={`${location.lat}:${location.lon}`} location={location} />
            <TonightSky data={sky.data} loading={sky.loading} error={sky.error} />
            <div className="full-width view-today-bottom">
                <TopObjects location={location} />
            </div>
        </div>
    );
}

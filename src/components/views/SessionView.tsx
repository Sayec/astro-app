'use client';

import { fetchSky } from '@/api';
import { useLocation } from '@/context/LocationContext';
import { useApiData } from '@/hooks/useApiData';
import FrameCalc from '@/components/FrameCalc';
import Equipment from '@/components/Equipment';

export default function SessionView() {
    const { location } = useLocation();
    const sky = useApiData(
        signal => fetchSky(location.lat, location.lon, signal),
        [location.lat, location.lon],
    );

    return (
        <div className="dashboard-grid view-session">
            <FrameCalc data={sky.data} loading={sky.loading} />
            <Equipment />
        </div>
    );
}

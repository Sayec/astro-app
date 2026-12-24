'use client';

import { useLocation } from '@/context/LocationContext';
import SkyMap from '@/components/SkyMap';
import ObjectSearch from '@/components/ObjectSearch';
import Satellites from '@/components/Satellites';

export default function SkyView() {
    const { location } = useLocation();

    return (
        <div className="dashboard-grid view-sky">
            <div className="view-sky-map">
                <SkyMap location={location} />
            </div>
            <ObjectSearch location={location} />
            <Satellites location={location} />
        </div>
    );
}

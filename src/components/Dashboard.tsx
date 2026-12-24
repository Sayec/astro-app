'use client';

import { useState } from 'react';
import { fetchSky } from '@/api';
import { useApiData } from '@/hooks/useApiData';
import { DEFAULT_LOCATION } from '@/lib/location';
import type { Location } from '@/types';
import AstroWeather from '@/components/AstroWeather';
import TonightSky from '@/components/TonightSky';
import NasaApod from '@/components/NasaApod';
import Satellites from '@/components/Satellites';
import Gallery from '@/components/Gallery';
import ObjectSearch from '@/components/ObjectSearch';
import TopObjects from '@/components/TopObjects';
import FrameCalc from '@/components/FrameCalc';
import LocationPicker from '@/components/LocationPicker';
import Equipment from '@/components/Equipment';
import SkyMap from '@/components/SkyMap';

export default function Dashboard() {
    const [location, setLocation] = useState<Location>(DEFAULT_LOCATION);
    const sky = useApiData(
        signal => fetchSky(location.lat, location.lon, signal),
        [location.lat, location.lon],
    );

    return (
        <div className="app-container">
            <header className="app-header">
                <h1 className="app-title">
                    <span className="app-title-icon">🔭</span>
                    AstroView
                </h1>
                <p className="app-subtitle">Twój osobisty dashboard astronomiczny</p>
                <div className="app-location">
                    <LocationPicker location={location} onLocationChange={setLocation} />
                </div>
            </header>

            <div className="dashboard-grid">
                <div id="weather"><AstroWeather location={location} /></div>
                <div id="tonight">
                    <TonightSky data={sky.data} loading={sky.loading} error={sky.error} />
                </div>
                <div id="framecalc">
                    <FrameCalc data={sky.data} loading={sky.loading} />
                </div>
                <div id="skymap"><SkyMap location={location} /></div>

                <div id="topobjects" className="full-width">
                    <TopObjects location={location} />
                </div>

                <div id="apod" className="full-width">
                    <NasaApod />
                </div>

                <div id="satellites"><Satellites location={location} /></div>
                <div id="search"><ObjectSearch location={location} /></div>

                <div id="equipment" className="full-width">
                    <Equipment />
                </div>

                <div id="gallery" className="full-width">
                    <Gallery />
                </div>
            </div>

            <footer className="app-footer">
                <img src="/logo.png" alt="AstroView" className="footer-logo" />
                <div>AstroView © {new Date().getFullYear()} • Dane: 7Timer!, NASA, Open-Meteo, N2YO</div>
            </footer>
        </div>
    );
}

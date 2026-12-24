'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Application, Graphics } from 'pixi.js';
import { Horizon, Observer, MakeTime } from 'astronomy-engine';
import type { Location } from '@/types';
import './SkyMap.css';

interface StarFeature {
    properties: {
        mag: number;
        bv?: string;
    };
    geometry: {
        coordinates: [number, number];
    };
}

interface StarCatalog {
    type: string;
    features: StarFeature[];
}

interface SkyMapProps {
    location: Location;
}

const MAX_MAGNITUDE = 5.5;
const REFRESH_INTERVAL_MS = 30_000;

let starCatalogPromise: Promise<StarCatalog> | null = null;

function loadStarCatalog(): Promise<StarCatalog> {
    if (!starCatalogPromise) {
        starCatalogPromise = fetch('/data/stars.json').then(res => {
            if (!res.ok) {
                starCatalogPromise = null;
                throw new Error('Data not found');
            }
            return res.json() as Promise<StarCatalog>;
        });
    }
    return starCatalogPromise;
}

export default function SkyMap({ location }: SkyMapProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const appRef = useRef<Application | null>(null);
    const graphicsRef = useRef<Graphics | null>(null);
    const starDataRef = useRef<StarCatalog | null>(null);
    const locationRef = useRef<Location>(location);
    const sizeRef = useRef<number>(300);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const renderStars = useCallback(() => {
        const graphics = graphicsRef.current;
        const starData = starDataRef.current;
        if (!graphics || !starData) return;

        const size = sizeRef.current;
        const R = size / 2;
        const centerX = R;
        const centerY = R;

        const obs = new Observer(locationRef.current.lat, locationRef.current.lon, 0);
        const time = MakeTime(new Date());

        graphics.clear();

        for (const feature of starData.features) {
            const [raDeg, decDeg] = feature.geometry.coordinates;
            const raHours = raDeg < 0 ? (raDeg + 360) / 15 : raDeg / 15;
            const mag = feature.properties.mag;

            if (mag > MAX_MAGNITUDE) continue;

            const hor = Horizon(time, obs, raHours, decDeg, 'normal');
            if (hor.altitude < 0) continue;

            // Rzutowanie azymutalne: zenit w środku, horyzont na brzegu (promień R)
            const r = R * (1 - hor.altitude / 90);
            // N na górze, E po lewej stronie (układ astronomiczny)
            const theta = (hor.azimuth - 90) * (Math.PI / 180);
            const x = centerX - r * Math.cos(theta);
            const y = centerY + r * Math.sin(theta);

            const brightness = Math.max(0.1, 1 - (mag + 1.5) / 7.0);
            const radius = Math.max(1.3, Math.min(2 - mag * 0.4, 1.8));
            graphics.circle(x, y, radius).fill({ color: 0xffffff, alpha: brightness });
        }
    }, []);

    // Single initialization for catalog fetch, PixiJS app, ResizeObserver, and periodic refresh
    useEffect(() => {
        let active = true;
        let animationFrameId = 0;
        let intervalId: ReturnType<typeof setInterval> | null = null;
        let resizeObserver: ResizeObserver | null = null;

        async function init() {
            const container = containerRef.current;
            if (!container) return;

            let starData: StarCatalog;
            try {
                starData = await loadStarCatalog();
            } catch (err) {
                console.error('Failed to load star data:', err);
                if (active) {
                    setError('Nie udało się załadować katalogu gwiazd');
                    setLoading(false);
                }
                return;
            }

            if (!active || !containerRef.current) return;
            starDataRef.current = starData;

            const containerWidth = containerRef.current.clientWidth || 300;
            sizeRef.current = containerWidth;

            const app = new Application();
            await app.init({
                width: containerWidth,
                height: containerWidth,
                backgroundAlpha: 0,
                resolution: window.devicePixelRatio || 1,
                antialias: true,
            });

            if (!active || !containerRef.current) {
                app.destroy(true, { children: true, texture: true });
                return;
            }

            const existingCanvas = containerRef.current.querySelector('canvas');
            if (existingCanvas) {
                containerRef.current.removeChild(existingCanvas);
            }
            containerRef.current.appendChild(app.canvas);
            appRef.current = app;

            const graphics = new Graphics();
            app.stage.addChild(graphics);
            graphicsRef.current = graphics;

            renderStars();
            setLoading(false);

            resizeObserver = new ResizeObserver(entries => {
                const entry = entries[0];
                if (!entry || !appRef.current) return;
                const nextSize = Math.max(120, Math.round(entry.contentRect.width));
                if (nextSize === sizeRef.current) return;
                sizeRef.current = nextSize;
                appRef.current.renderer.resize(nextSize, nextSize);
                renderStars();
            });
            resizeObserver.observe(containerRef.current);

            intervalId = setInterval(() => {
                animationFrameId = requestAnimationFrame(renderStars);
            }, REFRESH_INTERVAL_MS);
        }

        init();

        return () => {
            active = false;
            if (intervalId) clearInterval(intervalId);
            if (animationFrameId) cancelAnimationFrame(animationFrameId);
            resizeObserver?.disconnect();
            graphicsRef.current = null;
            if (appRef.current) {
                appRef.current.destroy(true, { children: true, texture: true });
                appRef.current = null;
            }
        };
    }, [renderStars]);

    // Update coordinates and redraw without rebuilding PixiJS or refetching stars
    useEffect(() => {
        locationRef.current = location;
        renderStars();
    }, [location, renderStars]);

    return (
        <div className="module-card skymap-card">
            <div className="module-header skymap-header">
                <h2>🌌 Mapa Nieba</h2>
                <span className="module-subtitle">mag ≤ {MAX_MAGNITUDE}</span>
            </div>
            <div className="skymap-wrapper">
                <div className="skymap-container" ref={containerRef}>
                    {loading && <div className="skymap-loading">Ładowanie mapy...</div>}
                    {error && <div className="skymap-loading">{error}</div>}
                </div>

                <div className="skymap-label n">N</div>
                <div className="skymap-label e">E</div>
                <div className="skymap-label s">S</div>
                <div className="skymap-label w">W</div>
            </div>
        </div>
    );
}

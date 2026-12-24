'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Application, Container, Graphics, Text } from 'pixi.js';
import { Body, Equator, Horizon, MakeTime, Observer } from 'astronomy-engine';
import { CONSTELLATIONS } from '@/lib/constellations';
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

interface SolarBodyDef {
    body: Body;
    label: string;
    color: number;
    cssColor: string;
    radius: number;
    hasRing?: boolean;
}

interface VisibleSolarBody {
    label: string;
    cssColor: string;
    altitude: number;
}

const MAX_MAGNITUDE = 5.5;
const REFRESH_INTERVAL_MS = 30_000;

const SOLAR_BODIES: SolarBodyDef[] = [
    { body: Body.Moon,    label: 'Księżyc', color: 0xfff3c4, cssColor: '#fff3c4', radius: 5.5 },
    { body: Body.Jupiter, label: 'Jowisz',  color: 0xf4c995, cssColor: '#f4c995', radius: 4.2 },
    { body: Body.Saturn,  label: 'Saturn',  color: 0xe6d39c, cssColor: '#e6d39c', radius: 3.6, hasRing: true },
    { body: Body.Mars,    label: 'Mars',    color: 0xf87171, cssColor: '#f87171', radius: 3.5 },
    { body: Body.Venus,   label: 'Wenus',   color: 0xfffbeb, cssColor: '#fffbeb', radius: 4.0 },
    { body: Body.Mercury, label: 'Merkury', color: 0xcbd5e1, cssColor: '#cbd5e1', radius: 2.8 },
];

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

function projectHorToCanvas(alt: number, az: number, R: number, cx: number, cy: number): [number, number] {
    const r = R * (1 - alt / 90);
    // N on top, E on the left (astronomical sky chart convention)
    const theta = (az - 90) * (Math.PI / 180);
    return [cx - r * Math.cos(theta), cy + r * Math.sin(theta)];
}

export default function SkyMap({ location }: SkyMapProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const appRef = useRef<Application | null>(null);
    const linesGfxRef = useRef<Graphics | null>(null);
    const starsGfxRef = useRef<Graphics | null>(null);
    const bodiesGfxRef = useRef<Graphics | null>(null);
    const labelsLayerRef = useRef<Container | null>(null);
    const starDataRef = useRef<StarCatalog | null>(null);
    const locationRef = useRef<Location>(location);
    const sizeRef = useRef<number>(300);

    const [showConstellations, setShowConstellations] = useState(true);
    const [showPlanets, setShowPlanets] = useState(true);
    const showConstRef = useRef(true);
    const showPlanetsRef = useRef(true);

    const [tick, setTick] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const visibleBodies = useMemo<VisibleSolarBody[]>(() => {
        const obs = new Observer(location.lat, location.lon, 0);
        const now = new Date();
        const time = MakeTime(now);
        const list: VisibleSolarBody[] = [];
        for (const def of SOLAR_BODIES) {
            const eq = Equator(def.body, now, obs, true, true);
            const hor = Horizon(time, obs, eq.ra, eq.dec, 'normal');
            if (hor.altitude >= 0) {
                list.push({
                    label: def.label,
                    cssColor: def.cssColor,
                    altitude: Math.round(hor.altitude),
                });
            }
        }
        return list;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [location.lat, location.lon, tick]);

    const clearLabels = useCallback(() => {
        const layer = labelsLayerRef.current;
        if (!layer) return;
        const children = layer.removeChildren();
        for (const child of children) {
            child.destroy();
        }
    }, []);

    const renderScene = useCallback(() => {
        const linesGfx = linesGfxRef.current;
        const starsGfx = starsGfxRef.current;
        const bodiesGfx = bodiesGfxRef.current;
        const labelsLayer = labelsLayerRef.current;
        const starData = starDataRef.current;

        if (!linesGfx || !starsGfx || !bodiesGfx || !labelsLayer || !starData) return;

        const size = sizeRef.current;
        const R = size / 2;
        const cx = R;
        const cy = R;

        const obs = new Observer(locationRef.current.lat, locationRef.current.lon, 0);
        const now = new Date();
        const time = MakeTime(now);

        linesGfx.clear();
        starsGfx.clear();
        bodiesGfx.clear();
        clearLabels();

        // 1. Constellations
        if (showConstRef.current) {
            for (const constellation of CONSTELLATIONS) {
                for (const [[ra1, dec1], [ra2, dec2]] of constellation.segments) {
                    const h1 = Horizon(time, obs, ra1, dec1, 'normal');
                    const h2 = Horizon(time, obs, ra2, dec2, 'normal');
                    if (h1.altitude < 0 && h2.altitude < 0) continue;

                    const [x1, y1] = projectHorToCanvas(Math.max(0, h1.altitude), h1.azimuth, R, cx, cy);
                    const [x2, y2] = projectHorToCanvas(Math.max(0, h2.altitude), h2.azimuth, R, cx, cy);
                    linesGfx.moveTo(x1, y1).lineTo(x2, y2).stroke({ width: 1, color: 0x7c9bff, alpha: 0.28 });
                }

                const lblHor = Horizon(time, obs, constellation.labelPos[0], constellation.labelPos[1], 'normal');
                if (lblHor.altitude > 6) {
                    const [lx, ly] = projectHorToCanvas(lblHor.altitude, lblHor.azimuth, R, cx, cy);
                    const txt = new Text({
                        text: constellation.name,
                        style: {
                            fontSize: 9,
                            fill: 0x8ea6ff,
                            fontFamily: 'Space Grotesk, sans-serif',
                        },
                    });
                    txt.alpha = 0.45;
                    txt.anchor.set(0.5);
                    txt.position.set(lx, ly);
                    labelsLayer.addChild(txt);
                }
            }
        }

        // 2. Stars
        for (const feature of starData.features) {
            const [raDeg, decDeg] = feature.geometry.coordinates;
            const raHours = raDeg < 0 ? (raDeg + 360) / 15 : raDeg / 15;
            const mag = feature.properties.mag;
            if (mag > MAX_MAGNITUDE) continue;

            const hor = Horizon(time, obs, raHours, decDeg, 'normal');
            if (hor.altitude < 0) continue;

            const [x, y] = projectHorToCanvas(hor.altitude, hor.azimuth, R, cx, cy);
            const brightness = Math.max(0.12, 1 - (mag + 1.5) / 7.0);
            const radius = Math.max(1.1, Math.min(2.2 - mag * 0.4, 2.0));
            starsGfx.circle(x, y, radius).fill({ color: 0xffffff, alpha: brightness });
        }

        // 3. Moon & Planets
        if (showPlanetsRef.current) {
            for (const def of SOLAR_BODIES) {
                const eq = Equator(def.body, now, obs, true, true);
                const hor = Horizon(time, obs, eq.ra, eq.dec, 'normal');
                if (hor.altitude < 0) continue;

                const [x, y] = projectHorToCanvas(hor.altitude, hor.azimuth, R, cx, cy);

                // Soft glow halo
                bodiesGfx.circle(x, y, def.radius * 2.2).fill({ color: def.color, alpha: 0.18 });
                // Main disc
                bodiesGfx.circle(x, y, def.radius).fill({ color: def.color, alpha: 0.95 });

                if (def.hasRing) {
                    bodiesGfx
                        .ellipse(x, y, def.radius * 1.9, def.radius * 0.7)
                        .stroke({ width: 1.1, color: def.color, alpha: 0.75 });
                }

                const label = new Text({
                    text: def.label,
                    style: {
                        fontSize: 10,
                        fontWeight: '600',
                        fill: def.color,
                        fontFamily: 'Space Grotesk, sans-serif',
                    },
                });
                label.anchor.set(0.5, 1);
                label.position.set(x, y - def.radius - 4);
                labelsLayer.addChild(label);
            }
        }
    }, [clearLabels]);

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

            const linesGfx = new Graphics();
            const starsGfx = new Graphics();
            const bodiesGfx = new Graphics();
            const labelsLayer = new Container();

            app.stage.addChild(linesGfx, starsGfx, bodiesGfx, labelsLayer);

            linesGfxRef.current = linesGfx;
            starsGfxRef.current = starsGfx;
            bodiesGfxRef.current = bodiesGfx;
            labelsLayerRef.current = labelsLayer;

            renderScene();
            setLoading(false);

            resizeObserver = new ResizeObserver(entries => {
                const entry = entries[0];
                if (!entry || !appRef.current) return;
                const nextSize = Math.max(120, Math.round(entry.contentRect.width));
                if (nextSize === sizeRef.current) return;
                sizeRef.current = nextSize;
                appRef.current.renderer.resize(nextSize, nextSize);
                renderScene();
            });
            resizeObserver.observe(containerRef.current);

            intervalId = setInterval(() => {
                setTick(t => t + 1);
                animationFrameId = requestAnimationFrame(renderScene);
            }, REFRESH_INTERVAL_MS);
        }

        init();

        return () => {
            active = false;
            if (intervalId) clearInterval(intervalId);
            if (animationFrameId) cancelAnimationFrame(animationFrameId);
            resizeObserver?.disconnect();
            linesGfxRef.current = null;
            starsGfxRef.current = null;
            bodiesGfxRef.current = null;
            labelsLayerRef.current = null;
            if (appRef.current) {
                appRef.current.destroy(true, { children: true, texture: true });
                appRef.current = null;
            }
        };
    }, [renderScene]);

    useEffect(() => {
        locationRef.current = location;
        renderScene();
    }, [location, renderScene]);

    const toggleConstellations = () => {
        const next = !showConstellations;
        showConstRef.current = next;
        setShowConstellations(next);
        renderScene();
    };

    const togglePlanets = () => {
        const next = !showPlanets;
        showPlanetsRef.current = next;
        setShowPlanets(next);
        renderScene();
    };

    return (
        <div className="module-card skymap-card">
            <div className="module-header skymap-header">
                <h2>🌌 Mapa Nieba</h2>
                <div className="skymap-toggles">
                    <button
                        type="button"
                        className={`skymap-toggle ${showConstellations ? 'active' : ''}`}
                        onClick={toggleConstellations}
                    >
                        Konstelacje
                    </button>
                    <button
                        type="button"
                        className={`skymap-toggle ${showPlanets ? 'active' : ''}`}
                        onClick={togglePlanets}
                    >
                        Planety
                    </button>
                </div>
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

            <div className="skymap-legend">
                {visibleBodies.length === 0 ? (
                    <span className="skymap-legend-empty">Brak planet i Księżyca nad horyzontem</span>
                ) : (
                    visibleBodies.map(body => (
                        <span key={body.label} className="skymap-legend-item">
                            <span className="skymap-legend-dot" style={{ background: body.cssColor }} />
                            {body.label} <span className="skymap-legend-alt">{body.altitude}°</span>
                        </span>
                    ))
                )}
            </div>
        </div>
    );
}

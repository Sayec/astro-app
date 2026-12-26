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

interface PreparedStar {
    raHours: number;
    decDeg: number;
    radius: number;
    brightness: number;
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

type SkyPhaseId = 'day' | 'civil' | 'nautical' | 'astronomical' | 'night';

interface SkyPhaseInfo {
    id: SkyPhaseId;
    label: string;
    icon: string;
    sunAltitude: number;
    sunAzimuth: number;
    starAlphaScale: number;
    constellationAlphaScale: number;
}

const MAX_MAGNITUDE = 5.5;
const REFRESH_INTERVAL_MS = 30_000;
const MIN_OFFSET_MINUTES = -12 * 60;
const MAX_OFFSET_MINUTES = 12 * 60;
const OFFSET_STEP_MINUTES = 15;
const HOUR_STEP_MINUTES = 60;

const SOLAR_BODIES: SolarBodyDef[] = [
    { body: Body.Moon,    label: 'Księżyc', color: 0xfff3c4, cssColor: '#fff3c4', radius: 5.5 },
    { body: Body.Jupiter, label: 'Jowisz',  color: 0xf4c995, cssColor: '#f4c995', radius: 4.2 },
    { body: Body.Saturn,  label: 'Saturn',  color: 0xe6d39c, cssColor: '#e6d39c', radius: 3.6, hasRing: true },
    { body: Body.Mars,    label: 'Mars',    color: 0xf87171, cssColor: '#f87171', radius: 3.5 },
    { body: Body.Venus,   label: 'Wenus',   color: 0xfffbeb, cssColor: '#fffbeb', radius: 4.0 },
    { body: Body.Mercury, label: 'Merkury', color: 0xcbd5e1, cssColor: '#cbd5e1', radius: 2.8 },
];

let preparedStarsPromise: Promise<PreparedStar[]> | null = null;

function loadPreparedStars(): Promise<PreparedStar[]> {
    if (!preparedStarsPromise) {
        preparedStarsPromise = fetch('/data/stars.json')
            .then(res => {
                if (!res.ok) {
                    preparedStarsPromise = null;
                    throw new Error('Data not found');
                }
                return res.json() as Promise<StarCatalog>;
            })
            .then(catalog => {
                const stars: PreparedStar[] = [];
                for (const feature of catalog.features) {
                    const mag = feature.properties.mag;
                    if (mag > MAX_MAGNITUDE) continue;
                    const [raDeg, decDeg] = feature.geometry.coordinates;
                    const raHours = raDeg < 0 ? (raDeg + 360) / 15 : raDeg / 15;
                    const brightness = Math.max(0.12, 1 - (mag + 1.5) / 7.0);
                    const radius = Math.max(1.1, Math.min(2.2 - mag * 0.4, 2.0));
                    stars.push({ raHours, decDeg, radius, brightness });
                }
                return stars;
            });
    }
    return preparedStarsPromise;
}

function clampOffsetMinutes(value: number): number {
    if (!Number.isFinite(value)) return 0;
    const snapped = Math.round(value / OFFSET_STEP_MINUTES) * OFFSET_STEP_MINUTES;
    return Math.max(MIN_OFFSET_MINUTES, Math.min(MAX_OFFSET_MINUTES, snapped));
}

function getSkyPhase(date: Date, obs: Observer): SkyPhaseInfo {
    const time = MakeTime(date);
    const sunEq = Equator(Body.Sun, date, obs, true, true);
    const sunHor = Horizon(time, obs, sunEq.ra, sunEq.dec, 'normal');
    const alt = sunHor.altitude;
    const az = sunHor.azimuth;

    if (alt >= 0) {
        return {
            id: 'day',
            label: 'Dzień',
            icon: '☀️',
            sunAltitude: alt,
            sunAzimuth: az,
            starAlphaScale: 0.28,
            constellationAlphaScale: 0.35,
        };
    }

    if (alt < -18) {
        return {
            id: 'night',
            label: 'Noc',
            icon: '🌑',
            sunAltitude: alt,
            sunAzimuth: az,
            starAlphaScale: 1,
            constellationAlphaScale: 1,
        };
    }

    const later = new Date(date.getTime() + 60_000);
    const sunEqLater = Equator(Body.Sun, later, obs, true, true);
    const sunAltLater = Horizon(MakeTime(later), obs, sunEqLater.ra, sunEqLater.dec, 'normal').altitude;
    const isDawn = sunAltLater > alt;

    if (alt >= -6) {
        return {
            id: 'civil',
            label: isDawn ? 'Świt cywilny' : 'Zmierzch cywilny',
            icon: isDawn ? '🌅' : '🌇',
            sunAltitude: alt,
            sunAzimuth: az,
            starAlphaScale: 0.55,
            constellationAlphaScale: 0.55,
        };
    }

    if (alt >= -12) {
        return {
            id: 'nautical',
            label: isDawn ? 'Świt żeglarski' : 'Zmierzch żeglarski',
            icon: '🌆',
            sunAltitude: alt,
            sunAzimuth: az,
            starAlphaScale: 0.8,
            constellationAlphaScale: 0.8,
        };
    }

    return {
        id: 'astronomical',
        label: isDawn ? 'Świt astro.' : 'Zmierzch astro.',
        icon: '✨',
        sunAltitude: alt,
        sunAzimuth: az,
        starAlphaScale: 0.95,
        constellationAlphaScale: 0.95,
    };
}

function formatOffsetLabel(offsetMinutes: number): string {
    if (offsetMinutes === 0) return 'Na żywo';
    const sign = offsetMinutes > 0 ? '+' : '-';
    const abs = Math.abs(offsetMinutes);
    const hours = Math.floor(abs / 60);
    const mins = abs % 60;
    if (hours > 0 && mins > 0) return `${sign}${hours}h ${mins}m`;
    if (hours > 0) return `${sign}${hours}h`;
    return `${sign}${mins}m`;
}

function formatDisplayTime(targetDate: Date, nowDate: Date): { clock: string; dayHint: string | null } {
    const clock = targetDate.toLocaleTimeString('pl-PL', {
        hour: '2-digit',
        minute: '2-digit',
    });

    const startOfNow = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate()).getTime();
    const startOfTarget = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate()).getTime();
    const dayDiff = Math.round((startOfTarget - startOfNow) / 86_400_000);

    if (dayDiff === 1) return { clock, dayHint: 'jutro' };
    if (dayDiff === -1) return { clock, dayHint: 'wczoraj' };
    if (dayDiff !== 0) {
        return {
            clock,
            dayHint: targetDate.toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit' }),
        };
    }
    return { clock, dayHint: null };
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
    const constLabelsRef = useRef<Text[]>([]);
    const bodyLabelsRef = useRef<Text[]>([]);
    const sunLabelRef = useRef<Text | null>(null);
    const starDataRef = useRef<PreparedStar[] | null>(null);
    const locationRef = useRef<Location>(location);
    const sizeRef = useRef<number>(300);
    const rafIdRef = useRef<number>(0);

    const [showConstellations, setShowConstellations] = useState(true);
    const [showPlanets, setShowPlanets] = useState(true);
    const showConstRef = useRef(true);
    const showPlanetsRef = useRef(true);

    const [offsetMinutes, setOffsetMinutes] = useState(0);
    const offsetMinutesRef = useRef(0);

    const [nowMs, setNowMs] = useState<number | null>(null);
    const nowMsRef = useRef<number | null>(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const { visibleBodies, skyPhase, displayClock, dayHint } = useMemo(() => {
        if (nowMs === null) {
            return {
                visibleBodies: [] as VisibleSolarBody[],
                skyPhase: null as SkyPhaseInfo | null,
                displayClock: '--:--',
                dayHint: null as string | null,
            };
        }

        const nowDate = new Date(nowMs);
        const targetDate = new Date(nowMs + offsetMinutes * 60_000);
        const obs = new Observer(location.lat, location.lon, 0);
        const time = MakeTime(targetDate);

        const list: VisibleSolarBody[] = [];
        for (const def of SOLAR_BODIES) {
            const eq = Equator(def.body, targetDate, obs, true, true);
            const hor = Horizon(time, obs, eq.ra, eq.dec, 'normal');
            if (hor.altitude >= 0) {
                list.push({
                    label: def.label,
                    cssColor: def.cssColor,
                    altitude: Math.round(hor.altitude),
                });
            }
        }

        const phase = getSkyPhase(targetDate, obs);
        const { clock, dayHint: hint } = formatDisplayTime(targetDate, nowDate);

        return {
            visibleBodies: list,
            skyPhase: phase,
            displayClock: clock,
            dayHint: hint,
        };
    }, [location.lat, location.lon, nowMs, offsetMinutes]);

    const renderScene = useCallback(() => {
        const linesGfx = linesGfxRef.current;
        const starsGfx = starsGfxRef.current;
        const bodiesGfx = bodiesGfxRef.current;
        const starData = starDataRef.current;

        if (!linesGfx || !starsGfx || !bodiesGfx || !starData) return;

        const size = sizeRef.current;
        const R = size / 2;
        const cx = R;
        const cy = R;

        const obs = new Observer(locationRef.current.lat, locationRef.current.lon, 0);
        const baseNow = nowMsRef.current ?? Date.now();
        const targetDate = new Date(baseNow + offsetMinutesRef.current * 60_000);
        const time = MakeTime(targetDate);
        const phase = getSkyPhase(targetDate, obs);

        linesGfx.clear();
        starsGfx.clear();
        bodiesGfx.clear();

        // 1. Constellations
        const constLabels = constLabelsRef.current;
        for (let i = 0; i < CONSTELLATIONS.length; i++) {
            const constellation = CONSTELLATIONS[i];
            const txt = constLabels[i];

            if (!showConstRef.current) {
                if (txt) txt.visible = false;
                continue;
            }

            for (const [[ra1, dec1], [ra2, dec2]] of constellation.segments) {
                const h1 = Horizon(time, obs, ra1, dec1, 'normal');
                const h2 = Horizon(time, obs, ra2, dec2, 'normal');
                if (h1.altitude < 0 && h2.altitude < 0) continue;

                const [x1, y1] = projectHorToCanvas(Math.max(0, h1.altitude), h1.azimuth, R, cx, cy);
                const [x2, y2] = projectHorToCanvas(Math.max(0, h2.altitude), h2.azimuth, R, cx, cy);
                linesGfx
                    .moveTo(x1, y1)
                    .lineTo(x2, y2)
                    .stroke({ width: 1, color: 0x7c9bff, alpha: 0.28 * phase.constellationAlphaScale });
            }

            if (txt) {
                const lblHor = Horizon(time, obs, constellation.labelPos[0], constellation.labelPos[1], 'normal');
                if (lblHor.altitude > 6) {
                    const [lx, ly] = projectHorToCanvas(lblHor.altitude, lblHor.azimuth, R, cx, cy);
                    txt.alpha = 0.45 * phase.constellationAlphaScale;
                    txt.position.set(lx, ly);
                    txt.visible = true;
                } else {
                    txt.visible = false;
                }
            }
        }

        // 2. Stars
        for (const star of starData) {
            const hor = Horizon(time, obs, star.raHours, star.decDeg, 'normal');
            if (hor.altitude < 0) continue;

            const [x, y] = projectHorToCanvas(hor.altitude, hor.azimuth, R, cx, cy);
            starsGfx.circle(x, y, star.radius).fill({
                color: 0xffffff,
                alpha: star.brightness * phase.starAlphaScale,
            });
        }

        // 3. Sun (when above horizon)
        const sunLabel = sunLabelRef.current;
        if (phase.sunAltitude >= 0) {
            const [sx, sy] = projectHorToCanvas(phase.sunAltitude, phase.sunAzimuth, R, cx, cy);
            bodiesGfx.circle(sx, sy, 18).fill({ color: 0xfde047, alpha: 0.16 });
            bodiesGfx.circle(sx, sy, 10.5).fill({ color: 0xfef08a, alpha: 0.35 });
            bodiesGfx.circle(sx, sy, 6.2).fill({ color: 0xfef9c3, alpha: 0.98 });
            if (sunLabel) {
                sunLabel.position.set(sx, sy - 11);
                sunLabel.visible = true;
            }
        } else if (sunLabel) {
            sunLabel.visible = false;
        }

        // 4. Moon & Planets
        const bodyLabels = bodyLabelsRef.current;
        for (let i = 0; i < SOLAR_BODIES.length; i++) {
            const def = SOLAR_BODIES[i];
            const label = bodyLabels[i];

            if (!showPlanetsRef.current) {
                if (label) label.visible = false;
                continue;
            }

            const eq = Equator(def.body, targetDate, obs, true, true);
            const hor = Horizon(time, obs, eq.ra, eq.dec, 'normal');
            if (hor.altitude < 0) {
                if (label) label.visible = false;
                continue;
            }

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

            if (label) {
                label.position.set(x, y - def.radius - 4);
                label.visible = true;
            }
        }
    }, []);

    const scheduleRender = useCallback(() => {
        if (rafIdRef.current) return;
        rafIdRef.current = requestAnimationFrame(() => {
            rafIdRef.current = 0;
            renderScene();
        });
    }, [renderScene]);

    useEffect(() => {
        let active = true;
        let intervalId: ReturnType<typeof setInterval> | null = null;
        let resizeObserver: ResizeObserver | null = null;

        const initialNow = Date.now();
        nowMsRef.current = initialNow;
        setNowMs(initialNow);

        async function init() {
            const container = containerRef.current;
            if (!container) return;

            let starData: PreparedStar[];
            try {
                starData = await loadPreparedStars();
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

            // Pre-create reusable PixiJS Text labels for smooth scrubbing
            const constLabels = CONSTELLATIONS.map(constellation => {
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
                txt.visible = false;
                labelsLayer.addChild(txt);
                return txt;
            });

            const bodyLabels = SOLAR_BODIES.map(def => {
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
                label.visible = false;
                labelsLayer.addChild(label);
                return label;
            });

            const sunLabel = new Text({
                text: 'Słońce',
                style: {
                    fontSize: 10,
                    fontWeight: '600',
                    fill: 0xfef08a,
                    fontFamily: 'Space Grotesk, sans-serif',
                },
            });
            sunLabel.anchor.set(0.5, 1);
            sunLabel.visible = false;
            labelsLayer.addChild(sunLabel);

            app.stage.addChild(linesGfx, starsGfx, bodiesGfx, labelsLayer);

            linesGfxRef.current = linesGfx;
            starsGfxRef.current = starsGfx;
            bodiesGfxRef.current = bodiesGfx;
            constLabelsRef.current = constLabels;
            bodyLabelsRef.current = bodyLabels;
            sunLabelRef.current = sunLabel;

            renderScene();
            setLoading(false);

            resizeObserver = new ResizeObserver(entries => {
                const entry = entries[0];
                if (!entry || !appRef.current) return;
                const nextSize = Math.max(120, Math.round(entry.contentRect.width));
                if (nextSize === sizeRef.current) return;
                sizeRef.current = nextSize;
                appRef.current.renderer.resize(nextSize, nextSize);
                scheduleRender();
            });
            resizeObserver.observe(containerRef.current);

            intervalId = setInterval(() => {
                const nextNow = Date.now();
                nowMsRef.current = nextNow;
                setNowMs(nextNow);
                scheduleRender();
            }, REFRESH_INTERVAL_MS);
        }

        init();

        return () => {
            active = false;
            if (intervalId) clearInterval(intervalId);
            if (rafIdRef.current) {
                cancelAnimationFrame(rafIdRef.current);
                rafIdRef.current = 0;
            }
            resizeObserver?.disconnect();
            linesGfxRef.current = null;
            starsGfxRef.current = null;
            bodiesGfxRef.current = null;
            constLabelsRef.current = [];
            bodyLabelsRef.current = [];
            sunLabelRef.current = null;
            if (appRef.current) {
                appRef.current.destroy(true, { children: true, texture: true });
                appRef.current = null;
            }
        };
    }, [renderScene, scheduleRender]);

    useEffect(() => {
        locationRef.current = location;
        scheduleRender();
    }, [location, scheduleRender]);

    const updateOffsetMinutes = useCallback((nextMinutes: number) => {
        const clamped = clampOffsetMinutes(nextMinutes);
        offsetMinutesRef.current = clamped;
        setOffsetMinutes(clamped);
        scheduleRender();
    }, [scheduleRender]);

    const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        updateOffsetMinutes(Number(e.target.value));
    };

    const handleShiftHours = (deltaHours: number) => {
        updateOffsetMinutes(offsetMinutesRef.current + deltaHours * HOUR_STEP_MINUTES);
    };

    const handleResetNow = () => {
        const currentNow = Date.now();
        nowMsRef.current = currentNow;
        setNowMs(currentNow);
        updateOffsetMinutes(0);
    };

    const toggleConstellations = () => {
        const next = !showConstellations;
        showConstRef.current = next;
        setShowConstellations(next);
        scheduleRender();
    };

    const togglePlanets = () => {
        const next = !showPlanets;
        showPlanetsRef.current = next;
        setShowPlanets(next);
        scheduleRender();
    };

    const phaseClass = skyPhase ? `sky-phase-${skyPhase.id}` : 'sky-phase-night';
    const isLive = offsetMinutes === 0;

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
                <div className={`skymap-container ${phaseClass}`} ref={containerRef}>
                    {loading && <div className="skymap-loading">Ładowanie mapy...</div>}
                    {error && <div className="skymap-loading">{error}</div>}
                </div>

                <div className="skymap-label n">N</div>
                <div className="skymap-label e">E</div>
                <div className="skymap-label s">S</div>
                <div className="skymap-label w">W</div>
            </div>

            <div className="skymap-timebar">
                <div className="skymap-timebar-top">
                    <div className="skymap-time-readout">
                        <span className="skymap-time-clock">{displayClock}</span>
                        {dayHint && <span className="skymap-time-day">{dayHint}</span>}
                        <span className={`skymap-time-offset ${isLive ? 'live' : 'shifted'}`}>
                            {formatOffsetLabel(offsetMinutes)}
                        </span>
                        {skyPhase && (
                            <span
                                className={`skymap-phase-badge ${phaseClass}`}
                                title={`Wysokość Słońca: ${skyPhase.sunAltitude.toFixed(1)}°`}
                            >
                                <span>{skyPhase.icon}</span>
                                <span>{skyPhase.label}</span>
                            </span>
                        )}
                    </div>

                    <div className="skymap-time-actions">
                        <button
                            type="button"
                            className="skymap-time-btn"
                            onClick={() => handleShiftHours(-1)}
                            disabled={offsetMinutes <= MIN_OFFSET_MINUTES}
                            title="Cofnij o 1 godzinę"
                        >
                            −1h
                        </button>
                        <button
                            type="button"
                            className={`skymap-time-btn skymap-time-now ${isLive ? 'active' : ''}`}
                            onClick={handleResetNow}
                            disabled={isLive}
                            title="Wróć do aktualnego czasu"
                        >
                            Teraz
                        </button>
                        <button
                            type="button"
                            className="skymap-time-btn"
                            onClick={() => handleShiftHours(1)}
                            disabled={offsetMinutes >= MAX_OFFSET_MINUTES}
                            title="Przesuń o 1 godzinę do przodu"
                        >
                            +1h
                        </button>
                    </div>
                </div>

                <div className="skymap-slider-row">
                    <span className="skymap-slider-bound">−12h</span>
                    <input
                        type="range"
                        className="skymap-slider"
                        min={MIN_OFFSET_MINUTES}
                        max={MAX_OFFSET_MINUTES}
                        step={OFFSET_STEP_MINUTES}
                        value={offsetMinutes}
                        onChange={handleSliderChange}
                        aria-label="Przesunięcie czasu mapy nieba"
                    />
                    <span className="skymap-slider-bound">+12h</span>
                </div>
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

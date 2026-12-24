'use client';

import { useState } from 'react';
import type { SkyData } from '@/types';
import './FrameCalc.css';

interface FrameCalcProps {
    data: SkyData | null;
    loading: boolean;
}

function parseDarkWindow(start: string, end: string): number {
    const [sh, sm] = start.split(':').map(Number);
    const [eh, em] = end.split(':').map(Number);
    const startMin = sh * 60 + sm;
    let endMin = eh * 60 + em;
    if (endMin <= startMin) endMin += 24 * 60;
    return endMin - startMin;
}

function formatDuration(totalMinutes: number): string {
    const h = Math.floor(totalMinutes / 60);
    const m = Math.round(totalMinutes % 60);
    if (h === 0) return `${m}min`;
    return `${h}h ${m}min`;
}

export default function FrameCalc({ data: skyData, loading }: FrameCalcProps) {
    const [exposureInput, setExposureInput] = useState('30');
    const [ditheringInput, setDitheringInput] = useState('10');

    if (loading) return <div className="module-card loading">⏳ Ładowanie...</div>;
    if (!skyData) return null;

    const exposureSec = Math.max(1, Math.min(3600, Number.parseInt(exposureInput, 10) || 1));
    const ditheringSec = Math.max(0, Math.min(300, Number.parseInt(ditheringInput, 10) || 0));

    const isAstronomical = skyData.astronomicalNight ?? true;
    const darkMinutes = parseDarkWindow(skyData.darkHoursStart, skyData.darkHoursEnd);
    const cycleSeconds = exposureSec + ditheringSec;
    const totalFrames = cycleSeconds > 0 ? Math.floor((darkMinutes * 60) / cycleSeconds) : 0;
    const totalExposureMin = (totalFrames * exposureSec) / 60;
    const usedPercent = cycleSeconds > 0
        ? Math.min(100, Math.round(((totalFrames * cycleSeconds) / (darkMinutes * 60)) * 100))
        : 0;

    return (
        <div className="module-card frame-calc">
            <div className="module-header">
                <h2>📷 Kalkulator klatek</h2>
                <span className="module-subtitle">
                    {isAstronomical ? 'Noc astr.' : 'Zmierzch żegl.'}: {skyData.darkHoursStart} – {skyData.darkHoursEnd} ({formatDuration(darkMinutes)})
                </span>
            </div>

            <div className="frame-calc-body">
                <div className="fc-inputs">
                    <div className="fc-field">
                        <label htmlFor="fc-exposure">Ekspozycja (s)</label>
                        <input
                            id="fc-exposure"
                            type="number"
                            min={1}
                            max={3600}
                            value={exposureInput}
                            onChange={e => setExposureInput(e.target.value)}
                            onBlur={() => setExposureInput(String(exposureSec))}
                        />
                    </div>
                    <div className="fc-field">
                        <label htmlFor="fc-dithering">Dithering (s)</label>
                        <input
                            id="fc-dithering"
                            type="number"
                            min={0}
                            max={300}
                            value={ditheringInput}
                            onChange={e => setDitheringInput(e.target.value)}
                            onBlur={() => setDitheringInput(String(ditheringSec))}
                        />
                    </div>
                </div>

                <div className="fc-results">
                    <div className="fc-result-card fc-primary">
                        <span className="fc-result-value">{totalFrames}</span>
                        <span className="fc-result-label">klatek</span>
                    </div>
                    <div className="fc-result-card">
                        <span className="fc-result-value">{formatDuration(totalExposureMin)}</span>
                        <span className="fc-result-label">łączna ekspozycja</span>
                    </div>
                    <div className="fc-result-card">
                        <span className="fc-result-value">{usedPercent}%</span>
                        <span className="fc-result-label">okna ciemnego nieba</span>
                    </div>
                </div>

                <div className="fc-progress-track">
                    <div
                        className="fc-progress-bar"
                        style={{ width: `${usedPercent}%` }}
                    />
                </div>
            </div>
        </div>
    );
}

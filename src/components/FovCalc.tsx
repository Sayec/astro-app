'use client';

import { useState } from 'react';
import { DSO_CATALOG } from '@/lib/dsoCatalog';
import { DEFAULT_RIG, evaluateObjectFit, type RigConfig } from '@/lib/fov';
import FovPreview from '@/components/FovPreview';
import './FovCalc.css';

const CUSTOM_ID = '__custom__';

export default function FovCalc() {
    const [selectedId, setSelectedId] = useState<string>('M81');
    const [customW, setCustomW] = useState('30');
    const [customH, setCustomH] = useState('20');

    const [focalLength, setFocalLength] = useState(String(DEFAULT_RIG.focalLengthMm));
    const [sensorW, setSensorW] = useState(String(DEFAULT_RIG.sensorWidthMm));
    const [sensorH, setSensorH] = useState(String(DEFAULT_RIG.sensorHeightMm));
    const [pixelSize, setPixelSize] = useState(String(DEFAULT_RIG.pixelSizeUm));

    const rig: RigConfig = {
        name: 'Własny zestaw',
        focalLengthMm: Math.max(10, Number(focalLength) || DEFAULT_RIG.focalLengthMm),
        apertureMm: DEFAULT_RIG.apertureMm,
        sensorWidthMm: Math.max(1, Number(sensorW) || DEFAULT_RIG.sensorWidthMm),
        sensorHeightMm: Math.max(1, Number(sensorH) || DEFAULT_RIG.sensorHeightMm),
        pixelSizeUm: Math.max(0.5, Number(pixelSize) || DEFAULT_RIG.pixelSizeUm),
    };

    const selectedObj = selectedId === CUSTOM_ID
        ? null
        : DSO_CATALOG.find(o => o.id === selectedId) ?? DSO_CATALOG[0];

    const sizeArcmin: [number, number] = selectedObj
        ? selectedObj.sizeArcmin
        : [Math.max(0.5, Number(customW) || 1), Math.max(0.5, Number(customH) || 1)];

    const fit = evaluateObjectFit(sizeArcmin, rig);

    function resetRig() {
        setFocalLength(String(DEFAULT_RIG.focalLengthMm));
        setSensorW(String(DEFAULT_RIG.sensorWidthMm));
        setSensorH(String(DEFAULT_RIG.sensorHeightMm));
        setPixelSize(String(DEFAULT_RIG.pixelSizeUm));
    }

    return (
        <div className="module-card fov-calc">
            <div className="module-header">
                <h2>🎯 Kalkulator kadru (FOV)</h2>
                <button type="button" className="fov-reset-btn" onClick={resetRig}>
                    Reset: BKP 150/750
                </button>
            </div>

            <div className="fov-calc-body">
                <div className="fov-calc-controls">
                    <div className="fov-field">
                        <label htmlFor="fov-object">Obiekt</label>
                        <select
                            id="fov-object"
                            value={selectedId}
                            onChange={e => setSelectedId(e.target.value)}
                        >
                            {DSO_CATALOG.map(obj => (
                                <option key={obj.id} value={obj.id}>
                                    {obj.id} — {obj.name} ({obj.sizeArcmin[0]}′×{obj.sizeArcmin[1]}′)
                                </option>
                            ))}
                            <option value={CUSTOM_ID}>Własny rozmiar (minuty łuku)</option>
                        </select>
                    </div>

                    {selectedId === CUSTOM_ID && (
                        <div className="fov-row-2">
                            <div className="fov-field">
                                <label htmlFor="fov-cw">Szer. (′)</label>
                                <input id="fov-cw" type="number" step="0.5" min={0.5} value={customW} onChange={e => setCustomW(e.target.value)} />
                            </div>
                            <div className="fov-field">
                                <label htmlFor="fov-ch">Wys. (′)</label>
                                <input id="fov-ch" type="number" step="0.5" min={0.5} value={customH} onChange={e => setCustomH(e.target.value)} />
                            </div>
                        </div>
                    )}

                    <div className="fov-row-4">
                        <div className="fov-field">
                            <label htmlFor="fov-fl">Ogniskowa (mm)</label>
                            <input id="fov-fl" type="number" min={10} max={5000} value={focalLength} onChange={e => setFocalLength(e.target.value)} />
                        </div>
                        <div className="fov-field">
                            <label htmlFor="fov-sw">Matryca W (mm)</label>
                            <input id="fov-sw" type="number" step="0.01" min={1} value={sensorW} onChange={e => setSensorW(e.target.value)} />
                        </div>
                        <div className="fov-field">
                            <label htmlFor="fov-sh">Matryca H (mm)</label>
                            <input id="fov-sh" type="number" step="0.01" min={1} value={sensorH} onChange={e => setSensorH(e.target.value)} />
                        </div>
                        <div className="fov-field">
                            <label htmlFor="fov-px">Piksel (µm)</label>
                            <input id="fov-px" type="number" step="0.01" min={0.5} value={pixelSize} onChange={e => setPixelSize(e.target.value)} />
                        </div>
                    </div>

                    <div className="fov-metrics">
                        <div className="fov-metric">
                            <span className="fov-metric-val">{fit.fov.widthArcmin}′×{fit.fov.heightArcmin}′</span>
                            <span className="fov-metric-lbl">Pole widzenia</span>
                        </div>
                        <div className="fov-metric">
                            <span className="fov-metric-val">{fit.fov.pixelScaleArcsec}&quot;/px</span>
                            <span className="fov-metric-lbl">Skala</span>
                        </div>
                        <div className="fov-metric">
                            <span className={`fov-metric-val fit-text-${fit.level}`}>{fit.maxFillPct}%</span>
                            <span className="fov-metric-lbl">{fit.shortLabel}</span>
                        </div>
                    </div>

                    <div className={`fov-verdict fit-${fit.level}`}>
                        <strong>{fit.label}:</strong> {fit.summary}
                    </div>
                </div>

                <div className="fov-calc-preview">
                    <FovPreview
                        fov={fit.fov}
                        sizeArcmin={sizeArcmin}
                        label={selectedObj?.id ?? 'Własny obiekt'}
                    />
                </div>
            </div>
        </div>
    );
}

'use client';

import type { FovMetrics } from '@/lib/fov';
import './FovPreview.css';

interface FovPreviewProps {
    fov: FovMetrics;
    sizeArcmin: [number, number];
    label?: string;
    compact?: boolean;
}

export default function FovPreview({ fov, sizeArcmin, label, compact = false }: FovPreviewProps) {
    const viewW = compact ? 160 : 280;
    const viewH = compact ? 116 : 196;
    const pad = compact ? 12 : 20;

    const frameW = Math.max(0.1, fov.widthArcmin);
    const frameH = Math.max(0.1, fov.heightArcmin);
    const objW = Math.max(0.1, sizeArcmin[0]);
    const objH = Math.max(0.1, sizeArcmin[1]);

    // Scale world so both the sensor frame and oversized objects remain visible
    const worldW = Math.max(frameW, objW) * 1.15;
    const worldH = Math.max(frameH, objH) * 1.15;
    const scale = Math.min((viewW - pad * 2) / worldW, (viewH - pad * 2) / worldH);

    const cx = viewW / 2;
    const cy = viewH / 2;
    const rectW = frameW * scale;
    const rectH = frameH * scale;
    const rx = Math.max(2.5, (objW * scale) / 2);
    const ry = Math.max(2.5, (objH * scale) / 2);

    const isOversized = objW > frameW || objH > frameH;

    return (
        <div className={`fov-preview ${compact ? 'compact' : ''}`}>
            <svg
                viewBox={`0 0 ${viewW} ${viewH}`}
                className="fov-svg"
                role="img"
                aria-label={
                    label
                        ? `Podgląd kadru: ${label} (${objW}×${objH}') w polu ${frameW}×${frameH}'`
                        : `Podgląd kadru: ${objW}×${objH}' w polu ${frameW}×${frameH}'`
                }
            >
                <defs>
                    <radialGradient id={compact ? 'fov-obj-compact' : 'fov-obj-full'} cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor={isOversized ? '#fb923c' : '#22d3ee'} stopOpacity="0.85" />
                        <stop offset="55%" stopColor={isOversized ? '#f97316' : '#818cf8'} stopOpacity="0.4" />
                        <stop offset="100%" stopColor={isOversized ? '#f97316' : '#6366f1'} stopOpacity="0.06" />
                    </radialGradient>
                </defs>

                {/* Background reticle */}
                <line x1={cx} y1={4} x2={cx} y2={viewH - 4} className="fov-reticle" />
                <line x1={4} y1={cy} x2={viewW - 4} y2={cy} className="fov-reticle" />

                {/* Object ellipse (drawn behind frame border so frame edges stay crisp) */}
                <ellipse
                    cx={cx}
                    cy={cy}
                    rx={rx}
                    ry={ry}
                    fill={`url(#${compact ? 'fov-obj-compact' : 'fov-obj-full'})`}
                    className={`fov-object ${isOversized ? 'oversized' : ''}`}
                />

                {/* Sensor frame */}
                <rect
                    x={cx - rectW / 2}
                    y={cy - rectH / 2}
                    width={rectW}
                    height={rectH}
                    rx={2}
                    className="fov-frame"
                />

                {/* Corner ticks */}
                <text x={cx} y={viewH - 2} textAnchor="middle" className="fov-caption">
                    {frameW.toFixed(0)}′ × {frameH.toFixed(0)}′
                </text>
            </svg>
        </div>
    );
}

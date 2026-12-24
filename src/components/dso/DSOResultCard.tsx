'use client';

import { MONTH_SHORT, getTypeEmoji, getTypeNamePL } from '@/lib/dsoDisplay';
import type { DSOSearchResult } from '@/types';

interface DSOResultCardProps {
    obj: DSOSearchResult;
    isExpanded: boolean;
    currentMonth: number;
    onToggle: (id: string) => void;
}

export default function DSOResultCard({ obj, isExpanded, currentMonth, onToggle }: DSOResultCardProps) {
    const vis = obj.visibility;

    return (
        <div
            role="button"
            tabIndex={0}
            aria-expanded={isExpanded}
            className={`dso-result-card ${isExpanded ? 'expanded' : ''}`}
            onClick={() => onToggle(obj.id)}
            onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onToggle(obj.id);
                }
            }}
        >
            <div className="dso-card-header">
                <div className="dso-card-title">
                    <div className="dso-card-name">
                        {getTypeEmoji(obj.typeId)} {obj.name}{' '}
                        <span style={{ fontSize: '0.85em', color: 'var(--text-muted)' }}>
                            ({vis.currentAltitude > 0 ? '+' : ''}{vis.currentAltitude}°)
                        </span>
                    </div>
                    <div className="dso-card-type">{getTypeNamePL(obj.type)}</div>
                </div>
                <div className="dso-card-badge">
                    <span className="dso-constellation-badge">{obj.constellation}</span>
                    <span className={`dso-visibility-indicator ${vis.neverRises ? 'never' : vis.isAboveHorizon ? 'visible' : 'below'}`}>
                        {vis.neverRises ? '❌ Niewidoczny' : vis.isAboveHorizon ? '🟢 Widoczny teraz' : '🌙 Pod horyzontem'}
                    </span>
                </div>
            </div>

            {obj.alternativeNames.length > 1 && (
                <div className="dso-alt-names">
                    {obj.alternativeNames.map(n => (
                        <span key={n} className="dso-alt-name">{n}</span>
                    ))}
                </div>
            )}

            {isExpanded && (
                <div className="dso-details">
                    <div className="dso-coords">
                        <div className="dso-coord">
                            <span className="dso-coord-label">RA:</span>
                            <span className="dso-coord-value">{obj.ra.string}</span>
                        </div>
                        <div className="dso-coord">
                            <span className="dso-coord-label">Dec:</span>
                            <span className="dso-coord-value">{obj.dec.string}</span>
                        </div>
                    </div>

                    <div className="dso-months-section">
                        <div className="dso-months-label">📅 Najlepsze miesiące do obserwacji</div>
                        <div className="dso-months-grid">
                            {MONTH_SHORT.map((m, i) => {
                                const month = i + 1;
                                const isBest = vis.bestMonths.includes(month);
                                const isCurrent = month === currentMonth;
                                return (
                                    <div key={m} className="dso-month-bar">
                                        <div
                                            className={`dso-month-fill ${isBest ? 'best' : 'ok'}`}
                                            style={{
                                                opacity: isCurrent ? 1 : undefined,
                                                border: isCurrent ? '1px solid rgba(255,255,255,0.3)' : undefined,
                                            }}
                                        />
                                        <span
                                            className="dso-month-name"
                                            style={{
                                                color: isCurrent ? 'var(--accent-purple)' : undefined,
                                                fontWeight: isCurrent ? 600 : undefined,
                                            }}
                                        >
                                            {m}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="dso-info-grid">
                        <div className="dso-info-item">
                            <div className="dso-info-label">Maks. wysokość</div>
                            <div className="dso-info-value">{vis.maxAltitude}°</div>
                        </div>
                        <div className="dso-info-item">
                            <div className="dso-info-label">Aktualna wysokość</div>
                            <div className="dso-info-value">{vis.currentAltitude}°</div>
                        </div>
                        <div className="dso-info-item">
                            <div className="dso-info-label">Sezon</div>
                            <div className="dso-info-value">{vis.bestSeason}</div>
                        </div>
                        <div className="dso-info-item">
                            <div className="dso-info-label">Cirkumpolarny</div>
                            <div className="dso-info-value">{vis.isCircumpolar ? 'Tak ✓' : 'Nie'}</div>
                        </div>
                    </div>

                    <div className="dso-recommendation">{vis.recommendation}</div>
                </div>
            )}

            <div className="dso-expand-icon">{isExpanded ? '▲' : '▼'}</div>
        </div>
    );
}

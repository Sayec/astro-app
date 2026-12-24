'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { GalleryItem } from '@/types';

interface GalleryLightboxProps {
    items: GalleryItem[];
    selectedIndex: number;
    canDelete: boolean;
    onSelectIndex: (index: number) => void;
    onClose: () => void;
    onDelete: (id: string) => void;
}

export default function GalleryLightbox({
    items,
    selectedIndex,
    canDelete,
    onSelectIndex,
    onClose,
    onDelete,
}: GalleryLightboxProps) {
    const [closing, setClosing] = useState(false);
    const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const selectedItem = selectedIndex >= 0 ? items[selectedIndex] : null;

    const closeLightbox = useCallback(() => {
        if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
        setClosing(true);
        closeTimerRef.current = setTimeout(() => {
            setClosing(false);
            closeTimerRef.current = null;
            onClose();
        }, 250);
    }, [onClose]);

    const goNext = useCallback(() => {
        if (selectedIndex < items.length - 1) onSelectIndex(selectedIndex + 1);
    }, [selectedIndex, items.length, onSelectIndex]);

    const goPrev = useCallback(() => {
        if (selectedIndex > 0) onSelectIndex(selectedIndex - 1);
    }, [selectedIndex, onSelectIndex]);

    useEffect(() => {
        return () => {
            if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
        };
    }, []);

    // Keyboard navigation and body scroll lock
    useEffect(() => {
        if (!selectedItem) return;

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        function handleKey(e: KeyboardEvent) {
            if (e.key === 'ArrowRight') goNext();
            else if (e.key === 'ArrowLeft') goPrev();
            else if (e.key === 'Escape') closeLightbox();
        }

        window.addEventListener('keydown', handleKey);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', handleKey);
        };
    }, [selectedItem, goNext, goPrev, closeLightbox]);

    if (!selectedItem) return null;

    return createPortal(
        <div className={`lightbox ${closing ? 'closing' : ''}`} onClick={closeLightbox}>
            <div className="lightbox-content" onClick={e => e.stopPropagation()}>
                <button type="button" className="lightbox-close" onClick={closeLightbox} aria-label="Zamknij">✕</button>

                <div className="lightbox-image-container">
                    {selectedIndex > 0 && (
                        <button
                            type="button"
                            className="lightbox-arrow lightbox-prev"
                            onClick={e => {
                                e.stopPropagation();
                                goPrev();
                            }}
                            aria-label="Poprzednie zdjęcie"
                        >
                            ‹
                        </button>
                    )}
                    <img src={selectedItem.imageUrl} alt={selectedItem.title} className="lightbox-image" />
                    {selectedIndex < items.length - 1 && (
                        <button
                            type="button"
                            className="lightbox-arrow lightbox-next"
                            onClick={e => {
                                e.stopPropagation();
                                goNext();
                            }}
                            aria-label="Następne zdjęcie"
                        >
                            ›
                        </button>
                    )}
                </div>

                <div className="lightbox-info">
                    <div className="lightbox-header">
                        <div>
                            <h3>{selectedItem.title}</h3>
                            <span className="lightbox-object">{selectedItem.object}</span>
                        </div>
                        <span className="lightbox-counter">{selectedIndex + 1} / {items.length}</span>
                    </div>

                    {selectedItem.tags && selectedItem.tags.length > 0 && (
                        <div className="lightbox-tags">
                            {selectedItem.tags.map(tag => (
                                <span key={tag} className="lightbox-tag">{tag}</span>
                            ))}
                        </div>
                    )}

                    {selectedItem.description && <p className="lightbox-desc">{selectedItem.description}</p>}

                    <div className="lightbox-meta-grid">
                        {selectedItem.date && (
                            <div className="meta-item">
                                <span className="meta-icon">📅</span>
                                <div>
                                    <span className="meta-label">Data</span>
                                    <span className="meta-value">{selectedItem.date}</span>
                                </div>
                            </div>
                        )}
                        {selectedItem.gear && (
                            <div className="meta-item">
                                <span className="meta-icon">🔭</span>
                                <div>
                                    <span className="meta-label">Sprzęt</span>
                                    <span className="meta-value">{selectedItem.gear}</span>
                                </div>
                            </div>
                        )}
                        {selectedItem.exposure && (
                            <div className="meta-item">
                                <span className="meta-icon">⏱️</span>
                                <div>
                                    <span className="meta-label">Ekspozycja</span>
                                    <span className="meta-value">{selectedItem.exposure}</span>
                                </div>
                            </div>
                        )}
                        {selectedItem.iso && (
                            <div className="meta-item">
                                <span className="meta-icon">📷</span>
                                <div>
                                    <span className="meta-label">ISO</span>
                                    <span className="meta-value">{selectedItem.iso}</span>
                                </div>
                            </div>
                        )}
                    </div>

                    {canDelete && (
                        <button type="button" className="delete-btn" onClick={() => onDelete(selectedItem.id)}>
                            🗑️ Usuń zdjęcie
                        </button>
                    )}
                </div>
            </div>
        </div>,
        document.body,
    );
}

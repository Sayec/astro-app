'use client';

import type { GalleryItem } from '@/types';

interface GalleryGridProps {
    items: GalleryItem[];
    activeFilter: string;
    onSelectItem: (index: number) => void;
}

export default function GalleryGrid({ items, activeFilter, onSelectItem }: GalleryGridProps) {
    if (items.length === 0) {
        return (
            <div className="no-photos">
                {activeFilter
                    ? `Brak zdjęć z tagiem "${activeFilter}"`
                    : 'Brak zdjęć w galerii. Dodaj swoje pierwsze astrofotografie! 🔭'}
            </div>
        );
    }

    return (
        <div className="gallery-grid">
            {items.map((item, i) => (
                <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    className="gallery-item"
                    onClick={() => onSelectItem(i)}
                    onKeyDown={e => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onSelectItem(i);
                        }
                    }}
                >
                    <img src={item.thumbnailUrl || item.imageUrl} alt={item.title} loading="lazy" />
                    <div className="gallery-item-overlay">
                        <span className="gallery-item-title">{item.title}</span>
                        <span className="gallery-item-object">{item.object}</span>
                    </div>
                </div>
            ))}
        </div>
    );
}

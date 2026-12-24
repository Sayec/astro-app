'use client';

import type { GalleryItem } from '@/types';

interface GalleryTagFilterProps {
    items: GalleryItem[];
    allTags: string[];
    activeFilter: string;
    onSelectFilter: (tag: string) => void;
}

export default function GalleryTagFilter({
    items,
    allTags,
    activeFilter,
    onSelectFilter,
}: GalleryTagFilterProps) {
    if (allTags.length === 0) return null;

    return (
        <div className="tag-filters">
            <button
                type="button"
                className={`tag-filter ${!activeFilter ? 'active' : ''}`}
                onClick={() => onSelectFilter('')}
            >
                Wszystkie ({items.length})
            </button>
            {allTags.map(tag => (
                <button
                    key={tag}
                    type="button"
                    className={`tag-filter ${activeFilter === tag ? 'active' : ''}`}
                    onClick={() => onSelectFilter(activeFilter === tag ? '' : tag)}
                >
                    {tag} ({items.filter(i => i.tags?.includes(tag)).length})
                </button>
            ))}
        </div>
    );
}

'use client';

import { useMemo, useState } from 'react';
import { fetchGallery, deletePhoto } from '@/api';
import { useApiData } from '@/hooks/useApiData';
import type { GalleryItem } from '@/types';
import GalleryUploadForm from '@/components/gallery/GalleryUploadForm';
import GalleryTagFilter from '@/components/gallery/GalleryTagFilter';
import GalleryGrid from '@/components/gallery/GalleryGrid';
import GalleryLightbox from '@/components/gallery/GalleryLightbox';
import './Gallery.css';

export default function Gallery() {
    const { data, loading, error, setData } = useApiData(
        signal => fetchGallery(signal),
        [],
    );

    const [selectedIndex, setSelectedIndex] = useState<number>(-1);
    const [activeFilter, setActiveFilter] = useState<string>('');
    const [showUpload, setShowUpload] = useState(false);
    const [adminKey, setAdminKey] = useState('');

    const items = useMemo(() => data ?? [], [data]);
    const allTags = useMemo(
        () => [...new Set(items.flatMap(item => item.tags || []))],
        [items],
    );
    const filteredItems = useMemo(
        () => (activeFilter ? items.filter(item => item.tags?.includes(activeFilter)) : items),
        [items, activeFilter],
    );

    function handleUploaded(newItem: GalleryItem) {
        setData(prev => [newItem, ...(prev ?? [])]);
        setShowUpload(false);
    }

    async function handleDelete(id: string) {
        if (!confirm('Czy na pewno chcesz usunąć to zdjęcie?')) return;
        try {
            await deletePhoto(id, adminKey);
            const nextItems = items.filter(item => item.id !== id);
            setData(nextItems);
            setSelectedIndex(-1);
            if (activeFilter && !nextItems.some(item => item.tags?.includes(activeFilter))) {
                setActiveFilter('');
            }
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'Nieznany błąd';
            alert(`Błąd usuwania: ${message}`);
        }
    }

    if (loading) return <div className="module-card loading">⏳ Ładowanie galerii...</div>;
    if (error) return <div className="module-card error">❌ {error}</div>;

    return (
        <div className="module-card gallery">
            <div className="module-header">
                <h2>📷 Moja Galeria Astrofotografii</h2>
                <button type="button" className="admin-toggle" onClick={() => setShowUpload(prev => !prev)}>
                    {showUpload ? '✕ Zamknij' : '+ Dodaj zdjęcie'}
                </button>
            </div>

            {showUpload && (
                <GalleryUploadForm
                    adminKey={adminKey}
                    onAdminKeyChange={setAdminKey}
                    onUploaded={handleUploaded}
                />
            )}

            <GalleryTagFilter
                items={items}
                allTags={allTags}
                activeFilter={activeFilter}
                onSelectFilter={tag => {
                    setActiveFilter(tag);
                    setSelectedIndex(-1);
                }}
            />

            <GalleryGrid
                items={filteredItems}
                activeFilter={activeFilter}
                onSelectItem={setSelectedIndex}
            />

            <GalleryLightbox
                items={filteredItems}
                selectedIndex={selectedIndex}
                canDelete={Boolean(adminKey)}
                onSelectIndex={setSelectedIndex}
                onClose={() => setSelectedIndex(-1)}
                onDelete={handleDelete}
            />
        </div>
    );
}

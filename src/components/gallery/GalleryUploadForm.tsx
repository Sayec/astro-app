'use client';

import { useState } from 'react';
import { getCloudinarySignature, saveGalleryItemAction } from '@/app/actions';
import type { GalleryItem } from '@/types';

const PRESET_TAGS = ['Mgławice', 'Galaktyki', 'Planety', 'Księżyc', 'Widefield', 'Gromady', 'Komety', 'Słońce'];
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // Cloudinary free tier: 10 MB

interface GalleryUploadFormProps {
    adminKey: string;
    onAdminKeyChange: (key: string) => void;
    onUploaded: (item: GalleryItem) => void;
}

export default function GalleryUploadForm({
    adminKey,
    onAdminKeyChange,
    onUploaded,
}: GalleryUploadFormProps) {
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState('');

    const [file, setFile] = useState<File | null>(null);
    const [title, setTitle] = useState('');
    const [object, setObject] = useState('');
    const [description, setDescription] = useState('');
    const [date, setDate] = useState('');
    const [gear, setGear] = useState('');
    const [exposure, setExposure] = useState('');
    const [iso, setIso] = useState('');
    const [selectedTags, setSelectedTags] = useState<string[]>([]);
    const [customTag, setCustomTag] = useState('');

    function toggleTag(tag: string) {
        setSelectedTags(prev =>
            prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
        );
    }

    function addCustomTag() {
        const tag = customTag.trim();
        if (tag && !selectedTags.includes(tag)) {
            setSelectedTags(prev => [...prev, tag]);
        }
        setCustomTag('');
    }

    function resetForm() {
        setFile(null);
        setTitle('');
        setObject('');
        setDescription('');
        setDate('');
        setGear('');
        setExposure('');
        setIso('');
        setSelectedTags([]);
        setCustomTag('');
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!file || !title || !object) return;

        if (file.size > MAX_FILE_SIZE_BYTES) {
            setUploadError('Plik jest zbyt duży. Maksymalny rozmiar to 10 MB.');
            return;
        }

        setUploading(true);
        setUploadError('');

        try {
            const { signature, timestamp, cloudName, apiKey, folder } = await getCloudinarySignature(adminKey);

            const uploadData = new FormData();
            uploadData.append('file', file);
            uploadData.append('api_key', apiKey);
            uploadData.append('timestamp', timestamp.toString());
            uploadData.append('signature', signature);
            uploadData.append('folder', folder);

            const cloudinaryRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
                method: 'POST',
                body: uploadData,
            });

            if (!cloudinaryRes.ok) {
                const errText = await cloudinaryRes.text();
                throw new Error(`Błąd wgrywania na Cloudinary: ${errText}`);
            }

            const cloudinaryResult = (await cloudinaryRes.json()) as {
                secure_url: string;
                public_id: string;
            };

            const newItem = await saveGalleryItemAction(
                {
                    id: cloudinaryResult.public_id,
                    title,
                    object,
                    description,
                    date: date || new Date().toISOString().split('T')[0],
                    imageUrl: cloudinaryResult.secure_url,
                    tags: selectedTags,
                    gear,
                    exposure,
                    iso,
                },
                adminKey,
            );

            resetForm();
            onUploaded(newItem);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'Nie udało się wysłać zdjęcia.';
            setUploadError(message);
        } finally {
            setUploading(false);
        }
    }

    const customSelectedTags = selectedTags.filter(t => !PRESET_TAGS.includes(t));

    return (
        <form className="upload-form" onSubmit={handleSubmit}>
            <div className="form-row">
                <label>Hasło admina</label>
                <input
                    type="password"
                    value={adminKey}
                    onChange={e => onAdminKeyChange(e.target.value)}
                    placeholder="Wpisz hasło..."
                    required
                />
            </div>
            <div className="form-row">
                <label>Zdjęcie *</label>
                <input
                    type="file"
                    accept="image/*"
                    onChange={e => setFile(e.target.files?.[0] || null)}
                    required
                />
            </div>
            <div className="form-row-double">
                <div className="form-row">
                    <label>Tytuł *</label>
                    <input value={title} onChange={e => setTitle(e.target.value)} placeholder="np. Mgławica Oriona" required />
                </div>
                <div className="form-row">
                    <label>Obiekt *</label>
                    <input value={object} onChange={e => setObject(e.target.value)} placeholder="np. M42" required />
                </div>
            </div>
            <div className="form-row">
                <label>Opis</label>
                <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Dodaj opis..." rows={2}></textarea>
            </div>

            <div className="form-row">
                <label>Tagi</label>
                <div className="tag-selector">
                    {PRESET_TAGS.map(tag => (
                        <button
                            key={tag}
                            type="button"
                            className={`tag-chip ${selectedTags.includes(tag) ? 'active' : ''}`}
                            onClick={() => toggleTag(tag)}
                        >
                            {tag}
                        </button>
                    ))}
                    <div className="custom-tag-input">
                        <input
                            value={customTag}
                            onChange={e => setCustomTag(e.target.value)}
                            placeholder="+ własny tag"
                            onKeyDown={e => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    addCustomTag();
                                }
                            }}
                        />
                    </div>
                </div>
                {customSelectedTags.length > 0 && (
                    <div className="custom-tags-row">
                        {customSelectedTags.map(tag => (
                            <button
                                key={tag}
                                type="button"
                                className="tag-chip active"
                                onClick={() => toggleTag(tag)}
                            >
                                {tag} ✕
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div className="form-row-double">
                <div className="form-row">
                    <label>Data zdjęcia</label>
                    <input type="date" value={date} onChange={e => setDate(e.target.value)} />
                </div>
                <div className="form-row">
                    <label>Sprzęt</label>
                    <input value={gear} onChange={e => setGear(e.target.value)} placeholder="np. Canon EOS 250D + Sky-Watcher 130P" />
                </div>
            </div>
            <div className="form-row-double">
                <div className="form-row">
                    <label>Ekspozycja</label>
                    <input value={exposure} onChange={e => setExposure(e.target.value)} placeholder="np. 120x30s" />
                </div>
                <div className="form-row">
                    <label>ISO</label>
                    <input value={iso} onChange={e => setIso(e.target.value)} placeholder="np. 1600" />
                </div>
            </div>

            {uploadError && <div className="upload-error">❌ {uploadError}</div>}
            <button type="submit" className="upload-btn" disabled={uploading}>
                {uploading ? '⏳ Wysyłanie...' : '🚀 Wyślij zdjęcie'}
            </button>
        </form>
    );
}

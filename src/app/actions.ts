'use server';

import { v2 as cloudinary } from 'cloudinary';
import { assertAdminKey } from '@/lib/auth';
import { buildThumbnailUrl, ensureCloudinaryConfigured, isTrustedCloudinaryUrl } from '@/lib/cloudinary';
import { saveGalleryItem } from '@/lib/gallery';
import type { GalleryItem } from '@/types';

const CLOUDINARY_FOLDER = 'astro-view';
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface NewGalleryItemInput {
    id: string;
    title: string;
    object: string;
    description?: string;
    date?: string;
    imageUrl: string;
    tags?: string[];
    gear?: string;
    exposure?: string;
    iso?: string;
}

export async function getCloudinarySignature(adminKey: string) {
    assertAdminKey(adminKey);

    const { cloudName, apiKey, apiSecret } = ensureCloudinaryConfigured();
    const timestamp = Math.round(Date.now() / 1000);
    const params = {
        timestamp,
        folder: CLOUDINARY_FOLDER,
    };

    const signature = cloudinary.utils.api_sign_request(params, apiSecret);

    return {
        signature,
        timestamp,
        cloudName,
        apiKey,
        folder: CLOUDINARY_FOLDER,
    };
}

export async function saveGalleryItemAction(input: NewGalleryItemInput, adminKey: string): Promise<GalleryItem> {
    assertAdminKey(adminKey);

    const { cloudName } = ensureCloudinaryConfigured();

    const id = input.id.trim();
    const title = input.title.trim();
    const object = input.object.trim();

    if (!id || !id.startsWith(`${CLOUDINARY_FOLDER}/`) || id.includes('..')) {
        throw new Error('Nieprawidłowy identyfikator zdjęcia.');
    }
    if (!title || !object) {
        throw new Error('Tytuł i obiekt są wymagane.');
    }
    if (!isTrustedCloudinaryUrl(input.imageUrl, cloudName)) {
        throw new Error('Nieprawidłowy adres URL zdjęcia.');
    }

    const rawDate = input.date?.trim() || '';
    const date = DATE_RE.test(rawDate) ? rawDate : new Date().toISOString().split('T')[0];

    const tags = Array.isArray(input.tags)
        ? [...new Set(input.tags.map(t => t.trim()).filter(Boolean))].slice(0, 12)
        : [];

    const item: GalleryItem = {
        id,
        title: title.slice(0, 120),
        object: object.slice(0, 120),
        description: (input.description || '').trim().slice(0, 2000),
        date,
        imageUrl: input.imageUrl,
        thumbnailUrl: buildThumbnailUrl(id),
        tags,
        gear: (input.gear || '').trim().slice(0, 200),
        exposure: (input.exposure || '').trim().slice(0, 100),
        iso: (input.iso || '').trim().slice(0, 50),
        createdAt: new Date().toISOString(),
    };

    await saveGalleryItem(item);
    return item;
}

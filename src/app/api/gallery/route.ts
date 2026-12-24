import { NextResponse } from 'next/server';
import { getAllGalleryItems } from '@/lib/gallery';
import type { GalleryItem } from '@/types';

export async function GET() {
    try {
        const items = await getAllGalleryItems();
        return NextResponse.json<GalleryItem[]>(items);
    } catch (error) {
        console.error('[Gallery GET] Error:', error);
        return NextResponse.json({ error: 'Failed to fetch gallery' }, { status: 500 });
    }
}

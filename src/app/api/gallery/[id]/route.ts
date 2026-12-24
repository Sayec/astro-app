import { NextRequest, NextResponse } from 'next/server';
import { isValidAdminKey } from '@/lib/auth';
import { deleteImage } from '@/lib/cloudinary';
import { deleteGalleryItem } from '@/lib/gallery';

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const adminKey = request.headers.get('x-admin-key');
    if (!isValidAdminKey(adminKey)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const { id } = await params;
        const publicId = decodeURIComponent(id).trim();
        if (!publicId || publicId.includes('..')) {
            return NextResponse.json({ error: 'Invalid photo ID' }, { status: 400 });
        }

        await Promise.all([
            deleteImage(publicId),
            deleteGalleryItem(publicId),
        ]);

        return NextResponse.json({ success: true, id: publicId });
    } catch (error) {
        console.error('[Gallery DELETE] Error:', error);
        return NextResponse.json({ error: 'Failed to delete photo' }, { status: 500 });
    }
}

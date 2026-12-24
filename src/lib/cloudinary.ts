import { v2 as cloudinary } from 'cloudinary';

export function ensureCloudinaryConfigured(): { cloudName: string; apiKey: string; apiSecret: string } {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
        throw new Error('Brak konfiguracji Cloudinary na serwerze.');
    }

    cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
    });

    return { cloudName, apiKey, apiSecret };
}

export function buildThumbnailUrl(publicId: string): string {
    ensureCloudinaryConfigured();
    return cloudinary.url(publicId, {
        secure: true,
        width: 400,
        height: 300,
        crop: 'fill',
        quality: 'auto',
        fetch_format: 'auto',
    });
}

export function isTrustedCloudinaryUrl(url: string, cloudName: string): boolean {
    try {
        const parsed = new URL(url);
        return (
            parsed.protocol === 'https:' &&
            parsed.hostname === 'res.cloudinary.com' &&
            parsed.pathname.startsWith(`/${cloudName}/`)
        );
    } catch {
        return false;
    }
}

export async function deleteImage(publicId: string): Promise<void> {
    ensureCloudinaryConfigured();
    await cloudinary.uploader.destroy(publicId);
}

import { timingSafeEqual } from 'crypto';

/**
 * Constant-time comparison against process.env.ADMIN_KEY.
 * Returns false if ADMIN_KEY is not configured or input does not match.
 */
export function isValidAdminKey(adminKey: string | null | undefined): boolean {
    const expected = process.env.ADMIN_KEY;
    if (!expected || !adminKey) return false;

    const a = Buffer.from(adminKey, 'utf8');
    const b = Buffer.from(expected, 'utf8');

    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
}

export function assertAdminKey(adminKey: string | null | undefined): void {
    if (!isValidAdminKey(adminKey)) {
        throw new Error('Nieautoryzowany dostęp (błędne hasło admina)');
    }
}

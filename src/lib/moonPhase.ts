import { Body, Illumination, MoonPhase, SearchMoonPhase } from 'astronomy-engine';
import type { MoonPhaseData } from '@/types';

const LUNAR_CYCLE_DAYS = 29.53058770576;
const MS_PER_DAY = 86_400_000;

function formatDatePl(d: Date): string {
    return d.toLocaleDateString('pl-PL', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
}

function getPhaseNameAndEmoji(phaseDeg: number): { phase: string; emoji: string } {
    const ratio = ((phaseDeg % 360) + 360) % 360 / 360;

    if (ratio < 0.0339 || ratio >= 0.9661) return { phase: 'Nów', emoji: '🌑' };
    if (ratio < 0.2161) return { phase: 'Przybywający sierp', emoji: '🌒' };
    if (ratio < 0.2839) return { phase: 'Pierwsza kwadra', emoji: '🌓' };
    if (ratio < 0.4661) return { phase: 'Przybywający garb', emoji: '🌔' };
    if (ratio < 0.5339) return { phase: 'Pełnia', emoji: '🌕' };
    if (ratio < 0.7161) return { phase: 'Ubywający garb', emoji: '🌖' };
    if (ratio < 0.7839) return { phase: 'Ostatnia kwadra', emoji: '🌗' };
    return { phase: 'Ubywający sierp', emoji: '🌘' };
}

/**
 * Calculate accurate moon phase data using astronomy-engine ephemerides.
 */
export function getMoonPhase(date: Date = new Date()): MoonPhaseData {
    const phaseDeg = MoonPhase(date); // 0=New, 90=First Quarter, 180=Full, 270=Last Quarter
    const illumInfo = Illumination(Body.Moon, date);
    const illumination = Math.round(illumInfo.phase_fraction * 100);
    const ageDays = Math.round(((phaseDeg / 360) * LUNAR_CYCLE_DAYS) * 10) / 10;

    const { phase, emoji } = getPhaseNameAndEmoji(phaseDeg);

    const nextFullTime = SearchMoonPhase(180, date, 35);
    const nextNewTime = SearchMoonPhase(0, date, 35);

    const nextFullDate = nextFullTime?.date ?? new Date(date.getTime() + 14 * MS_PER_DAY);
    const nextNewDate = nextNewTime?.date ?? new Date(date.getTime() + 29 * MS_PER_DAY);

    const daysToFullMoon = Math.max(0, Math.round((nextFullDate.getTime() - date.getTime()) / MS_PER_DAY));
    const daysToNewMoon = Math.max(0, Math.round((nextNewDate.getTime() - date.getTime()) / MS_PER_DAY));

    return {
        phase,
        illumination,
        ageDays,
        emoji,
        nextFullMoon: formatDatePl(nextFullDate),
        nextNewMoon: formatDatePl(nextNewDate),
        daysToFullMoon,
        daysToNewMoon,
    };
}

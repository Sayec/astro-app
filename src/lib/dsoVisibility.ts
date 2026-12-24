import { Horizon, Observer } from 'astronomy-engine';

/**
 * DSO Visibility Calculator
 * Computes object visibility using astronomy-engine for topocentric altitude
 * (with atmospheric refraction) and standard seasonal best-month estimation.
 */

export interface VisibilityData {
    /** Maximum altitude the object can reach (degrees) */
    maxAltitude: number;
    /** Whether the object is circumpolar (always above horizon) */
    isCircumpolar: boolean;
    /** Whether the object never rises at this latitude */
    neverRises: boolean;
    /** Best months for observation (1-12) */
    bestMonths: number[];
    /** Current altitude (degrees, can be negative) */
    currentAltitude: number;
    /** Whether the object is currently above the horizon */
    isAboveHorizon: boolean;
    /** Best observation season name */
    bestSeason: string;
    /** Observation recommendation */
    recommendation: string;
}

const MONTH_NAMES_PL = [
    'Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec',
    'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień',
];

function getBestMonths(raHours: number): number[] {
    const sunOppositeRA = (raHours + 12) % 24;
    const peakMonthFloat = sunOppositeRA / 2 + 3;
    const peakMonth = ((peakMonthFloat - 1) % 12) + 1;
    const peak = Math.round(peakMonth);
    const peakNorm = peak > 12 ? peak - 12 : (peak < 1 ? peak + 12 : peak);

    const months: number[] = [];
    for (let offset = -2; offset <= 2; offset++) {
        let m = peakNorm + offset;
        if (m < 1) m += 12;
        if (m > 12) m -= 12;
        months.push(m);
    }

    return months;
}

function getSeasonName(months: number[]): string {
    const centerMonth = months[Math.floor(months.length / 2)];
    if (centerMonth >= 3 && centerMonth <= 5) return 'Wiosna';
    if (centerMonth >= 6 && centerMonth <= 8) return 'Lato';
    if (centerMonth >= 9 && centerMonth <= 11) return 'Jesień';
    return 'Zima';
}

function getMonthLabel(months: number[]): string {
    return months.map(m => MONTH_NAMES_PL[m - 1]).join(', ');
}

export function calculateVisibility(
    raHours: number,
    decDeg: number,
    latDeg: number,
    lonDeg: number,
    now: Date = new Date(),
): VisibilityData {
    const maxAltitude = 90 - Math.abs(latDeg - decDeg);

    const isCircumpolar = latDeg >= 0
        ? decDeg > (90 - latDeg)
        : decDeg < -(90 + latDeg);

    const neverRises = latDeg >= 0
        ? decDeg < -(90 - latDeg)
        : decDeg > (90 + latDeg);

    const bestMonths = getBestMonths(raHours);

    const observer = new Observer(latDeg, lonDeg, 0);
    const hor = Horizon(now, observer, raHours, decDeg, 'normal');
    const currentAltitude = Math.round(hor.altitude * 10) / 10;
    const isAboveHorizon = currentAltitude > 0;

    const bestSeason = getSeasonName(bestMonths);

    const currentMonth = now.getMonth() + 1;
    const isInBestPeriod = bestMonths.includes(currentMonth);
    let recommendation: string;

    if (neverRises) {
        recommendation = '❌ Ten obiekt nigdy nie wschodzi na tej szerokości geograficznej.';
    } else if (maxAltitude < 15) {
        recommendation = '⚠️ Obiekt nisko nad horyzontem – trudne warunki obserwacyjne.';
    } else if (isInBestPeriod && isAboveHorizon) {
        recommendation = '🟢 Doskonały czas na obserwację! Obiekt jest teraz widoczny.';
    } else if (isInBestPeriod) {
        recommendation = '🟡 Dobry okres, ale obiekt jest teraz pod horyzontem. Spróbuj w nocy.';
    } else {
        recommendation = `🔵 Najlepszy okres obserwacji: ${getMonthLabel(bestMonths)} (${bestSeason}).`;
    }

    return {
        maxAltitude: Math.round(maxAltitude * 10) / 10,
        isCircumpolar,
        neverRises,
        bestMonths,
        currentAltitude,
        isAboveHorizon,
        bestSeason,
        recommendation,
    };
}

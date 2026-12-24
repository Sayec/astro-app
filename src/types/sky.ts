export interface MoonPhaseData {
    phase: string;
    illumination: number;    // 0-100%
    ageDays: number;         // days into lunar cycle
    emoji: string;
    nextFullMoon: string;
    nextNewMoon: string;
    daysToFullMoon: number;
    daysToNewMoon: number;
}

export interface SkyData {
    moon: MoonPhaseData;
    sunrise: string;
    sunset: string;
    dayLengthHours: number;
    darkHoursStart: string;       // Astronomical dusk (-18°), or nautical (-12°) fallback
    darkHoursEnd: string;         // Astronomical dawn (-18°), or nautical (-12°) fallback
    astronomicalNight: boolean;   // false during summer white nights (Sun never drops below -18°)
    moonrise: string | null;
    moonset: string | null;
    darkHoursStartISO: string | null;
    darkHoursEndISO: string | null;
    sunsetISO: string | null;
    sunriseISO: string | null;
    timezone: string;
}

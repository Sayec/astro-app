import type { AstroWeatherPoint } from '@/types';

export const CLOUD_LABELS = ['0%', '0-6%', '6-19%', '19-31%', '31-44%', '44-56%', '56-69%', '69-81%', '81-94%', '94-100%'];
export const SEEING_LABELS = ['', '<0.5"', '0.5-0.75"', '0.75-1"', '1-1.25"', '1.25-1.5"', '1.5-2"', '2-2.5"', '>2.5"'];
export const TRANSPARENCY_LABELS = ['', 'Doskonała', 'Ponadprzeciętna', 'Średnia', 'Poniżej średniej', 'Słaba', 'Bardzo słaba', 'Bardzo zła', 'N/A'];

const DAY_NAMES = ['Niedziela', 'Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota'];
const THREE_HOURS_MS = 3 * 3600 * 1000;

export function getQualityClass(value: number): 'excellent' | 'good' | 'average' | 'poor' {
    if (value <= 2) return 'excellent';
    if (value <= 4) return 'good';
    if (value <= 6) return 'average';
    return 'poor';
}

export function getCloudIcon(cloudcover: number): string {
    if (cloudcover <= 2) return '☀️';
    if (cloudcover <= 5) return '⛅';
    return '☁️';
}

/** Parse 7Timer init string (e.g. "2024030418") as a UTC Date. */
export function parseInitDate(initStr: string): Date {
    const initYear = Number.parseInt(initStr.slice(0, 4), 10);
    const initMonth = Number.parseInt(initStr.slice(4, 6), 10) - 1;
    const initDay = Number.parseInt(initStr.slice(6, 8), 10);
    const initHour = Number.parseInt(initStr.slice(8, 10), 10);
    return new Date(Date.UTC(initYear, initMonth, initDay, initHour));
}

function avgValid(values: number[]): number {
    const valid = values.filter(v => v > -999);
    if (valid.length === 0) return 0;
    return Math.round(valid.reduce((sum, v) => sum + v, 0) / valid.length);
}

export interface DayGroup {
    date: Date;
    label: string;
    points: AstroWeatherPoint[];
    avgCloud: number;
    avgSeeing: number;
    avgTransparency: number;
    minTemp: number;
    maxTemp: number;
    incomplete: boolean;
}

export function groupWeatherByDay(points: AstroWeatherPoint[], initStr: string): DayGroup[] {
    const initDate = parseInitDate(initStr);
    const now = Date.now();
    const dayMap = new Map<string, { date: Date; points: AstroWeatherPoint[] }>();

    for (const point of points) {
        const pointDate = new Date(initDate.getTime() + point.timepoint * 3600 * 1000);

        // Ignoruj punkty, których 3-godzinne okno już całkowicie minęło
        if (pointDate.getTime() + THREE_HOURS_MS <= now) continue;

        const dayKey = `${pointDate.getFullYear()}-${pointDate.getMonth()}-${pointDate.getDate()}`;
        if (!dayMap.has(dayKey)) {
            dayMap.set(dayKey, {
                date: new Date(pointDate.getFullYear(), pointDate.getMonth(), pointDate.getDate()),
                points: [],
            });
        }
        dayMap.get(dayKey)!.points.push(point);
    }

    const groups: DayGroup[] = [];
    for (const { date, points: pts } of dayMap.values()) {
        const dayName = DAY_NAMES[date.getDay()];
        const dd = String(date.getDate()).padStart(2, '0');
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        const hasInvalid = pts.some(
            p => p.temp2m <= -999 || p.cloudcover <= -999 || p.seeing <= -999 || p.transparency <= -999
        );
        const validTemps = pts.map(p => p.temp2m).filter(t => t > -999);

        groups.push({
            date,
            label: `${dayName} ${dd}.${mm}`,
            points: pts,
            avgCloud: avgValid(pts.map(p => p.cloudcover)),
            avgSeeing: avgValid(pts.map(p => p.seeing)),
            avgTransparency: avgValid(pts.map(p => p.transparency)),
            minTemp: validTemps.length ? Math.min(...validTemps) : 0,
            maxTemp: validTemps.length ? Math.max(...validTemps) : 0,
            incomplete: hasInvalid,
        });
    }

    return groups;
}

export function getHourLabel(timepoint: number, initStr: string): string {
    const initDate = parseInitDate(initStr);
    const pointDate = new Date(initDate.getTime() + timepoint * 3600 * 1000);
    return `${String(pointDate.getHours()).padStart(2, '0')}:00`;
}

export interface RigConfig {
    name: string;
    focalLengthMm: number;
    apertureMm: number;
    sensorWidthMm: number;
    sensorHeightMm: number;
    pixelSizeUm: number;
}

/** Domyślny zestaw z sekcji Sprzęt: Sky-Watcher BKP 150/750 + ZWO ASI 533 MC Pro */
export const DEFAULT_RIG: RigConfig = {
    name: 'BKP 150/750 + ASI 533 MC Pro',
    focalLengthMm: 750,
    apertureMm: 150,
    sensorWidthMm: 11.31,
    sensorHeightMm: 11.31,
    pixelSizeUm: 3.76,
};

export interface FovMetrics {
    widthArcmin: number;
    heightArcmin: number;
    pixelScaleArcsec: number;
    focalRatio: number;
}

export type FitLevel = 'ideal' | 'small' | 'tiny' | 'tight' | 'mosaic';

export interface ObjectFitResult {
    fov: FovMetrics;
    widthFillPct: number;
    heightFillPct: number;
    maxFillPct: number;
    level: FitLevel;
    label: string;
    shortLabel: string;
    summary: string;
}

const RAD_TO_ARCMIN = (180 / Math.PI) * 60;

export function calculateFov(rig: RigConfig): FovMetrics {
    const fl = Math.max(1, rig.focalLengthMm);
    const widthArcmin = 2 * Math.atan(rig.sensorWidthMm / (2 * fl)) * RAD_TO_ARCMIN;
    const heightArcmin = 2 * Math.atan(rig.sensorHeightMm / (2 * fl)) * RAD_TO_ARCMIN;
    const pixelScaleArcsec = (rig.pixelSizeUm / fl) * 206.265;
    const focalRatio = rig.apertureMm > 0 ? fl / rig.apertureMm : 0;

    return {
        widthArcmin: Math.round(widthArcmin * 10) / 10,
        heightArcmin: Math.round(heightArcmin * 10) / 10,
        pixelScaleArcsec: Math.round(pixelScaleArcsec * 100) / 100,
        focalRatio: Math.round(focalRatio * 10) / 10,
    };
}

export function evaluateObjectFit(
    sizeArcmin: [number, number],
    rig: RigConfig = DEFAULT_RIG,
): ObjectFitResult {
    const fov = calculateFov(rig);
    const major = Math.max(0.1, sizeArcmin[0]);
    const minor = Math.max(0.1, sizeArcmin[1]);

    // Compare best orientation against frame diagonal/axes
    const frameMax = Math.max(fov.widthArcmin, fov.heightArcmin);
    const frameMin = Math.min(fov.widthArcmin, fov.heightArcmin);
    const widthFillPct = Math.round((major / frameMax) * 100);
    const heightFillPct = Math.round((minor / frameMin) * 100);
    const maxFillPct = Math.max(widthFillPct, heightFillPct);

    let level: FitLevel;
    let label: string;
    let shortLabel: string;
    let summary: string;

    if (maxFillPct > 100) {
        level = 'mosaic';
        label = 'Za duży na 1 kadr';
        shortLabel = 'Mozaika';
        summary = 'Obiekt wychodzi poza kadr — wejdzie fragment (rdzeń) albo przyda się mozaika / krótsza ogniskowa.';
    } else if (maxFillPct > 75) {
        level = 'tight';
        label = 'Ciasny kadr';
        shortLabel = 'Ciasno';
        summary = 'Obiekt zmieści się na styk — uważaj na precyzyjne kadrowanie i margines pod dithering.';
    } else if (maxFillPct >= 20) {
        level = 'ideal';
        label = 'Idealny kadr';
        shortLabel = 'Idealnie';
        summary = 'Świetne proporcje względem matrycy — obiekt wyraźnie wypełnia kadr z ładnym marginesem nieba.';
    } else if (maxFillPct >= 8) {
        level = 'small';
        label = 'Mały, ale OK';
        shortLabel = 'OK (mały)';
        summary = 'Dobrze się złapie, ale zajmie niewielką część kadru — warto zebrać więcej materiału pod lekki crop.';
    } else {
        level = 'tiny';
        label = 'Bardzo mały';
        shortLabel = 'Malutki';
        summary = 'Przy tej ogniskowej obiekt będzie bardzo drobny — lepszy efekt da dłuższa ogniskowa.';
    }

    return { fov, widthFillPct, heightFillPct, maxFillPct, level, label, shortLabel, summary };
}

export function getMoonTip(objectType: string, moonIllumination: number): string | null {
    if (objectType === 'Mgławica' && moonIllumination >= 55) {
        return 'Jasny Księżyc — przy mgławicy emisyjnej bardzo pomoże filtr dual-band / narrowband.';
    }
    if (objectType === 'Galaktyka' && moonIllumination >= 65) {
        return 'Jasny Księżyc obniży kontrast galaktyki — najlepiej polować w okolicach nowiu.';
    }
    return null;
}

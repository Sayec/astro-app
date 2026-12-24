export interface DSOCatalogItem {
    id: string;
    name: string;
    type: string;
    emoji: string;
    ra: number;
    dec: number;
    /** Approximate angular size [major, minor] in arcminutes. */
    sizeArcmin: [number, number];
}

export const DSO_CATALOG: DSOCatalogItem[] = [
    { id: 'M42',     name: 'Wielka Mgławica w Orionie',         type: 'Mgławica',  emoji: '🌌', ra: 5.588,  dec: -5.39,  sizeArcmin: [85, 60] },
    { id: 'M31',     name: 'Galaktyka Andromedy',               type: 'Galaktyka', emoji: '🌀', ra: 0.712,  dec: 41.27,  sizeArcmin: [178, 63] },
    { id: 'M45',     name: 'Plejady',                           type: 'Gromada',   emoji: '✨', ra: 3.787,  dec: 24.12,  sizeArcmin: [110, 110] },
    { id: 'M81',     name: 'Galaktyka Bodego',                  type: 'Galaktyka', emoji: '🌀', ra: 9.926,  dec: 69.07,  sizeArcmin: [27, 14] },
    { id: 'M82',     name: 'Galaktyka Cygaro',                  type: 'Galaktyka', emoji: '🌀', ra: 9.926,  dec: 69.68,  sizeArcmin: [11, 4] },
    { id: 'M13',     name: 'Gromada Herkulesa',                 type: 'Gromada',   emoji: '✨', ra: 16.695, dec: 36.46,  sizeArcmin: [20, 20] },
    { id: 'M57',     name: 'Mgławica Pierścień',                type: 'Mgławica',  emoji: '🌌', ra: 18.893, dec: 33.03,  sizeArcmin: [1.5, 1] },
    { id: 'M27',     name: 'Mgławica Hantel',                   type: 'Mgławica',  emoji: '🌌', ra: 19.993, dec: 22.72,  sizeArcmin: [8, 5.6] },
    { id: 'M1',      name: 'Mgławica Krab',                     type: 'Mgławica',  emoji: '🌌', ra: 5.575,  dec: 22.01,  sizeArcmin: [6, 4] },
    { id: 'M51',     name: 'Galaktyka Wir',                     type: 'Galaktyka', emoji: '🌀', ra: 13.498, dec: 47.20,  sizeArcmin: [11, 7] },
    { id: 'NGC7000', name: 'Mgławica Ameryka Pn.',              type: 'Mgławica',  emoji: '🌌', ra: 20.988, dec: 44.33,  sizeArcmin: [120, 100] },
    { id: 'M33',     name: 'Galaktyka Trójkąta',                type: 'Galaktyka', emoji: '🌀', ra: 1.564,  dec: 30.66,  sizeArcmin: [71, 42] },
    { id: 'M101',    name: 'Galaktyka Wiatraczek',              type: 'Galaktyka', emoji: '🌀', ra: 14.053, dec: 54.35,  sizeArcmin: [29, 27] },
    { id: 'M104',    name: 'Galaktyka Sombrero',                type: 'Galaktyka', emoji: '🌀', ra: 12.666, dec: -11.62, sizeArcmin: [8.7, 3.5] },
    { id: 'M16',     name: 'Mgławica Orzeł',                    type: 'Mgławica',  emoji: '🌌', ra: 18.314, dec: -13.79, sizeArcmin: [35, 28] },
    { id: 'M8',      name: 'Mgławica Laguna',                   type: 'Mgławica',  emoji: '🌌', ra: 18.063, dec: -24.38, sizeArcmin: [90, 40] },
    { id: 'M20',     name: 'Mgławica Trójlistna',               type: 'Mgławica',  emoji: '🌌', ra: 18.043, dec: -23.03, sizeArcmin: [28, 28] },
    { id: 'M97',     name: 'Mgławica Sowa',                     type: 'Mgławica',  emoji: '🌌', ra: 11.248, dec: 55.02,  sizeArcmin: [3.4, 3.3] },
    { id: 'M64',     name: 'Galaktyka Czarne Oko',              type: 'Galaktyka', emoji: '🌀', ra: 12.944, dec: 21.68,  sizeArcmin: [10, 5.4] },
    { id: 'NGC2244', name: 'Mgławica Rozeta',                   type: 'Mgławica',  emoji: '🌌', ra: 6.532,  dec: 4.95,   sizeArcmin: [80, 80] },
    { id: 'M35',     name: 'Gromada otwarta w Bliźniętach',     type: 'Gromada',   emoji: '✨', ra: 6.148,  dec: 24.33,  sizeArcmin: [28, 28] },
    { id: 'NGC869',  name: 'Podwójna Gromada Perseusza',        type: 'Gromada',   emoji: '✨', ra: 2.332,  dec: 57.13,  sizeArcmin: [60, 30] },
    { id: 'M44',     name: 'Żłóbek (Praesepe)',                 type: 'Gromada',   emoji: '✨', ra: 8.669,  dec: 19.67,  sizeArcmin: [95, 95] },
    { id: 'IC1396',  name: 'Mgławica Trąba Słonia',             type: 'Mgławica',  emoji: '🌌', ra: 21.616, dec: 57.50,  sizeArcmin: [170, 140] },
    { id: 'M78',     name: 'Mgławica refleksyjna',              type: 'Mgławica',  emoji: '🌌', ra: 5.779,  dec: 0.08,   sizeArcmin: [8, 6] },
    { id: 'NGC6992', name: 'Mgławica Welon (wsch.)',            type: 'Mgławica',  emoji: '🌌', ra: 20.823, dec: 31.72,  sizeArcmin: [60, 8] },
    { id: 'M3',      name: 'Gromada kulista w Psach Gończych',  type: 'Gromada',   emoji: '✨', ra: 13.703, dec: 28.38,  sizeArcmin: [18, 18] },
    { id: 'M5',      name: 'Gromada kulista w Wężu',            type: 'Gromada',   emoji: '✨', ra: 15.309, dec: 2.08,   sizeArcmin: [23, 23] },
    { id: 'NGC6960', name: 'Mgławica Welon (zach.)',            type: 'Mgławica',  emoji: '🌌', ra: 20.757, dec: 30.72,  sizeArcmin: [70, 6] },
];

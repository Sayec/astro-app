/**
 * Stick-figure line segments for major constellations visible from the Northern Hemisphere.
 * Each line is [[ra1Hours, dec1Deg], [ra2Hours, dec2Deg]] in J2000 coordinates.
 */

export type ConstellationSegment = [[number, number], [number, number]];

export interface ConstellationDef {
    name: string;
    labelPos: [number, number];
    segments: ConstellationSegment[];
}

export const CONSTELLATIONS: ConstellationDef[] = [
    {
        name: 'UMa',
        labelPos: [11.9, 55.5],
        segments: [
            [[11.06, 61.75], [11.03, 56.38]], // Dubhe - Merak
            [[11.03, 56.38], [11.90, 53.69]], // Merak - Phecda
            [[11.90, 53.69], [12.26, 57.03]], // Phecda - Megrez
            [[12.26, 57.03], [11.06, 61.75]], // Megrez - Dubhe
            [[12.26, 57.03], [12.90, 55.96]], // Megrez - Alioth
            [[12.90, 55.96], [13.40, 54.93]], // Alioth - Mizar
            [[13.40, 54.93], [13.79, 49.31]], // Mizar - Alkaid
        ],
    },
    {
        name: 'UMi',
        labelPos: [15.5, 77.0],
        segments: [
            [[2.53, 89.26], [17.54, 86.59]], // Polaris - Yildun
            [[17.54, 86.59], [16.77, 82.04]],
            [[16.77, 82.04], [15.73, 77.79]],
            [[15.73, 77.79], [14.85, 74.16]], // Kochab
            [[14.85, 74.16], [15.35, 71.83]], // Pherkad
            [[15.35, 71.83], [16.29, 75.76]],
            [[16.29, 75.76], [15.73, 77.79]],
        ],
    },
    {
        name: 'Cas',
        labelPos: [1.0, 61.5],
        segments: [
            [[0.15, 59.15], [0.68, 56.54]], // Caph - Schedar
            [[0.68, 56.54], [0.95, 60.72]], // Schedar - Gamma Cas
            [[0.95, 60.72], [1.43, 60.24]], // Gamma Cas - Ruchbah
            [[1.43, 60.24], [1.91, 63.67]], // Ruchbah - Segin
        ],
    },
    {
        name: 'Ori',
        labelPos: [5.55, 2.0],
        segments: [
            [[5.92, 7.41], [5.42, 6.35]],   // Betelgeuse - Bellatrix
            [[5.92, 7.41], [5.68, -1.94]],  // Betelgeuse - Alnitak
            [[5.42, 6.35], [5.53, -0.30]],  // Bellatrix - Mintaka
            [[5.53, -0.30], [5.60, -1.20]], // Mintaka - Alnilam
            [[5.60, -1.20], [5.68, -1.94]], // Alnilam - Alnitak
            [[5.68, -1.94], [5.80, -9.67]], // Alnitak - Saiph
            [[5.53, -0.30], [5.24, -8.20]], // Mintaka - Rigel
            [[5.24, -8.20], [5.80, -9.67]], // Rigel - Saiph
        ],
    },
    {
        name: 'Cyg',
        labelPos: [20.3, 41.5],
        segments: [
            [[20.69, 45.28], [20.37, 40.26]], // Deneb - Sadr
            [[20.37, 40.26], [19.51, 27.96]], // Sadr - Albireo
            [[19.75, 45.13], [20.37, 40.26]], // Delta Cyg - Sadr
            [[20.37, 40.26], [20.77, 33.97]], // Sadr - Gienah
        ],
    },
    {
        name: 'Lyr',
        labelPos: [18.8, 36.0],
        segments: [
            [[18.62, 38.78], [18.75, 37.60]], // Vega - Eps
            [[18.62, 38.78], [18.74, 39.67]], // Vega - Zeta
            [[18.75, 37.60], [18.83, 33.36]], // -> Beta
            [[18.83, 33.36], [18.98, 32.69]], // Beta - Gamma
            [[18.98, 32.69], [18.91, 36.90]], // Gamma - Delta
            [[18.91, 36.90], [18.75, 37.60]],
        ],
    },
    {
        name: 'Aql',
        labelPos: [19.8, 6.0],
        segments: [
            [[19.77, 10.61], [19.85, 8.87]],  // Tarazed - Altair
            [[19.85, 8.87], [19.92, 6.41]],   // Altair - Alshain
            [[19.85, 8.87], [19.09, 13.86]],
            [[19.85, 8.87], [19.42, 3.11]],
            [[19.42, 3.11], [19.04, -4.88]],
        ],
    },
    {
        name: 'Peg',
        labelPos: [23.3, 21.5],
        segments: [
            [[23.08, 28.08], [23.06, 15.21]], // Scheat - Markab
            [[23.06, 15.21], [0.22, 15.18]],  // Markab - Algenib
            [[0.22, 15.18], [0.14, 29.09]],   // Algenib - Alpheratz
            [[0.14, 29.09], [23.08, 28.08]],  // Alpheratz - Scheat
        ],
    },
    {
        name: 'And',
        labelPos: [1.1, 36.5],
        segments: [
            [[0.14, 29.09], [0.66, 30.86]],   // Alpheratz - Delta
            [[0.66, 30.86], [1.16, 35.62]],   // Delta - Mirach
            [[1.16, 35.62], [2.07, 42.33]],   // Mirach - Almach
        ],
    },
    {
        name: 'Per',
        labelPos: [3.4, 46.0],
        segments: [
            [[3.41, 49.86], [3.08, 53.51]],   // Mirfak - Gamma
            [[3.41, 49.86], [3.14, 40.96]],   // Mirfak - Algol
            [[3.41, 49.86], [3.72, 47.79]],   // Mirfak - Delta
            [[3.72, 47.79], [3.96, 40.01]],   // Delta - Epsilon
            [[3.96, 40.01], [3.90, 31.88]],   // Epsilon - Zeta
        ],
    },
    {
        name: 'Aur',
        labelPos: [5.4, 41.5],
        segments: [
            [[5.28, 46.00], [5.99, 44.95]],   // Capella - Menkalinan
            [[5.99, 44.95], [5.99, 37.21]],   // Menkalinan - Theta
            [[5.99, 37.21], [5.44, 28.61]],   // Theta - Elnath
            [[5.44, 28.61], [4.95, 33.17]],   // Elnath - Hassaleh
            [[4.95, 33.17], [5.28, 46.00]],   // Hassaleh - Capella
        ],
    },
    {
        name: 'Tau',
        labelPos: [4.5, 19.0],
        segments: [
            [[4.60, 16.51], [4.48, 15.96]],   // Aldebaran - Hyades
            [[4.48, 15.96], [4.33, 15.63]],
            [[4.33, 15.63], [4.38, 17.54]],
            [[4.38, 17.54], [4.48, 19.18]],
            [[4.60, 16.51], [5.44, 28.61]],   // Aldebaran - Elnath
            [[4.60, 16.51], [5.63, 21.14]],   // Aldebaran - Tianguan
        ],
    },
    {
        name: 'Gem',
        labelPos: [7.1, 24.5],
        segments: [
            [[7.58, 31.89], [7.76, 28.03]],   // Castor - Pollux
            [[7.58, 31.89], [7.07, 20.57]],   // Castor - Mekbuda
            [[7.07, 20.57], [6.63, 16.40]],   // -> Alhena
            [[7.76, 28.03], [7.34, 21.98]],   // Pollux - Wasat
            [[7.34, 21.98], [6.63, 16.40]],
        ],
    },
    {
        name: 'Leo',
        labelPos: [10.6, 17.5],
        segments: [
            [[10.14, 11.97], [10.12, 16.76]], // Regulus - Eta
            [[10.12, 16.76], [10.33, 19.84]], // Eta - Algieba
            [[10.33, 19.84], [10.28, 23.42]], // Algieba - Adhafera
            [[10.28, 23.42], [9.76, 23.77]],  // Adhafera - Rasalas
            [[10.33, 19.84], [11.24, 20.52]], // Algieba - Zosma
            [[11.24, 20.52], [11.82, 14.57]], // Zosma - Denebola
            [[11.82, 14.57], [11.24, 15.43]], // Denebola - Chertan
            [[11.24, 15.43], [10.14, 11.97]], // Chertan - Regulus
        ],
    },
    {
        name: 'Boo',
        labelPos: [14.5, 28.0],
        segments: [
            [[14.26, 19.18], [14.75, 27.07]], // Arcturus - Izar
            [[14.75, 27.07], [15.26, 33.31]], // Izar - Delta
            [[15.26, 33.31], [15.03, 40.39]], // Delta - Nekkar
            [[15.03, 40.39], [14.53, 38.31]], // Nekkar - Seginus
            [[14.53, 38.31], [14.26, 19.18]], // Seginus - Arcturus
        ],
    },
];

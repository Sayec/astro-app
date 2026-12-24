export const MONTH_SHORT = ['Sty', 'Lut', 'Mar', 'Kwi', 'Maj', 'Cze', 'Lip', 'Sie', 'Wrz', 'Paź', 'Lis', 'Gru'];

export const EXAMPLE_OBJECTS = ['M42', 'M31', 'NGC 7000', 'M45', 'M51', 'M101', 'NGC 6992'];

const TYPE_EMOJI_MAP: Record<string, string> = {
    G: '🌀',
    GGroup: '🌀',
    GCluster: '🌀',
    PN: '🫧',
    SNR: '💫',
    HII: '🌫️',
    OCl: '✨',
    GCl: '⭐',
    'Cl+N': '✨',
    EN: '🌫️',
    RN: '🌫️',
    'EN+RN': '🌫️',
    AGN: '💥',
    QSO: '💥',
    '*': '⭐',
    '**': '⭐',
};

const TYPE_NAME_PL_MAP: Record<string, string> = {
    Galaxy: 'Galaktyka',
    'Galaxy Group': 'Grupa galaktyk',
    'Galaxy Cluster': 'Gromada galaktyk',
    'Planetary Nebula': 'Mgławica planetarna',
    'Super Nova Remnant': 'Pozostałość po supernowej',
    'HII Region': 'Region HII',
    'Open Cluster': 'Gromada otwarta',
    'Globular Cluster': 'Gromada kulista',
    'Cluster + Nebula': 'Gromada + mgławica',
    'Emission Nebula': 'Mgławica emisyjna',
    'Reflection Nebula': 'Mgławica refleksyjna',
    Star: 'Gwiazda',
    'Double Star': 'Gwiazda podwójna',
};

export function getTypeEmoji(typeId: string): string {
    return TYPE_EMOJI_MAP[typeId] || '🔭';
}

export function getTypeNamePL(type: string): string {
    return TYPE_NAME_PL_MAP[type] || type;
}

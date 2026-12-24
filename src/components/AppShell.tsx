'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { LocationProvider, useLocation } from '@/context/LocationContext';
import Sidebar from '@/components/Sidebar';
import LocationPicker from '@/components/LocationPicker';

const PAGE_META: Record<string, { title: string; subtitle: string; showLocation: boolean }> = {
    '/': {
        title: 'Dziś',
        subtitle: 'Przegląd warunków na dzisiejszą noc',
        showLocation: true,
    },
    '/sky': {
        title: 'Niebo',
        subtitle: 'Mapa nieba, wyszukiwarka obiektów i przeloty satelitów',
        showLocation: true,
    },
    '/session': {
        title: 'Sesja',
        subtitle: 'Planowanie klatek i zestaw astrofotograficzny',
        showLocation: true,
    },
    '/gallery': {
        title: 'Galeria',
        subtitle: 'Twoje zdjęcia astrofotograficzne',
        showLocation: false,
    },
    '/apod': {
        title: 'APOD',
        subtitle: 'Zdjęcie dnia • NASA',
        showLocation: false,
    },
};

function ShellContent({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    const { location, setLocation } = useLocation();
    const meta = PAGE_META[pathname] ?? PAGE_META['/'];

    return (
        <>
            <Sidebar />
            <div className="app-container">
                <header className="page-topbar">
                    <div className="page-topbar-title">
                        <h1 className="page-title">{meta.title}</h1>
                        <p className="page-subtitle">{meta.subtitle}</p>
                    </div>
                    {meta.showLocation && (
                        <div className="page-topbar-actions">
                            <LocationPicker location={location} onLocationChange={setLocation} />
                        </div>
                    )}
                </header>

                <main className="page-content">
                    {children}
                </main>

                <footer className="app-footer">
                    <img src="/logo.png" alt="AstroView" className="footer-logo" />
                    <div>AstroView © {new Date().getFullYear()} • Dane: 7Timer!, NASA, Open-Meteo, N2YO</div>
                </footer>
            </div>
        </>
    );
}

export default function AppShell({ children }: { children: ReactNode }) {
    return (
        <LocationProvider>
            <ShellContent>{children}</ShellContent>
        </LocationProvider>
    );
}

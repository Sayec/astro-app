'use client';

import { useState, useEffect, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import './Sidebar.css';

const MOBILE_QUERY = '(max-width: 1024px)';

const MENU_ITEMS = [
    { href: '/', label: 'Dziś', icon: '🌙' },
    { href: '/sky', label: 'Niebo', icon: '🗺️' },
    { href: '/session', label: 'Sesja', icon: '📷' },
    { href: '/gallery', label: 'Galeria', icon: '🌌' },
    { href: '/apod', label: 'APOD', icon: '🖼️' },
];

function subscribeMedia(callback: () => void) {
    const mq = window.matchMedia(MOBILE_QUERY);
    mq.addEventListener('change', callback);
    return () => mq.removeEventListener('change', callback);
}

function getIsMobileSnapshot() {
    return window.matchMedia(MOBILE_QUERY).matches;
}

function getServerSnapshot() {
    return false;
}

export default function Sidebar() {
    const pathname = usePathname();
    const isMobile = useSyncExternalStore(subscribeMedia, getIsMobileSnapshot, getServerSnapshot);
    const [desktopOpen, setDesktopOpen] = useState(true);
    const [mobileOpen, setMobileOpen] = useState(false);

    const actualIsOpen = isMobile ? mobileOpen : desktopOpen;

    useEffect(() => {
        document.body.classList.toggle('sidebar-closed', !actualIsOpen);
    }, [actualIsOpen]);

    const toggleSidebar = () => {
        if (isMobile) setMobileOpen(prev => !prev);
        else setDesktopOpen(prev => !prev);
    };

    const closeSidebar = () => {
        if (isMobile) setMobileOpen(false);
    };

    return (
        <>
            <button type="button" className="mobile-menu-btn" onClick={toggleSidebar} aria-label="Toggle Menu">
                <span className={`hamburger-line ${actualIsOpen && isMobile ? 'active-1' : ''}`}></span>
                <span className={`hamburger-line ${actualIsOpen && isMobile ? 'active-2' : ''}`}></span>
                <span className={`hamburger-line ${actualIsOpen && isMobile ? 'active-3' : ''}`}></span>
            </button>

            <div
                className={`sidebar-overlay ${actualIsOpen ? 'open' : ''}`}
                onClick={closeSidebar}
                aria-hidden="true"
            ></div>

            <nav className={`app-sidebar ${actualIsOpen ? 'open' : ''}`}>
                <div className="sidebar-header">
                    <Link href="/" onClick={closeSidebar} className="sidebar-logo">
                        <img src="/logo.png" alt="AstroView" />
                        <span>AstroView</span>
                    </Link>
                </div>

                <div className="sidebar-menu">
                    <div className="menu-title">NAWIGACJA</div>
                    <ul>
                        {MENU_ITEMS.map((item) => {
                            const isActive = item.href === '/'
                                ? pathname === '/'
                                : pathname.startsWith(item.href);

                            return (
                                <li key={item.href}>
                                    <Link
                                        href={item.href}
                                        onClick={closeSidebar}
                                        className={isActive ? 'active' : undefined}
                                        aria-current={isActive ? 'page' : undefined}
                                    >
                                        <span className="menu-icon">{item.icon}</span>
                                        <span className="menu-label">{item.label}</span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </div>

                <div className="sidebar-footer">
                    <span>AstroView © {new Date().getFullYear()}</span>
                </div>
            </nav>
        </>
    );
}

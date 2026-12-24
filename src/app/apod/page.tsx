import type { Metadata } from 'next';
import NasaApod from '@/components/NasaApod';

export const metadata: Metadata = {
    title: 'APOD',
};

export default function ApodPage() {
    return <NasaApod />;
}

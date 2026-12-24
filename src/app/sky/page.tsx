import type { Metadata } from 'next';
import SkyView from '@/components/views/SkyView';

export const metadata: Metadata = {
    title: 'Niebo',
};

export default function SkyPage() {
    return <SkyView />;
}

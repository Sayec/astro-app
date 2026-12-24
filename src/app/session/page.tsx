import type { Metadata } from 'next';
import SessionView from '@/components/views/SessionView';

export const metadata: Metadata = {
    title: 'Sesja',
};

export default function SessionPage() {
    return <SessionView />;
}

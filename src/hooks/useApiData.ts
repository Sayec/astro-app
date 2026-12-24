'use client';

import { useState, useEffect, type Dispatch, type SetStateAction } from 'react';

interface UseApiDataResult<T> {
    data: T | null;
    loading: boolean;
    error: string;
    setData: Dispatch<SetStateAction<T | null>>;
}

export function useApiData<T>(
    fetcher: (signal: AbortSignal) => Promise<T>,
    deps: readonly unknown[],
): UseApiDataResult<T> {
    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        setError('');

        fetcher(controller.signal)
            .then(result => {
                if (!controller.signal.aborted) {
                    setData(result);
                    setLoading(false);
                }
            })
            .catch((err: unknown) => {
                if (controller.signal.aborted) return;
                const message = err instanceof Error ? err.message : 'Wystąpił błąd pobierania danych';
                setError(message);
                setLoading(false);
            });

        return () => controller.abort();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);

    return { data, loading, error, setData };
}

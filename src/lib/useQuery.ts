import { useCallback, useEffect, useState } from 'react';

export function useQuery<T>(fetcher: (() => Promise<T>) | null, deps: readonly unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(fetcher));

  const reload = useCallback(async () => {
    if (!fetcher) return;
    setLoading(true);
    try {
      const result = await fetcher();
      setData(result);
      setError(null);
    } catch (e) {
      const raw = (e as Error).message || 'Could not load data';
      try {
        const parsed = JSON.parse(raw) as { error?: string };
        setError(parsed.error || raw);
      } catch {
        setError(raw);
      }
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, error, loading, reload, setData };
}

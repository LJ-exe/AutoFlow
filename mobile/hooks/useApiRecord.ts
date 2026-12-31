import { useCallback, useEffect, useState } from 'react';

interface ApiResult<T> {
  data: T;
  meta?: Record<string, number>;
  message?: string;
}

export function useApiRecord<T>(
  id: string | undefined,
  fetchById: (id: number) => Promise<ApiResult<T>>
) {
  const [record, setRecord] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadVersion, setReloadVersion] = useState(0);

  useEffect(() => {
    let active = true;
    const recordId = Number(id);

    if (!id || !Number.isSafeInteger(recordId) || recordId < 1) {
      setRecord(null);
      setError('Identifiant invalide.');
      setLoading(false);
      return () => { active = false; };
    }

    setRecord(null);
    setError(null);
    setLoading(true);
    fetchById(recordId)
      .then(({ data }) => {
        if (active) setRecord(data);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Impossible de charger cette fiche.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [id, fetchById, reloadVersion]);

  const reload = useCallback(() => setReloadVersion(version => version + 1), []);

  return { record, loading, error, reload };
}

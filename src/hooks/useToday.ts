import { useEffect, useMemo, useState } from 'react';
import { parseKey, todayKey } from '@/services/dates';

/** Tanggal hari ini menurut Asia/Jakarta; diperbarui otomatis saat lewat tengah malam. */
export function useToday() {
  const [key, setKey] = useState(todayKey);
  useEffect(() => {
    const id = window.setInterval(() => setKey(todayKey()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  return useMemo(() => ({ key, date: parseKey(key) }), [key]);
}

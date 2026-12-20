import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

type Kind = 'success' | 'error';
interface ToastItem { id: number; kind: Kind; text: string }
interface ToastApi { notify: (kind: Kind, text: string) => void }

const Ctx = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);
  const notify = useCallback((kind: Kind, text: string) => {
    const id = ++seq.current;
    setItems((l) => [...l, { id, kind, text }]);
    window.setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), 3500);
  }, []);
  const api = useMemo(() => ({ notify }), [notify]);
  return (
    <Ctx.Provider value={api}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6">
        {items.map((t) => (
          <div key={t.id} className={cn('pointer-events-auto flex max-w-sm items-center gap-2 rounded-lg border bg-elevated px-4 py-2.5 text-sm shadow-lg', t.kind === 'success' ? 'border-success/40' : 'border-destructive/40')}>
            {t.kind === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden /> : <XCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden />}
            {t.text}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useToast() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useToast harus dipakai di dalam ToastProvider');
  return v;
}

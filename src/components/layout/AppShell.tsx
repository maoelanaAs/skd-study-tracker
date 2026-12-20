import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { AlertTriangle, MoreHorizontal } from 'lucide-react';
import { LoadingState } from '@/components/common/LoadingState';
import { cn } from '@/lib/utils';
import { useAppState } from '@/store/AppState';
import { NAV_ITEMS } from './nav';

const linkBase = 'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors';

export function AppShell({ children }: { children: ReactNode }) {
  const { status, report, storageKind, writeError } = useAppState();
  const warnings: string[] = [];
  if (report.status === 'failed') warnings.push(`Migrasi/penyimpanan lokal gagal: ${report.message ?? 'galat tidak diketahui'}. Data dimuat dari salinan sementara; perubahan hilang saat halaman ditutup. Buka Pengaturan untuk mencoba lagi.`);
  else if (report.status === 'unavailable') warnings.push(report.message ?? 'IndexedDB tidak tersedia. Data tidak tersimpan permanen.');
  else if (report.message) warnings.push(report.message);
  if (writeError) warnings.push(writeError);
  void storageKind;
  const [moreOpen, setMoreOpen] = useState(false);
  const location = useLocation();

  useEffect(() => setMoreOpen(false), [location.pathname]);

  const pinned = NAV_ITEMS.filter((i) => i.pinned);
  const rest = NAV_ITEMS.filter((i) => !i.pinned);
  const restActive = rest.some((i) => i.to === location.pathname);

  return (
    <div className="min-h-screen md:pl-60">
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-border bg-card px-3 py-5 md:flex">
        <div className="mb-6 px-3">
          <p className="text-sm font-semibold">SKD 2026 Tracker</p>
          <p className="text-xs text-muted-foreground">Target BPK · Kebutuhan Umum</p>
        </div>
        <nav aria-label="Navigasi utama" className="flex flex-1 flex-col gap-0.5 overflow-y-auto">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cn(linkBase, isActive ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground')
              }
            >
              <Icon className="h-4 w-4" aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="mx-auto max-w-5xl px-4 pb-28 pt-6 md:px-8 md:pb-12 md:pt-8">
        {warnings.map((w) => (
          <div key={w} role="alert" className="mb-3 flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
            <span>{w}</span>
          </div>
        ))}
        {status === 'loading' ? <LoadingState label="Membuka penyimpanan lokal…" /> : children}
      </main>

      {/* Navigasi bawah mobile */}
      {moreOpen && (
        <div className="fixed inset-x-0 bottom-16 z-30 border-t border-border bg-elevated p-2 pb-safe md:hidden">
          <div className="grid grid-cols-3 gap-1">
            {rest.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn('flex flex-col items-center gap-1 rounded-md py-3 text-xs', isActive ? 'bg-primary/15 text-primary' : 'text-muted-foreground')
                }
              >
                <Icon className="h-5 w-5" aria-hidden />
                {label}
              </NavLink>
            ))}
          </div>
        </div>
      )}
      <nav aria-label="Navigasi bawah" className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-safe md:hidden">
        <ul className="grid h-16 grid-cols-5">
          {pinned.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  cn('flex h-full flex-col items-center justify-center gap-1 text-[11px]', isActive ? 'text-primary' : 'text-muted-foreground')
                }
              >
                <Icon className="h-5 w-5" aria-hidden />
                {label}
              </NavLink>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => setMoreOpen((o) => !o)}
              aria-expanded={moreOpen}
              className={cn('flex h-full w-full flex-col items-center justify-center gap-1 text-[11px]', moreOpen || restActive ? 'text-primary' : 'text-muted-foreground')}
            >
              <MoreHorizontal className="h-5 w-5" aria-hidden />
              Lainnya
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}

import { BookOpenCheck } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Progress } from '@/components/ui/progress';
import { CATEGORY_LABEL } from '@/constants/config';
import { computeMastery } from '@/services/mastery';
import { useAppState } from '@/store/AppState';
import type { Category } from '@/types';

const CATEGORIES: Category[] = ['TWK', 'TIU', 'TKP'];
const BAR: Record<Category, string> = { TWK: 'bg-twk', TIU: 'bg-tiu', TKP: 'bg-tkp' };

export default function DrillingPage() {
  const { data } = useAppState();
  const rows = computeMastery(data.drillings);

  return (
    <>
      <PageHeader title="Drilling" description="Penguasaan 21 submateri resmi SKD 2026, dihitung dari sesi latihan yang tercatat." />
      {data.drillings.length === 0 && (
        <div className="mb-4">
          <EmptyState
            icon={BookOpenCheck}
            title="Belum ada sesi drilling"
            description="Pencatatan sesi dan penyorotan submateri terlemah tersedia di Fase 2. Daftar di bawah adalah master 21 submateri."
          />
        </div>
      )}
      <div className="space-y-4">
        {CATEGORIES.map((c) => {
          const list = rows.filter((r) => r.submateri.category === c);
          return (
            <Card key={c}>
              <CardHeader>
                <div>
                  <CardTitle>{c} · {CATEGORY_LABEL[c]}</CardTitle>
                  <CardDescription>{list.length} submateri</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="divide-y divide-border">
                  {list.map((r) => (
                    <li key={r.submateri.id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 py-2.5">
                      <div className="min-w-0">
                        <p className="text-sm">{r.submateri.name}</p>
                        {r.submateri.group && <p className="text-xs text-muted-foreground">{r.submateri.group}</p>}
                      </div>
                      <p className="text-sm tabular-nums text-muted-foreground">
                        {r.accuracy === null ? 'Belum ada data' : `${Math.round(r.accuracy)}% · ${r.correct}/${r.questions}`}
                      </p>
                      <Progress className="col-span-2 h-1.5" value={r.accuracy ?? 0} barClassName={BAR[c]} label={`Akurasi ${r.submateri.name}`} />
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </>
  );
}

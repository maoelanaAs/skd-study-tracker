import { useMemo } from 'react';
import { Check } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { PageHeader } from '@/components/common/PageHeader';
import { PROGRAM } from '@/constants/config';
import { ROADMAP, WEEK_FOCUS } from '@/constants/roadmap';
import { addDays, formatShort, getWeekInfo, parseKey } from '@/services/dates';
import { cn } from '@/lib/utils';
import { useAppState } from '@/store/AppState';
import type { WeeklyCategory } from '@/types';

const CATEGORY_LABEL: Record<WeeklyCategory, string> = {
  DRILLING: 'Drilling', TO: 'Tryout', ADMIN: 'Administrasi', REVIEW: 'Review', SLEEP: 'Tidur',
};

function rangeLabel(week: number) {
  if (week === 0) return 'Sampai 20 Des 2026';
  const start = addDays(parseKey(PROGRAM.start), (week - 1) * 7);
  const end = week === 6 ? parseKey(PROGRAM.end) : addDays(start, 6);
  return `${formatShort(start)} – ${formatShort(end)}`;
}

export default function RoadmapPage() {
  const { data, toggleWeekly } = useAppState();
  const current = useMemo(() => getWeekInfo(new Date()).week, []);
  const weeks = [0, 1, 2, 3, 4, 5, 6];

  return (
    <>
      <PageHeader title="Roadmap Belajar" description="Persiapan awal dan enam pekan menuju periode SKD. Centang tugas yang sudah selesai." />
      <div className="space-y-4">
        {weeks.map((w) => {
          const tasks = ROADMAP.filter((t) => t.week === w);
          const done = tasks.filter((t) => data.weeklyDone[t.id]).length;
          return (
            <Card key={w} className={cn(w === current && 'border-primary/50')}>
              <CardHeader>
                <div>
                  <CardTitle>{WEEK_FOCUS[w]}</CardTitle>
                  <CardDescription>{rangeLabel(w)}</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  {w === current && <Badge variant="primary">Sedang berjalan</Badge>}
                  <span className="text-sm tabular-nums text-muted-foreground">{done}/{tasks.length}</span>
                </div>
              </CardHeader>
              <CardContent>
                <Progress value={tasks.length ? (done / tasks.length) * 100 : 0} className="mb-3" label={`Progres ${WEEK_FOCUS[w]}`} />
                <ul className="space-y-1">
                  {tasks.map((t) => {
                    const checked = !!data.weeklyDone[t.id];
                    return (
                      <li key={t.id}>
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={checked}
                          onClick={() => toggleWeekly(t.id)}
                          className="flex w-full items-start gap-3 rounded-md px-2 py-2 text-left hover:bg-muted"
                        >
                          <span className={cn('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border', checked ? 'border-primary bg-primary text-primary-foreground' : 'border-border')}>
                            {checked && <Check className="h-3.5 w-3.5" aria-hidden />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className={cn('block text-sm', checked && 'text-muted-foreground line-through')}>{t.title}</span>
                            {t.note && <span className="block text-xs text-muted-foreground">{t.note}</span>}
                          </span>
                          <Badge className="shrink-0">{CATEGORY_LABEL[t.category]}</Badge>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </>
  );
}

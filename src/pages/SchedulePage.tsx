import { useMemo, useState } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/common/PageHeader';
import { AL_FAIZ_RECIPES, DAY_TYPE_HINT, DAY_TYPE_LABEL } from '@/constants/schedule';
import { addDays, formatShort, formatWeekday, mondayOf, parseKey, toKey } from '@/services/dates';
import { allowedDayTypes, dayTypeFor, validateWeek } from '@/services/planner';
import { cn } from '@/lib/utils';
import { useAppState } from '@/store/AppState';
import type { DayType } from '@/types';

const MIN_MONDAY = '2026-12-14';
const MAX_MONDAY = '2027-01-25';

export default function SchedulePage() {
  const { data, setDayType } = useAppState();
  const todayKey = toKey(new Date());
  const [monday, setMonday] = useState(() => {
    const m = toKey(mondayOf(new Date()));
    return m < MIN_MONDAY ? MIN_MONDAY : m > MAX_MONDAY ? MAX_MONDAY : m;
  });

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(parseKey(monday), i)), [monday]);
  const types = days.map((d) => dayTypeFor(data, d));
  const issues = validateWeek(types);
  const shift = (n: number) => setMonday(toKey(addDays(parseKey(monday), n * 7)));

  return (
    <>
      <PageHeader title="Jadwal Belajar" description="Pilih tipe tiap hari. Checklist harian dan panduan setting Al Faiz mengikuti tipe hari." />

      <Card className="mb-4">
        <CardHeader>
          <div>
            <CardTitle>
              {formatShort(days[0])} – {formatShort(days[6])}
            </CardTitle>
            <CardDescription>Senin–Kamis: 1 hari TIU, 1 hari TWK, 2 hari Part-Time. Akhir pekan: 1 Part-Time, 1 Tryout.</CardDescription>
          </div>
          <div className="flex gap-1">
            <Button variant="outline" size="icon" aria-label="Pekan sebelumnya" disabled={monday <= MIN_MONDAY} onClick={() => shift(-1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" aria-label="Pekan berikutnya" disabled={monday >= MAX_MONDAY} onClick={() => shift(1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-border">
            {days.map((d, i) => {
              const key = toKey(d);
              const options = allowedDayTypes(d);
              return (
                <li key={key} className="grid gap-2 py-3 sm:grid-cols-[7rem_1fr_14rem] sm:items-center">
                  <div className={cn('text-sm', key === todayKey && 'font-semibold text-primary')}>
                    {formatWeekday(d)}, {formatShort(d)}
                    {key === todayKey && <span className="ml-2 text-xs font-normal">hari ini</span>}
                  </div>
                  <p className="text-sm text-muted-foreground">{DAY_TYPE_HINT[types[i]]}</p>
                  <select
                    aria-label={`Tipe hari ${formatWeekday(d)} ${formatShort(d)}`}
                    value={types[i]}
                    onChange={(e) => setDayType(key, e.target.value as DayType)}
                    className="h-10 rounded-md border border-border bg-muted px-3 text-sm"
                  >
                    {options.map((o) => (
                      <option key={o} value={o}>{DAY_TYPE_LABEL[o]}</option>
                    ))}
                  </select>
                </li>
              );
            })}
          </ul>
          <div className="mt-4" aria-live="polite">
            {issues.length === 0 ? (
              <p className="flex items-center gap-2 text-sm text-success">
                <CheckCircle2 className="h-4 w-4" aria-hidden /> Susunan pekan ini sesuai aturan.
              </p>
            ) : (
              <ul className="space-y-1">
                {issues.map((m) => (
                  <li key={m} className="flex items-start gap-2 text-sm text-warning">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {m}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </CardContent>
      </Card>

      <h2 className="mb-3 text-base font-semibold">Resep setting Al Faiz</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {AL_FAIZ_RECIPES.map((r) => (
          <Card key={r.id}>
            <CardContent className="pt-5">
              <p className="text-sm font-medium">{r.title}</p>
              <p className="mt-1 text-lg font-semibold tabular-nums">{r.setting}</p>
              <p className="mt-1 text-sm text-muted-foreground">{r.detail}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}

import { useMemo, useState } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select } from '@/components/ui/field';
import { PageHeader } from '@/components/common/PageHeader';
import { useToast } from '@/components/common/Toast';
import { AL_FAIZ_RECIPES, DAY_TYPE_HINT, DAY_TYPE_LABEL, getChecklistTemplate } from '@/constants/schedule';
import { addDays, formatShort, formatWeekday, mondayOf, parseKey, toKey } from '@/services/dates';
import { allowedDayTypes, canSwapDays, dayTypeFor, validateWeek } from '@/services/planner';
import { useToday } from '@/hooks/useToday';
import { cn } from '@/lib/utils';
import { useAppState } from '@/store/AppState';
import type { DayType } from '@/types';

const MIN_MONDAY = '2026-12-14';
const MAX_MONDAY = '2027-01-25';

export default function SchedulePage() {
  const { data, setDayType, swapDays } = useAppState();
  const { notify } = useToast();
  const { key: todayKey, date: today } = useToday();
  const [picked, setPicked] = useState<string | null>(null);
  const monday = picked ?? (() => {
    const m = toKey(mondayOf(today));
    return m < MIN_MONDAY ? MIN_MONDAY : m > MAX_MONDAY ? MAX_MONDAY : m;
  })();

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(parseKey(monday), i)), [monday]);
  const types = days.map((d) => dayTypeFor(data, d));
  const issues = validateWeek(types);
  const shift = (n: number) => setPicked(toKey(addDays(parseKey(monday), n * 7)));

  const change = (d: Date, t: DayType) => {
    setDayType(toKey(d), t);
    notify('success', `${formatWeekday(d)} ${formatShort(d)} → ${DAY_TYPE_LABEL[t]}`);
  };
  const swap = (a: Date, b: Date) => {
    if (swapDays(a, b)) notify('success', `Menukar ${formatWeekday(a)} dan ${formatWeekday(b)}`);
    else notify('error', 'Dua hari ini tidak dapat ditukar.');
  };

  return (
    <>
      <PageHeader title="Jadwal Belajar" description="Pilih atau tukar tipe tiap hari. Checklist harian dan panduan setting Al Faiz mengikuti tipe hari." />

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
              const swappable = days.filter((o) => canSwapDays(data, d, o) && dayTypeFor(data, o) !== types[i]);
              return (
                <li key={key} className="py-3">
                  <div className="grid gap-2 sm:grid-cols-[7rem_1fr_13rem_9rem] sm:items-center">
                    <div className={cn('text-sm', key === todayKey && 'font-semibold text-primary')}>
                      {formatWeekday(d)}, {formatShort(d)}
                      {key === todayKey && <span className="ml-2 text-xs font-normal">hari ini</span>}
                    </div>
                    <p className="text-sm text-muted-foreground">{DAY_TYPE_HINT[types[i]]}</p>
                    <Select aria-label={`Tipe hari ${formatWeekday(d)} ${formatShort(d)}`} value={types[i]} onChange={(e) => change(d, e.target.value as DayType)}>
                      {options.map((o) => (
                        <option key={o} value={o}>{DAY_TYPE_LABEL[o]}</option>
                      ))}
                    </Select>
                    {swappable.length > 0 ? (
                      <Select aria-label={`Tukar ${formatWeekday(d)} dengan`} value="" onChange={(e) => e.target.value && swap(d, parseKey(e.target.value))}>
                        <option value="">Tukar dengan…</option>
                        {swappable.map((o) => (
                          <option key={toKey(o)} value={toKey(o)}>{formatWeekday(o)} {formatShort(o)}</option>
                        ))}
                      </Select>
                    ) : (
                      <span className="hidden sm:block" />
                    )}
                  </div>
                  <details className="mt-2 text-sm">
                    <summary className="cursor-pointer text-muted-foreground hover:text-foreground">Aktivitas hari ini</summary>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
                      {getChecklistTemplate(types[i]).map((it) => <li key={it.id}>{it.label}</li>)}
                    </ul>
                  </details>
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
              <div>
                <p className="mb-1 text-sm font-medium text-warning">Susunan pekan ini melanggar aturan jadwal:</p>
                <ul className="space-y-1">
                  {issues.map((m) => (
                    <li key={m} className="flex items-start gap-2 text-sm text-warning">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {m}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-muted-foreground">Perubahan tetap tersimpan agar Anda bisa menyusun ulang bertahap; gunakan "Tukar dengan…" untuk memindahkan tipe tanpa melanggar aturan.</p>
              </div>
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

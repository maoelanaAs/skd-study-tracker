import { useState } from 'react';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Input } from '@/components/ui/field';
import { DAY_TYPE_LABEL, getChecklistTemplate, SLOT_LABEL, SLOT_ORDER } from '@/constants/schedule';
import { addDays, formatKey, formatLong, parseKey, toKey } from '@/services/dates';
import { dayTypeFor } from '@/services/planner';
import { checklistHistory, checklistProgress } from '@/services/checklist';
import { useToday } from '@/hooks/useToday';
import { cn } from '@/lib/utils';
import { useAppState } from '@/store/AppState';
import { ListChecks } from 'lucide-react';

const MIN_DATE = '2026-12-14';
const MAX_DATE = '2027-02-21';

export default function ChecklistPage() {
  const { data, toggleCheck } = useAppState();
  const { key: todayK } = useToday();
  const [picked, setPicked] = useState<string | null>(null);
  const key = picked ?? todayK;
  const date = parseKey(key);
  const dayType = dayTypeFor(data, date);
  const template = getChecklistTemplate(dayType);
  const checks = data.checklists[key]?.checks ?? {};
  const prog = checklistProgress(data, key);
  const future = key > todayK;
  const history = checklistHistory(data);
  const go = (n: number) => setPicked(toKey(addDays(date, n)));

  return (
    <>
      <PageHeader title="Checklist Harian" description="Butir tugas mengikuti tipe hari pada tanggal yang dipilih. Progres tersimpan otomatis dan tidak hilang saat hari berganti." />
      <Card className="mb-4">
        <CardHeader>
          <div>
            <CardTitle>{formatLong(date)}</CardTitle>
            <CardDescription>{DAY_TYPE_LABEL[dayType]}{key === todayK ? ' · hari ini' : ''}</CardDescription>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" aria-label="Hari sebelumnya" disabled={key <= MIN_DATE} onClick={() => go(-1)}><ChevronLeft className="h-4 w-4" /></Button>
            <Input type="date" aria-label="Pilih tanggal" className="w-40" value={key} min={MIN_DATE} max={MAX_DATE} onChange={(e) => e.target.value && setPicked(e.target.value)} />
            <Button variant="outline" size="icon" aria-label="Hari berikutnya" disabled={key >= MAX_DATE} onClick={() => go(1)}><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="mb-3 flex items-center gap-3">
            <Progress value={prog.pct} label="Progres checklist tanggal ini" />
            <span className="shrink-0 text-sm tabular-nums text-muted-foreground">{prog.done}/{prog.total}</span>
          </div>
          {future && <p className="mb-3 text-sm text-muted-foreground">Tanggal ini belum tiba, jadi belum bisa dicentang. Tipe hari dapat diubah di halaman Jadwal.</p>}
          {SLOT_ORDER.map((slot) => {
            const items = template.filter((i) => i.slot === slot);
            if (!items.length) return null;
            return (
              <div key={slot} className="mt-3 first:mt-0">
                <p className="mb-1 px-2 text-xs font-medium text-muted-foreground">{SLOT_LABEL[slot]}</p>
                <ul className="space-y-1">
                  {items.map((item) => {
                    const checked = !!checks[item.id];
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={checked}
                          disabled={future}
                          onClick={() => toggleCheck(key, item.id)}
                          className="flex w-full items-start gap-3 rounded-md px-2 py-2 text-left text-sm hover:bg-muted disabled:opacity-60 disabled:hover:bg-transparent"
                        >
                          <span className={cn('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border', checked ? 'border-primary bg-primary text-primary-foreground' : 'border-border')}>
                            {checked && <Check className="h-3.5 w-3.5" aria-hidden />}
                          </span>
                          <span className={cn(checked && 'text-muted-foreground line-through')}>{item.label}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Riwayat checklist</CardTitle>
            <CardDescription>Tanggal yang memiliki butir tercentang, terbaru lebih dulu</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <EmptyState icon={ListChecks} title="Belum ada riwayat" description="Centang butir checklist hari ini; riwayatnya akan muncul di sini." />
          ) : (
            <ul className="divide-y divide-border">
              {history.map((h) => (
                <li key={h.date}>
                  <button type="button" onClick={() => setPicked(h.date)} className="flex w-full items-center justify-between gap-3 py-2.5 text-left text-sm hover:text-primary">
                    <span>
                      {formatKey(h.date)}
                      <span className="ml-2 text-xs text-muted-foreground">{DAY_TYPE_LABEL[h.dayType]}</span>
                    </span>
                    <span className="flex items-center gap-2 tabular-nums">
                      {h.done}/{h.total}
                      <Badge variant={h.done === h.total ? 'success' : 'default'}>{Math.round(h.pct)}%</Badge>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </>
  );
}

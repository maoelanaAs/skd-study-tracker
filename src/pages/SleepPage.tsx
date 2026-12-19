import { useMemo } from 'react';
import { MoonStar } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { SLEEP_MIN_HOURS, SLEEP_TARGETS, WEEKEND_WAKE_LIMIT } from '@/constants/sleep';
import { getWeekInfo } from '@/services/dates';
import { useAppState } from '@/store/AppState';

export default function SleepPage() {
  const { data } = useAppState();
  const week = useMemo(() => getWeekInfo(new Date()).week, []);
  return (
    <>
      <PageHeader title="Pelacakan Tidur" description="Jam tidur diperbaiki bertahap selama enam pekan." />
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Target jam tidur</CardTitle>
              <CardDescription>Durasi minimal {SLEEP_MIN_HOURS} jam · bangun akhir pekan {WEEKEND_WAKE_LIMIT}</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border">
              {SLEEP_TARGETS.map((t) => (
                <li key={t.week} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="flex items-center gap-2">
                    {t.label}
                    {t.week === week && <Badge variant="primary">Pekan ini</Badge>}
                  </span>
                  <span className="font-medium tabular-nums">{t.bedtime}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Catatan tidur</CardTitle></CardHeader>
          <CardContent>
            {data.sleeps.length === 0 ? (
              <EmptyState icon={MoonStar} title="Belum ada catatan tidur" description="Input jam tidur harian dan indikator kepatuhan tersedia di Fase 3." />
            ) : (
              <ul className="divide-y divide-border text-sm">
                {data.sleeps.map((s) => (
                  <li key={s.date} className="flex justify-between py-2">
                    <span>{s.date} · {s.sleepTime}–{s.wakeTime}</span>
                    <Badge variant={s.isOnTarget ? 'success' : 'warning'}>{s.isOnTarget ? 'Sesuai target' : 'Belum sesuai'}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/common/PageHeader';
import { ScoreChart } from '@/components/common/ScoreChart';
import { CAT_PACING } from '@/constants/schedule';
import { PLANNED_EVALUATIONS } from '@/constants/baseline';
import { SKD } from '@/constants/config';
import { passesComponent, totalOf, verdict } from '@/services/scoring';
import { useAppState } from '@/store/AppState';
import { cn } from '@/lib/utils';
import type { Category } from '@/types';

const cell = (score: number | null, c: Category) => {
  const v = passesComponent(score, c);
  return <td className={cn('px-3 py-2 text-right tabular-nums', v === 'belum' && 'text-destructive')}>{score ?? '–'}</td>;
};

export default function TryoutPage() {
  const { data } = useAppState();
  const taken = new Set(data.tryouts.map((t) => t.packageSlot));

  return (
    <>
      <PageHeader title="Tryout" description="Riwayat evaluasi dan jadwal tryout menuju target zona aman." />
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Tren total skor</CardTitle>
              <CardDescription>Garis putus-putus: ambang {SKD.passingGradeTotal}, milestone {SKD.milestoneTotal}, target {SKD.safeTargetTotal}</CardDescription>
            </div>
          </CardHeader>
          <CardContent><ScoreChart tryouts={data.tryouts} /></CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Riwayat evaluasi</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Evaluasi</th>
                  <th className="px-3 py-2 text-right font-medium">TWK</th>
                  <th className="px-3 py-2 text-right font-medium">TIU</th>
                  <th className="px-3 py-2 text-right font-medium">TKP</th>
                  <th className="px-3 py-2 text-right font-medium">Total</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.tryouts.map((t) => {
                  const v = verdict(t);
                  return (
                    <tr key={t.id}>
                      <td className="px-3 py-2">
                        <p>{t.title}</p>
                        {t.weakestNotes && <p className="text-xs text-muted-foreground">{t.weakestNotes}</p>}
                      </td>
                      {cell(t.twkScore, 'TWK')}
                      {cell(t.tiuScore, 'TIU')}
                      {cell(t.tkpScore, 'TKP')}
                      <td className="px-3 py-2 text-right font-semibold tabular-nums">{totalOf(t) ?? '–'}</td>
                      <td className="px-3 py-2">
                        <Badge variant={v === 'lulus' ? 'success' : v === 'belum' ? 'destructive' : 'default'}>
                          {v === 'lulus' ? 'Di atas ambang' : v === 'belum' ? 'Di bawah ambang' : 'Belum lengkap'}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="mt-3 px-3 text-xs text-muted-foreground">Tanggal TO #1 belum dicatat. Formulir input tryout tersedia di fase berikutnya.</p>
          </CardContent>
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Slot evaluasi terjadwal</CardTitle></CardHeader>
            <CardContent>
              <ul className="divide-y divide-border">
                {PLANNED_EVALUATIONS.map((p) => (
                  <li key={p.slot} className="flex items-center justify-between gap-3 py-2.5">
                    <div>
                      <p className="text-sm">{p.title}</p>
                      <p className="text-xs text-muted-foreground">Minggu {p.week} · {p.kind}</p>
                    </div>
                    <Badge variant={taken.has(p.slot) ? 'success' : 'default'}>{taken.has(p.slot) ? 'Selesai' : 'Belum'}</Badge>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Pacing CAT {SKD.durationMinutes} menit</CardTitle>
                <CardDescription>{SKD.totalQuestions} soal: TWK 30, TIU 35, TKP 45</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex h-3 overflow-hidden rounded-full" role="img" aria-label="Pembagian waktu: TIU 35, TWK 25, TKP 25, Review 15 menit">
                {CAT_PACING.map((p, i) => (
                  <div key={p.label} className={['bg-tiu', 'bg-twk', 'bg-tkp', 'bg-muted-foreground/40'][i]} style={{ width: `${(p.minutes / SKD.durationMinutes) * 100}%` }} />
                ))}
              </div>
              <ul className="mt-3 grid grid-cols-2 gap-2 text-sm">
                {CAT_PACING.map((p) => (
                  <li key={p.label} className="flex justify-between"><span>{p.label}</span><span className="tabular-nums text-muted-foreground">{p.minutes} menit</span></li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-muted-foreground">Timer interaktif disiapkan untuk Fase 3.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

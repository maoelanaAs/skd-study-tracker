import { BarChart3 } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { CHART_COLORS } from '@/constants/chart';
import { SKD } from '@/constants/config';
import { componentScore, latestFullTryout, totalOf } from '@/services/scoring';
import { useAppState } from '@/store/AppState';
import { cn } from '@/lib/utils';
import type { Category } from '@/types';

const CATS: Category[] = ['TWK', 'TIU', 'TKP'];

export default function AnalyticsPage() {
  const { data } = useAppState();
  const latest = latestFullTryout(data.tryouts);

  if (!latest) {
    return (
      <>
        <PageHeader title="Analitik" />
        <EmptyState icon={BarChart3} title="Belum ada data" description="Analitik muncul setelah ada tryout yang tercatat." />
      </>
    );
  }

  const rows = CATS.map((c) => {
    const score = componentScore(latest, c) ?? 0;
    const cfg = SKD.components[c];
    return { name: c, Skor: score, Ambang: cfg.passingGrade, Target: cfg.target, gap: cfg.target - score };
  });
  const total = totalOf(latest) ?? 0;

  return (
    <>
      <PageHeader title="Analitik" description={`Berdasarkan ${latest.title}.`} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Skor terhadap ambang dan target</CardTitle>
              <CardDescription>Per komponen SKD</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div style={{ height: 260 }} role="img" aria-label="Grafik batang skor, ambang, dan target per komponen">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
                  <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: CHART_COLORS.text, fontSize: 12 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fill: CHART_COLORS.text, fontSize: 11 }} tickLine={false} axisLine={false} />
                  <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} contentStyle={{ background: CHART_COLORS.tooltipBg, border: `1px solid ${CHART_COLORS.grid}`, borderRadius: 8, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12, color: CHART_COLORS.text }} />
                  <Bar dataKey="Skor" fill={CHART_COLORS.primary} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Ambang" fill={CHART_COLORS.pg} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Target" fill={CHART_COLORS.target} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Selisih ke target aman</CardTitle>
              <CardDescription>Angka positif berarti masih kurang</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr>
                  <th className="py-2 font-medium">Komponen</th>
                  <th className="py-2 text-right font-medium">Skor</th>
                  <th className="py-2 text-right font-medium">Target</th>
                  <th className="py-2 text-right font-medium">Selisih</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((r) => (
                  <tr key={r.name}>
                    <td className="py-2">{r.name}</td>
                    <td className="py-2 text-right tabular-nums">{r.Skor}</td>
                    <td className="py-2 text-right tabular-nums">{r.Target}</td>
                    <td className={cn('py-2 text-right font-medium tabular-nums', r.gap > 0 ? 'text-warning' : 'text-success')}>{r.gap > 0 ? `+${r.gap}` : r.gap}</td>
                  </tr>
                ))}
                <tr className="font-semibold">
                  <td className="py-2">Total</td>
                  <td className="py-2 text-right tabular-nums">{total}</td>
                  <td className="py-2 text-right tabular-nums">{SKD.safeTargetTotal}</td>
                  <td className={cn('py-2 text-right tabular-nums', SKD.safeTargetTotal - total > 0 ? 'text-warning' : 'text-success')}>
                    {SKD.safeTargetTotal - total > 0 ? `+${SKD.safeTargetTotal - total}` : SKD.safeTargetTotal - total}
                  </td>
                </tr>
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { SKD } from '@/constants/config';
import { CHART_COLORS } from '@/constants/chart';
import { totalOf } from '@/services/scoring';
import type { TryoutRecord } from '@/types';

export function ScoreChart({ tryouts, height = 240 }: { tryouts: TryoutRecord[]; height?: number }) {
  const rows = tryouts
    .map((t) => ({ name: t.title, total: totalOf(t) }))
    .filter((r): r is { name: string; total: number } => r.total !== null);
  const min = Math.min(250, ...rows.map((r) => Math.floor(r.total / 50) * 50));
  const lineLabel = (value: string) => ({ value, position: 'insideBottomRight' as const, fill: CHART_COLORS.text, fontSize: 11 });

  return (
    <div style={{ height }} role="img" aria-label="Grafik total skor tryout terhadap ambang batas, milestone, dan target aman">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
          <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
          <XAxis dataKey="name" tick={{ fill: CHART_COLORS.text, fontSize: 11 }} tickLine={false} axisLine={false} />
          <YAxis domain={[min, 500]} tick={{ fill: CHART_COLORS.text, fontSize: 11 }} tickLine={false} axisLine={false} />
          <Tooltip contentStyle={{ background: CHART_COLORS.tooltipBg, border: `1px solid ${CHART_COLORS.grid}`, borderRadius: 8, fontSize: 12 }} />
          <ReferenceLine y={SKD.passingGradeTotal} stroke={CHART_COLORS.pg} strokeDasharray="4 4" label={lineLabel('Ambang 311')} />
          <ReferenceLine y={SKD.milestoneTotal} stroke={CHART_COLORS.milestone} strokeDasharray="4 4" label={lineLabel('Milestone 425')} />
          <ReferenceLine y={SKD.safeTargetTotal} stroke={CHART_COLORS.target} strokeDasharray="4 4" label={lineLabel('Target 450')} />
          <Line type="monotone" dataKey="total" name="Total skor" stroke={CHART_COLORS.primary} strokeWidth={2.5} dot={{ r: 4, fill: CHART_COLORS.primary }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

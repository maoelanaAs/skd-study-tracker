import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { BookOpenCheck, Check, Gauge, MoonStar, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { EmptyState } from '@/components/common/EmptyState';
import { ScoreMeter } from '@/components/common/ScoreMeter';
import { ScoreChart } from '@/components/common/ScoreChart';
import { PageHeader } from '@/components/common/PageHeader';
import { PROGRAM, SKD } from '@/constants/config';
import { DAY_TYPE_LABEL, getChecklistTemplate } from '@/constants/schedule';
import { ROADMAP } from '@/constants/roadmap';
import { SLEEP_TARGETS } from '@/constants/sleep';
import { SUBMATERI } from '@/constants/submateri';
import { daysUntilExam, formatLong, getWeekInfo, toKey } from '@/services/dates';
import { dayTypeFor } from '@/services/planner';
import { latestFullTryout, totalOf, verdict } from '@/services/scoring';
import { weakestSubmateri } from '@/services/mastery';
import { cn } from '@/lib/utils';
import { useAppState } from '@/store/AppState';

const SEGMENTS = [0, 1, 2, 3, 4, 5, 6];

export default function DashboardPage() {
  const { data, toggleCheck } = useAppState();
  const today = useMemo(() => new Date(), []);
  const info = getWeekInfo(today);
  const days = daysUntilExam(today);
  const key = toKey(today);
  const dayType = dayTypeFor(data, today);
  const template = getChecklistTemplate(dayType);
  const checks = data.checks[key] ?? {};
  const done = template.filter((i) => checks[i.id]).length;
  const latest = latestFullTryout(data.tryouts);
  const latestVerdict = latest ? verdict(latest) : 'unknown';
  const roadmapDone = ROADMAP.filter((t) => data.weeklyDone[t.id]).length;
  const roadmapPct = (roadmapDone / ROADMAP.length) * 100;
  const sleepTarget = SLEEP_TARGETS.find((s) => s.week === info.week);
  const sleepThisWeek = data.sleeps.filter((s) => s.weekNumber === info.week);
  const recentDrills = [...data.drillings].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const weakest = weakestSubmateri(data.drillings, 3);

  return (
    <>
      <PageHeader title="Dashboard" description={formatLong(today)} />

      <Card className="mb-4">
        <CardContent className="grid gap-6 pt-5 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <p className="text-sm text-muted-foreground">
              {days > 0 ? 'Menuju SKD, 2 Februari 2027' : days === 0 ? 'Hari pertama periode SKD' : 'Periode SKD sedang atau telah berlangsung'}
            </p>
            <p className="mt-1 flex items-baseline gap-2">
              <span className="text-6xl font-semibold leading-none tracking-tight tabular-nums">{Math.max(days, 0)}</span>
              <span className="text-lg text-muted-foreground">hari lagi</span>
            </p>
            <div className="mt-5" role="img" aria-label={`Posisi saat ini: ${info.label}`}>
              <div className="flex gap-1.5">
                {SEGMENTS.map((w) => (
                  <div
                    key={w}
                    className={cn(
                      'h-2 flex-1 rounded-full',
                      w < info.week ? 'bg-primary' : w === info.week ? 'bg-primary/55 ring-2 ring-primary/40' : 'bg-muted',
                    )}
                  />
                ))}
              </div>
              <div className="mt-1.5 flex gap-1.5 text-[11px] text-muted-foreground">
                {SEGMENTS.map((w) => (
                  <span key={w} className={cn('flex-1 text-center', w === info.week && 'font-medium text-foreground')}>
                    {w === 0 ? 'Awal' : `M${w}`}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="space-y-2 md:w-56">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Pekan aktif</span>
              <Badge variant="primary">{info.label}</Badge>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Hari ini</span>
              <span className="font-medium">{DAY_TYPE_LABEL[dayType]}</span>
            </div>
            <div>
              <div className="mb-1 flex justify-between text-sm">
                <span className="text-muted-foreground">Roadmap</span>
                <span className="tabular-nums">{roadmapDone}/{ROADMAP.length} tugas</span>
              </div>
              <Progress value={roadmapPct} label="Progres roadmap 6 minggu" />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Skor tryout terakhir</CardTitle>
              <CardDescription>{latest ? latest.title : 'Belum ada tryout'}</CardDescription>
            </div>
            {latest && (
              <Badge variant={latestVerdict === 'lulus' ? 'success' : latestVerdict === 'belum' ? 'destructive' : 'default'}>
                {latestVerdict === 'lulus' ? 'Di atas ambang' : latestVerdict === 'belum' ? 'Di bawah ambang' : 'Belum lengkap'}
              </Badge>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            {latest ? (
              <>
                <ScoreMeter label="TWK" score={latest.twkScore} max={SKD.components.TWK.max} passingGrade={SKD.components.TWK.passingGrade} target={SKD.components.TWK.target} barClassName="bg-twk" />
                <ScoreMeter label="TIU" score={latest.tiuScore} max={SKD.components.TIU.max} passingGrade={SKD.components.TIU.passingGrade} target={SKD.components.TIU.target} barClassName="bg-tiu" />
                <ScoreMeter label="TKP" score={latest.tkpScore} max={SKD.components.TKP.max} passingGrade={SKD.components.TKP.passingGrade} target={SKD.components.TKP.target} barClassName="bg-tkp" />
                <p className="border-t border-border pt-3 text-sm">
                  Total <span className="font-semibold tabular-nums">{totalOf(latest)}</span>
                  <span className="text-muted-foreground"> · ambang {SKD.passingGradeTotal} · target aman {SKD.safeTargetTotal}</span>
                </p>
              </>
            ) : (
              <EmptyState icon={Gauge} title="Belum ada skor" description="Skor tryout akan tampil di sini setelah dicatat." />
            )}
            <p className="text-xs text-muted-foreground">Garis merah menandai ambang batas, garis hijau menandai target aman.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Checklist hari ini</CardTitle>
              <CardDescription>{DAY_TYPE_LABEL[dayType]}</CardDescription>
            </div>
            <span className="text-sm tabular-nums text-muted-foreground">{done}/{template.length}</span>
          </CardHeader>
          <CardContent>
            <Progress value={(done / template.length) * 100} className="mb-3" label="Penyelesaian checklist hari ini" />
            <ul className="space-y-1">
              {template.map((item) => {
                const checked = !!checks[item.id];
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => toggleCheck(key, item.id)}
                      className="flex w-full items-start gap-3 rounded-md px-2 py-2 text-left text-sm hover:bg-muted"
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
            <Link to="/jadwal" className="mt-3 inline-block text-sm text-primary hover:underline">Ubah tipe hari di Jadwal</Link>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Perkembangan skor tryout</CardTitle>
              <CardDescription>Total skor terhadap ambang, milestone, dan target aman</CardDescription>
            </div>
            <TrendingUp className="h-5 w-5 text-muted-foreground" aria-hidden />
          </CardHeader>
          <CardContent>
            {latest ? <ScoreChart tryouts={data.tryouts} /> : <EmptyState icon={TrendingUp} title="Belum ada data" description="Grafik muncul setelah ada tryout yang tercatat." />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Tidur pekan ini</CardTitle>
              <CardDescription>{sleepTarget ? `Target tidur ${sleepTarget.bedtime}` : 'Target tidur mulai Minggu 1'}</CardDescription>
            </div>
            <MoonStar className="h-5 w-5 text-muted-foreground" aria-hidden />
          </CardHeader>
          <CardContent>
            {sleepThisWeek.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada catatan tidur pekan ini. Pencatatan harian tersedia di fase berikutnya.</p>
            ) : (
              <p className="text-sm tabular-nums">{sleepThisWeek.filter((s) => s.isOnTarget).length} dari {sleepThisWeek.length} malam sesuai target</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Drilling terakhir</CardTitle>
              <CardDescription>Tiga sesi terbaru</CardDescription>
            </div>
            <BookOpenCheck className="h-5 w-5 text-muted-foreground" aria-hidden />
          </CardHeader>
          <CardContent>
            {recentDrills.length === 0 ? (
              <EmptyState icon={BookOpenCheck} title="Belum ada sesi drilling" description="Sesi yang dicatat akan tampil di sini." />
            ) : (
              <ul className="space-y-2 text-sm">
                {recentDrills.map((d) => (
                  <li key={d.id} className="flex justify-between gap-2">
                    <span>{d.date} · {d.submateriIds.map((id) => SUBMATERI.find((s) => s.id === id)?.name ?? id).join(', ')}</span>
                    <span className="tabular-nums text-muted-foreground">{d.correctCount}/{d.totalQuestions}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Submateri terlemah</CardTitle>
              <CardDescription>Dihitung dari akurasi sesi drilling</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {weakest.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada data. Dari 21 submateri, tiga dengan akurasi terendah akan muncul di sini setelah sesi drilling tercatat.</p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-3">
                {weakest.map((w) => (
                  <li key={w.submateri.id} className="rounded-lg bg-muted px-4 py-3">
                    <p className="text-xs text-muted-foreground">{w.submateri.category}</p>
                    <p className="text-sm font-medium">{w.submateri.name}</p>
                    <p className="mt-1 text-lg font-semibold tabular-nums">{Math.round(w.accuracy)}%</p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
      <p className="mt-6 text-xs text-muted-foreground">Target: {PROGRAM.target}. Angka ambang batas bersumber dari Kepmen PANRB 674/2026.</p>
    </>
  );
}

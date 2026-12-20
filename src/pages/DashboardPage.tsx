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
import { SLEEP_TARGETS } from '@/constants/sleep';
import { SUBMATERI } from '@/constants/submateri';
import { daysUntilExam, formatKey, formatLong, getWeekInfo } from '@/services/dates';
import { dayTypeFor } from '@/services/planner';
import { latestFullTryout, totalOf, verdict } from '@/services/scoring';
import { weakestSubmateri } from '@/services/mastery';
import { accuracyOf, FAST_SECONDS_PER_QUESTION, isFastSession, secondsPerQuestion, summarize } from '@/services/drilling';
import { evaluateSleep, formatDuration, weeklySleepStats } from '@/services/sleep';
import { useToday } from '@/hooks/useToday';
import { cn } from '@/lib/utils';
import { useAppState } from '@/store/AppState';

const SEGMENTS = [0, 1, 2, 3, 4, 5, 6];

export default function DashboardPage() {
  const { data, toggleCheck } = useAppState();
  const { key, date: today } = useToday();
  const info = getWeekInfo(today);
  const days = daysUntilExam(today);
  const dayType = dayTypeFor(data, today);
  const template = getChecklistTemplate(dayType);
  const checks = data.checklists[key]?.checks ?? {};
  const done = template.filter((i) => checks[i.id]).length;
  const latest = latestFullTryout(data.tryouts);
  const latestVerdict = latest ? verdict(latest) : 'unknown';
  const roadmapDone = data.tasks.filter((t) => t.done).length;
  const roadmapPct = data.tasks.length ? (roadmapDone / data.tasks.length) * 100 : 0;
  const sleepTarget = SLEEP_TARGETS.find((s) => s.week === info.week);
  const sleepWeek = useMemo(() => weeklySleepStats(data.sleeps).find((w) => w.week === info.week), [data.sleeps, info.week]);
  const lastSleep = useMemo(() => [...data.sleeps].sort((a, b) => (a.date < b.date ? 1 : -1))[0], [data.sleeps]);
  const lastSleepEval = lastSleep ? evaluateSleep(lastSleep) : null;
  const recentDrills = useMemo(() => [...data.drillings].sort((a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : a.createdAt < b.createdAt ? 1 : -1)).slice(0, 3), [data.drillings]);
  const drillSummary = useMemo(() => summarize(data.drillings), [data.drillings]);
  const weakest = useMemo(() => weakestSubmateri(data.drillings, 3), [data.drillings]);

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
                <span className="tabular-nums">{roadmapDone}/{data.tasks.length} tugas</span>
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
              <CardDescription>{latest ? `${latest.title}${latest.date ? ` · ${formatKey(latest.date)}` : ''}` : 'Belum ada tryout lengkap'}</CardDescription>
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
              <EmptyState icon={Gauge} title="Belum ada skor" description="Skor tryout akan tampil di sini setelah dicatat di halaman Tryout." />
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
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <Link to="/checklist" className="text-primary hover:underline">Riwayat checklist</Link>
              <Link to="/jadwal" className="text-primary hover:underline">Ubah tipe hari</Link>
            </div>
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
            {latest ? <ScoreChart tryouts={data.tryouts} /> : <EmptyState icon={TrendingUp} title="Belum ada data" description="Grafik muncul setelah ada tryout lengkap yang tercatat." />}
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
            {sleepWeek ? (
              <div className="space-y-1 text-sm tabular-nums">
                <p>Rata-rata <span className="font-semibold">{formatDuration(sleepWeek.avgMinutes)}</span> dari {sleepWeek.nights} malam tercatat</p>
                {sleepWeek.targetNights > 0 && <p className="text-muted-foreground">{sleepWeek.onTarget} dari {sleepWeek.targetNights} malam sesuai target jam tidur</p>}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Belum ada catatan tidur pekan ini.{lastSleepEval && lastSleep ? ` Terakhir: ${formatKey(lastSleep.date)}, ${formatDuration(lastSleepEval.minutes)}.` : ''}</p>
            )}
            <Link to="/tidur" className="mt-3 inline-block text-sm text-primary hover:underline">Catat tidur</Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Drilling terakhir</CardTitle>
              <CardDescription>
                {drillSummary.sessions > 0 && drillSummary.accuracy !== null && drillSummary.avgSeconds !== null
                  ? `${drillSummary.sessions} sesi · akurasi ${Math.round(drillSummary.accuracy)}% · ${Math.round(drillSummary.avgSeconds)} dtk/soal`
                  : 'Tiga sesi terbaru'}
              </CardDescription>
            </div>
            <BookOpenCheck className="h-5 w-5 text-muted-foreground" aria-hidden />
          </CardHeader>
          <CardContent>
            {recentDrills.length === 0 ? (
              <EmptyState icon={BookOpenCheck} title="Belum ada sesi drilling" description="Sesi yang dicatat di halaman Drilling akan tampil di sini." />
            ) : (
              <ul className="space-y-2 text-sm">
                {recentDrills.map((d) => {
                  const sec = secondsPerQuestion(d);
                  return (
                    <li key={d.id} className="flex justify-between gap-2">
                      <span>
                        {formatKey(d.date)} · {d.submateriId ? SUBMATERI.find((s) => s.id === d.submateriId)?.name ?? d.submateriId : `${d.category} campuran`}
                        {isFastSession(d) && <Badge variant="success" className="ml-2" title={`Rata-rata ≤ ${FAST_SECONDS_PER_QUESTION} detik per soal`}>Cepat</Badge>}
                      </span>
                      <span className="tabular-nums text-muted-foreground">{d.correctCount}/{d.totalQuestions} · {Math.round(accuracyOf(d) ?? 0)}%{sec !== null ? ` · ${Math.round(sec)} dtk` : ''}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Submateri terlemah</CardTitle>
              <CardDescription>Dari akurasi sesi satu submateri; dinilai setelah minimal 10 soal</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {weakest.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada submateri yang cukup data. Tiga dengan akurasi terendah akan muncul di sini setelah masing-masing punya minimal 10 soal.</p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-3">
                {weakest.map((w) => (
                  <li key={w.submateri.id} className="rounded-lg bg-muted px-4 py-3">
                    <p className="text-xs text-muted-foreground">{w.submateri.category}</p>
                    <p className="text-sm font-medium">{w.submateri.name}</p>
                    <p className="mt-1 text-lg font-semibold tabular-nums">{Math.round(w.accuracy)}%</p>
                    <p className="text-xs text-muted-foreground">{w.questions} soal</p>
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

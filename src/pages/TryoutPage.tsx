import { useMemo, useState } from 'react';
import { ClipboardList, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog, Modal } from '@/components/ui/dialog';
import { Field, Input, Select, Textarea, parseNum } from '@/components/ui/field';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { ScoreChart } from '@/components/common/ScoreChart';
import { useToast } from '@/components/common/Toast';
import { CAT_PACING } from '@/constants/schedule';
import { PACKAGE_SLOT_LABEL, PLANNED_EVALUATIONS } from '@/constants/baseline';
import { SKD } from '@/constants/config';
import { formatKey, getWeekInfo } from '@/services/dates';
import type { FieldErrors } from '@/services/drilling';
import { componentScore, componentStatus, latestFullTryout, passesComponent, sortTryouts, totalOf, verdict, type ComponentStatus } from '@/services/scoring';
import { filterTryouts, packageQuota } from '@/services/tryout';
import { useToday } from '@/hooks/useToday';
import { useAppState } from '@/store/AppState';
import { cn } from '@/lib/utils';
import type { Category, EvalType, PackageSlot, TryoutRecord, TryoutSource } from '@/types';

const CATS: Category[] = ['TWK', 'TIU', 'TKP'];
const EVAL_LABEL: Record<EvalType, string> = { TO_FULL: 'Tryout penuh (CAT)', SIMULASI_MANDIRI: 'Simulasi mandiri (TIU+TWK)', CAT_BKN: 'Simulasi CAT BKN' };
const SOURCE_LABEL: Record<TryoutSource, string> = { AL_FAIZ: 'Al Faiz', CAT_BKN: 'CAT BKN', LAINNYA: 'Lainnya' };
const STATUS: Record<ComponentStatus, { label: string; variant: 'default' | 'destructive' | 'warning' | 'success' }> = {
  kosong: { label: 'Belum ada skor', variant: 'default' },
  'di-bawah-ambang': { label: 'Di bawah ambang', variant: 'destructive' },
  'di-atas-ambang': { label: 'Di atas ambang', variant: 'warning' },
  'capai-target': { label: 'Capai target aman', variant: 'success' },
};

interface Draft { id?: string; title: string; evalType: EvalType; packageSlot: PackageSlot; source: TryoutSource; date: string; twk: string; tiu: string; tkp: string; notes: string }
const scoreCell = (score: number | null, c: Category) => (
  <td className={cn('px-3 py-2 text-right tabular-nums', passesComponent(score, c) === 'belum' && 'text-destructive')}>{score ?? '–'}</td>
);

export default function TryoutPage() {
  const { data, saveTryout, deleteTryout } = useAppState();
  const { notify } = useToast();
  const { key: todayKey, date: today } = useToday();
  const week = getWeekInfo(today).week;
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [toDelete, setToDelete] = useState<TryoutRecord | null>(null);

  const sorted = useMemo(() => sortTryouts(data.tryouts), [data.tryouts]);
  const shown = useMemo(() => filterTryouts(sorted, from, to), [sorted, from, to]);
  const latest = latestFullTryout(data.tryouts);
  const taken = new Set(data.tryouts.map((t) => t.packageSlot));
  const quota = packageQuota(data.tryouts, week);

  const openNew = () => { setDraft({ title: '', evalType: 'TO_FULL', packageSlot: 'OTHER', source: 'AL_FAIZ', date: todayKey, twk: '', tiu: '', tkp: '', notes: '' }); setErrors({}); };
  const openEdit = (t: TryoutRecord) => {
    setDraft({ id: t.id, title: t.title, evalType: t.evalType, packageSlot: t.packageSlot, source: t.source, date: t.date ?? '', twk: t.twkScore?.toString() ?? '', tiu: t.tiuScore?.toString() ?? '', tkp: t.tkpScore?.toString() ?? '', notes: t.notes ?? '' });
    setErrors({});
  };
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => draft && setDraft({ ...draft, [k]: v });

  const submit = () => {
    if (!draft) return;
    const res = saveTryout({
      title: draft.title, evalType: draft.evalType, packageSlot: draft.packageSlot, source: draft.source,
      date: draft.date || null, twkScore: parseNum(draft.twk), tiuScore: parseNum(draft.tiu), tkpScore: parseNum(draft.tkp), notes: draft.notes,
    }, draft.id);
    if (!res.ok) return setErrors(res.errors);
    notify('success', draft.id ? 'Hasil tryout diperbarui.' : 'Hasil tryout disimpan.');
    setDraft(null);
  };

  // Ringkasan per komponen: skor terakhir yang terisi dan skor terbaik.
  const summary = CATS.map((c) => {
    const withScore = sorted.filter((t) => componentScore(t, c) !== null);
    const last = withScore.length ? withScore[withScore.length - 1] : null;
    const lastScore = last ? componentScore(last, c) : null;
    const best = withScore.reduce<number | null>((m, t) => Math.max(m ?? -1, componentScore(t, c) ?? -1), null);
    return { c, lastScore, best, status: componentStatus(lastScore, c) };
  });

  return (
    <>
      <PageHeader
        title="Tryout"
        description="Riwayat evaluasi dan pencapaian tiap komponen menuju target zona aman."
        actions={<Button onClick={openNew}><Plus className="h-4 w-4" aria-hidden /> Catat hasil</Button>}
      />
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Pencapaian per komponen</CardTitle>
              <CardDescription>Setiap komponen harus memenuhi ambang batasnya masing-masing, bukan hanya total.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-3 sm:grid-cols-3">
              {summary.map(({ c, lastScore, best, status }) => (
                <li key={c} className="rounded-lg bg-muted px-4 py-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{c}</span>
                    <Badge variant={STATUS[status].variant}>{STATUS[status].label}</Badge>
                  </div>
                  <p className="mt-2 text-2xl font-semibold tabular-nums">{lastScore ?? '–'}<span className="text-sm font-normal text-muted-foreground"> / {SKD.components[c].max}</span></p>
                  <p className="text-xs text-muted-foreground">Ambang {SKD.components[c].passingGrade} · target {SKD.components[c].target}{best !== null ? ` · terbaik ${best}` : ''}</p>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm">
              Total terakhir lengkap: <span className="font-semibold tabular-nums">{latest ? totalOf(latest) : '–'}</span>
              <span className="text-muted-foreground"> · ambang {SKD.passingGradeTotal} · milestone {SKD.milestoneTotal} · target aman {SKD.safeTargetTotal}</span>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Tren total skor</CardTitle>
              <CardDescription>Hanya tryout dengan ketiga skor terisi. Garis putus-putus: ambang {SKD.passingGradeTotal}, milestone {SKD.milestoneTotal}, target {SKD.safeTargetTotal}</CardDescription>
            </div>
          </CardHeader>
          <CardContent><ScoreChart tryouts={sorted} /></CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Riwayat evaluasi</CardTitle></CardHeader>
          <CardContent>
            <div className="mb-4 grid max-w-md grid-cols-2 gap-3">
              <Field label="Dari tanggal"><Input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></Field>
              <Field label="Sampai tanggal"><Input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></Field>
            </div>
            {(from || to) && <Button className="mb-3" size="sm" variant="ghost" onClick={() => { setFrom(''); setTo(''); }}>Hapus filter</Button>}
            {data.tryouts.length === 0 ? (
              <EmptyState icon={ClipboardList} title="Belum ada hasil tryout" description="Tekan “Catat hasil” setelah menyelesaikan tryout atau simulasi." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[40rem] text-sm">
                  <thead className="text-left text-xs text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 font-medium">Evaluasi</th>
                      <th className="px-3 py-2 text-right font-medium">TWK</th>
                      <th className="px-3 py-2 text-right font-medium">TIU</th>
                      <th className="px-3 py-2 text-right font-medium">TKP</th>
                      <th className="px-3 py-2 text-right font-medium">Total</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                      <th className="px-3 py-2"><span className="sr-only">Aksi</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {[...shown].reverse().map((t) => {
                      const v = verdict(t);
                      return (
                        <tr key={t.id}>
                          <td className="px-3 py-2">
                            <p>{t.title}</p>
                            <p className="text-xs text-muted-foreground">{t.date ? formatKey(t.date) : 'Tanggal belum dicatat'} · {PACKAGE_SLOT_LABEL[t.packageSlot]} · {SOURCE_LABEL[t.source]}</p>
                            {t.notes && <p className="text-xs text-muted-foreground">{t.notes}</p>}
                          </td>
                          {scoreCell(t.twkScore, 'TWK')}
                          {scoreCell(t.tiuScore, 'TIU')}
                          {scoreCell(t.tkpScore, 'TKP')}
                          <td className="px-3 py-2 text-right font-semibold tabular-nums">{totalOf(t) ?? '–'}</td>
                          <td className="px-3 py-2">
                            <Badge variant={v === 'lulus' ? 'success' : v === 'belum' ? 'destructive' : 'default'}>
                              {v === 'lulus' ? 'Di atas ambang' : v === 'belum' ? 'Di bawah ambang' : 'Belum lengkap'}
                            </Badge>
                          </td>
                          <td className="px-3 py-2 text-right whitespace-nowrap">
                            <Button size="icon" variant="ghost" aria-label={`Ubah ${t.title}`} onClick={() => openEdit(t)}><Pencil className="h-4 w-4" /></Button>
                            <Button size="icon" variant="ghost" aria-label={`Hapus ${t.title}`} onClick={() => setToDelete(t)}><Trash2 className="h-4 w-4" /></Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <p className="mt-3 px-3 text-xs text-muted-foreground">Catatan tanpa tanggal (mis. baseline TO #1) selalu ditampilkan, termasuk saat filter periode aktif.</p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Kuota paket Al Faiz</CardTitle>
                <CardDescription>3 paket tryout; TO #2 dibuka Minggu 3, TO #3 Minggu 5</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-border">
                {quota.map((p) => (
                  <li key={p.slot} className="flex items-center justify-between gap-3 py-2.5">
                    <div>
                      <p className="text-sm">{p.title}</p>
                      <p className="text-xs text-muted-foreground">{p.detail}</p>
                    </div>
                    <Badge variant={p.status === 'terpakai' ? 'success' : p.status === 'siap' ? 'primary' : 'default'}>{p.status === 'terpakai' ? 'Terpakai' : p.status === 'siap' ? 'Siap pakai' : 'Terkunci'}</Badge>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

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

          <Card className="lg:col-span-2">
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
              <ul className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                {CAT_PACING.map((p) => (
                  <li key={p.label} className="flex justify-between gap-2"><span>{p.label}</span><span className="tabular-nums text-muted-foreground">{p.minutes} menit</span></li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>

      <Modal open={draft !== null} title={draft?.id ? 'Ubah hasil tryout' : 'Catat hasil tryout'} onClose={() => setDraft(null)}>
        {draft && (
          <div className="space-y-4">
            <Field label="Nama / nomor tryout" error={errors.title}>
              <Input invalid={!!errors.title} maxLength={80} placeholder="mis. TO #2 Al Faiz" value={draft.title} onChange={(e) => set('title', e.target.value)} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Jenis">
                <Select value={draft.evalType} onChange={(e) => set('evalType', e.target.value as EvalType)}>
                  {(Object.keys(EVAL_LABEL) as EvalType[]).map((k) => <option key={k} value={k}>{EVAL_LABEL[k]}</option>)}
                </Select>
              </Field>
              <Field label="Slot / paket">
                <Select value={draft.packageSlot} onChange={(e) => set('packageSlot', e.target.value as PackageSlot)}>
                  {(Object.keys(PACKAGE_SLOT_LABEL) as PackageSlot[]).map((k) => <option key={k} value={k}>{PACKAGE_SLOT_LABEL[k]}</option>)}
                </Select>
              </Field>
              <Field label="Sumber">
                <Select value={draft.source} onChange={(e) => set('source', e.target.value as TryoutSource)}>
                  {(Object.keys(SOURCE_LABEL) as TryoutSource[]).map((k) => <option key={k} value={k}>{SOURCE_LABEL[k]}</option>)}
                </Select>
              </Field>
              <Field label="Tanggal pelaksanaan" error={errors.date} hint="Boleh dikosongkan.">
                <Input type="date" invalid={!!errors.date} max={todayKey} value={draft.date} onChange={(e) => set('date', e.target.value)} />
              </Field>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Field label={`TWK (maks ${SKD.components.TWK.max})`} error={errors.twkScore}><Input type="number" inputMode="numeric" min={0} max={SKD.components.TWK.max} invalid={!!errors.twkScore} value={draft.twk} onChange={(e) => set('twk', e.target.value)} /></Field>
              <Field label={`TIU (maks ${SKD.components.TIU.max})`} error={errors.tiuScore}><Input type="number" inputMode="numeric" min={0} max={SKD.components.TIU.max} invalid={!!errors.tiuScore} value={draft.tiu} onChange={(e) => set('tiu', e.target.value)} /></Field>
              <Field label={`TKP (maks ${SKD.components.TKP.max})`} error={errors.tkpScore}><Input type="number" inputMode="numeric" min={0} max={SKD.components.TKP.max} invalid={!!errors.tkpScore} value={draft.tkp} onChange={(e) => set('tkp', e.target.value)} /></Field>
            </div>
            <p className="text-sm text-muted-foreground">
              Total: <span className="font-semibold tabular-nums text-foreground">{draft.twk !== '' && draft.tiu !== '' && draft.tkp !== '' && [draft.twk, draft.tiu, draft.tkp].every((x) => Number.isFinite(Number(x))) ? Number(draft.twk) + Number(draft.tiu) + Number(draft.tkp) : '–'}</span> (dihitung bila ketiga skor terisi)
            </p>
            <Field label="Catatan pengerjaan (opsional)"><Textarea value={draft.notes} onChange={(e) => set('notes', e.target.value)} /></Field>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setDraft(null)}>Batal</Button>
              <Button onClick={submit}>Simpan</Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        title="Hapus hasil tryout?"
        description={`"${toDelete?.title ?? ''}" akan dihapus dari riwayat dan grafik. Tindakan ini tidak dapat dibatalkan.`}
        onCancel={() => setToDelete(null)}
        onConfirm={() => { if (toDelete) { deleteTryout(toDelete.id); notify('success', 'Hasil tryout dihapus.'); } setToDelete(null); }}
      />
    </>
  );
}

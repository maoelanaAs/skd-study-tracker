import { useMemo, useState } from 'react';
import { BookOpenCheck, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog, Modal } from '@/components/ui/dialog';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { Progress } from '@/components/ui/progress';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { useToast } from '@/components/common/Toast';
import { CATEGORY_LABEL } from '@/constants/config';
import { SUBMATERI } from '@/constants/submateri';
import { formatKey } from '@/services/dates';
import {
  accuracyOf, EMPTY_FILTERS, FAST_SECONDS_PER_QUESTION, filterDrillings, isFastSession, MIN_QUESTIONS_FOR_MASTERY,
  secondsPerQuestion, summarize, type DrillingFilters, type FieldErrors,
} from '@/services/drilling';
import { computeMastery } from '@/services/mastery';
import { useToday } from '@/hooks/useToday';
import { useAppState } from '@/store/AppState';
import type { Category, DrillingSession } from '@/types';

const CATEGORIES: Category[] = ['TWK', 'TIU', 'TKP'];
const BAR: Record<Category, string> = { TWK: 'bg-twk', TIU: 'bg-tiu', TKP: 'bg-tkp' };
const num = (s: string) => (s.trim() === '' ? 0 : Number(s));
const subName = (id: string | null, cat: Category) => (id ? SUBMATERI.find((s) => s.id === id)?.name ?? id : `${cat} · campuran`);

interface Draft { id?: string; date: string; category: Category; submateriId: string; total: string; correct: string; wrong: string; blank: string; minutes: string; notes: string }

export default function DrillingPage() {
  const { data, saveDrilling, deleteDrilling } = useAppState();
  const { notify } = useToast();
  const { key: todayKey } = useToday();
  const [filters, setFilters] = useState<DrillingFilters>(EMPTY_FILTERS);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [toDelete, setToDelete] = useState<DrillingSession | null>(null);

  const list = useMemo(() => filterDrillings(data.drillings, filters), [data.drillings, filters]);
  const sum = useMemo(() => summarize(list), [list]);
  const mastery = useMemo(() => computeMastery(data.drillings), [data.drillings]);
  const filtering = filters.category !== 'ALL' || filters.submateriId !== 'ALL' || !!filters.from || !!filters.to;

  const openNew = () => { setDraft({ date: todayKey, category: 'TIU', submateriId: '', total: '', correct: '', wrong: '', blank: '', minutes: '', notes: '' }); setErrors({}); };
  const openEdit = (s: DrillingSession) => {
    setDraft({ id: s.id, date: s.date, category: s.category, submateriId: s.submateriId ?? '', total: String(s.totalQuestions), correct: String(s.correctCount), wrong: String(s.wrongCount), blank: String(s.blankCount), minutes: String(s.durationMinutes), notes: s.notes ?? '' });
    setErrors({});
  };

  const submit = () => {
    if (!draft) return;
    const res = saveDrilling({
      date: draft.date, category: draft.category, submateriId: draft.submateriId || null,
      totalQuestions: num(draft.total), correctCount: num(draft.correct), wrongCount: num(draft.wrong), blankCount: num(draft.blank),
      durationMinutes: num(draft.minutes), notes: draft.notes,
    }, draft.id);
    if (!res.ok) return setErrors(res.errors);
    notify('success', draft.id ? 'Sesi drilling diperbarui.' : 'Sesi drilling disimpan.');
    setDraft(null);
  };

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => draft && setDraft({ ...draft, [k]: v });
  const draftSubs = draft ? SUBMATERI.filter((s) => s.category === draft.category) : [];
  const filterSubs = SUBMATERI.filter((s) => filters.category === 'ALL' || s.category === filters.category);

  return (
    <>
      <PageHeader
        title="Drilling"
        description="Catat sesi latihan; akurasi, kecepatan, dan penguasaan submateri dihitung otomatis."
        actions={<Button onClick={openNew}><Plus className="h-4 w-4" aria-hidden /> Catat sesi</Button>}
      />

      <Card className="mb-4">
        <CardHeader>
          <div>
            <CardTitle>Riwayat sesi</CardTitle>
            <CardDescription>
              {sum.sessions === 0 ? 'Belum ada sesi' : `${sum.sessions} sesi · ${sum.questions} soal · akurasi ${Math.round(sum.accuracy ?? 0)}% · rata-rata ${Math.round(sum.avgSeconds ?? 0)} detik/soal${filtering ? ' (terfilter)' : ''}`}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Field label="Subtes">
              <Select value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value as Category | 'ALL', submateriId: 'ALL' })}>
                <option value="ALL">Semua</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label="Submateri" className="lg:col-span-2">
              <Select value={filters.submateriId} onChange={(e) => setFilters({ ...filters, submateriId: e.target.value })}>
                <option value="ALL">Semua</option>
                {filterSubs.map((s) => <option key={s.id} value={s.id}>{s.category} · {s.name}</option>)}
              </Select>
            </Field>
            <Field label="Dari tanggal"><Input type="date" value={filters.from} max={filters.to || undefined} onChange={(e) => setFilters({ ...filters, from: e.target.value })} /></Field>
            <Field label="Sampai tanggal"><Input type="date" value={filters.to} min={filters.from || undefined} onChange={(e) => setFilters({ ...filters, to: e.target.value })} /></Field>
          </div>
          {filtering && <Button className="mb-3" size="sm" variant="ghost" onClick={() => setFilters(EMPTY_FILTERS)}>Hapus filter</Button>}

          {data.drillings.length === 0 ? (
            <EmptyState icon={BookOpenCheck} title="Belum ada sesi drilling" description="Tekan “Catat sesi” setelah selesai berlatih di Al Faiz atau simulasi CAT." />
          ) : list.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Tidak ada sesi yang cocok dengan filter.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="px-2 py-2 font-medium">Tanggal</th>
                    <th className="px-2 py-2 font-medium">Materi</th>
                    <th className="px-2 py-2 text-right font-medium">Benar/Soal</th>
                    <th className="px-2 py-2 text-right font-medium">Akurasi</th>
                    <th className="px-2 py-2 text-right font-medium">Dtk/soal</th>
                    <th className="px-2 py-2"><span className="sr-only">Aksi</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {list.map((s) => {
                    const sec = secondsPerQuestion(s);
                    return (
                      <tr key={s.id}>
                        <td className="px-2 py-2 whitespace-nowrap">{formatKey(s.date)}</td>
                        <td className="px-2 py-2">
                          {subName(s.submateriId, s.category)}
                          {s.notes && <p className="text-xs text-muted-foreground">{s.notes}</p>}
                        </td>
                        <td className="px-2 py-2 text-right tabular-nums">{s.correctCount}/{s.totalQuestions}<span className="block text-xs text-muted-foreground">{s.wrongCount} salah · {s.blankCount} kosong</span></td>
                        <td className="px-2 py-2 text-right tabular-nums">{Math.round(accuracyOf(s) ?? 0)}%</td>
                        <td className="px-2 py-2 text-right tabular-nums">
                          {sec !== null ? Math.round(sec) : '–'}
                          {isFastSession(s) && <Badge variant="success" className="ml-1.5" title={`≤ ${FAST_SECONDS_PER_QUESTION} detik per soal`}>Cepat</Badge>}
                          <span className="block text-xs text-muted-foreground">{s.durationMinutes} menit</span>
                        </td>
                        <td className="px-2 py-2 text-right whitespace-nowrap">
                          <Button size="icon" variant="ghost" aria-label="Ubah sesi" onClick={() => openEdit(s)}><Pencil className="h-4 w-4" /></Button>
                          <Button size="icon" variant="ghost" aria-label="Hapus sesi" onClick={() => setToDelete(s)}><Trash2 className="h-4 w-4" /></Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <h2 className="mb-1 text-base font-semibold">Penguasaan 21 submateri</h2>
      <p className="mb-3 text-sm text-muted-foreground">Dihitung hanya dari sesi dengan satu submateri. Submateri dinilai setelah terkumpul minimal {MIN_QUESTIONS_FOR_MASTERY} soal; sebelum itu statusnya “kurang data”, bukan 0%.</p>
      <div className="space-y-4">
        {CATEGORIES.map((c) => {
          const rows = mastery.filter((r) => r.submateri.category === c);
          return (
            <Card key={c}>
              <CardHeader>
                <div>
                  <CardTitle>{c} · {CATEGORY_LABEL[c]}</CardTitle>
                  <CardDescription>{rows.length} submateri</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="divide-y divide-border">
                  {rows.map((r) => (
                    <li key={r.submateri.id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 py-2.5">
                      <div className="min-w-0">
                        <p className="text-sm">{r.submateri.name}</p>
                        {r.submateri.group && <p className="text-xs text-muted-foreground">{r.submateri.group}</p>}
                      </div>
                      <p className="text-sm tabular-nums text-muted-foreground">
                        {r.status === 'belum-ada' && 'Belum ada data'}
                        {r.status === 'kurang-data' && `Kurang data · ${r.questions}/${MIN_QUESTIONS_FOR_MASTERY} soal`}
                        {r.status === 'dinilai' && r.accuracy !== null && `${Math.round(r.accuracy)}% · ${r.correct}/${r.questions}${r.avgSeconds !== null ? ` · ${Math.round(r.avgSeconds)} dtk/soal` : ''}`}
                      </p>
                      <Progress className="col-span-2 h-1.5" value={r.accuracy ?? 0} barClassName={BAR[c]} label={`Akurasi ${r.submateri.name}`} />
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Modal open={draft !== null} title={draft?.id ? 'Ubah sesi drilling' : 'Catat sesi drilling'} onClose={() => setDraft(null)}>
        {draft && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Tanggal" error={errors.date}>
                <Input type="date" invalid={!!errors.date} max={todayKey} value={draft.date} onChange={(e) => set('date', e.target.value)} />
              </Field>
              <Field label="Subtes">
                <Select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value as Category, submateriId: '' })}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </Select>
              </Field>
            </div>
            <Field label="Submateri" error={errors.submateriId} hint="Pilih “Campuran” bila sesi mencakup beberapa submateri; hasilnya tidak dibagi ke penguasaan submateri.">
              <Select invalid={!!errors.submateriId} value={draft.submateriId} onChange={(e) => set('submateriId', e.target.value)}>
                <option value="">Campuran (beberapa submateri)</option>
                {draftSubs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Jumlah soal" error={errors.totalQuestions}><Input type="number" inputMode="numeric" min={1} invalid={!!errors.totalQuestions} value={draft.total} onChange={(e) => set('total', e.target.value)} /></Field>
              <Field label="Durasi (menit)" error={errors.durationMinutes}><Input type="number" inputMode="numeric" min={1} invalid={!!errors.durationMinutes} value={draft.minutes} onChange={(e) => set('minutes', e.target.value)} /></Field>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Benar" error={errors.correctCount}><Input type="number" inputMode="numeric" min={0} invalid={!!errors.correctCount} value={draft.correct} onChange={(e) => set('correct', e.target.value)} /></Field>
              <Field label="Salah" error={errors.wrongCount}><Input type="number" inputMode="numeric" min={0} invalid={!!errors.wrongCount} value={draft.wrong} onChange={(e) => set('wrong', e.target.value)} /></Field>
              <Field label="Kosong" error={errors.blankCount}><Input type="number" inputMode="numeric" min={0} invalid={!!errors.blankCount} value={draft.blank} onChange={(e) => set('blank', e.target.value)} /></Field>
            </div>
            <Field label="Catatan (opsional)"><Textarea value={draft.notes} onChange={(e) => set('notes', e.target.value)} /></Field>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setDraft(null)}>Batal</Button>
              <Button onClick={submit}>Simpan</Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        title="Hapus sesi drilling?"
        description={toDelete ? `Sesi ${formatKey(toDelete.date)} (${subName(toDelete.submateriId, toDelete.category)}, ${toDelete.correctCount}/${toDelete.totalQuestions}) akan dihapus dan statistik dihitung ulang.` : ''}
        onCancel={() => setToDelete(null)}
        onConfirm={() => { if (toDelete) { deleteDrilling(toDelete.id); notify('success', 'Sesi dihapus.'); } setToDelete(null); }}
      />
    </>
  );
}

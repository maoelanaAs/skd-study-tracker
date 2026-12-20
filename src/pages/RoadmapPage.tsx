import { useState } from 'react';
import { Check, ChevronDown, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog, Modal } from '@/components/ui/dialog';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { Progress } from '@/components/ui/progress';
import { PageHeader } from '@/components/common/PageHeader';
import { useToast } from '@/components/common/Toast';
import { PROGRAM } from '@/constants/config';
import { WEEK_FOCUS } from '@/constants/roadmap';
import { addDays, formatShort, getWeekInfo, parseKey } from '@/services/dates';
import type { FieldErrors } from '@/services/drilling';
import { useToday } from '@/hooks/useToday';
import { cn } from '@/lib/utils';
import { useAppState } from '@/store/AppState';
import type { RoadmapTask, WeeklyCategory } from '@/types';

const CATEGORY_LABEL: Record<WeeklyCategory, string> = {
  DRILLING: 'Drilling', TO: 'Tryout', ADMIN: 'Administrasi', REVIEW: 'Review', SLEEP: 'Tidur',
};
const WEEKS = [0, 1, 2, 3, 4, 5, 6];

function rangeLabel(week: number) {
  if (week === 0) return 'Sampai 20 Des 2026';
  const start = addDays(parseKey(PROGRAM.start), (week - 1) * 7);
  const end = week === 6 ? parseKey(PROGRAM.end) : addDays(start, 6);
  return `${formatShort(start)} – ${formatShort(end)}`;
}

interface Draft { id?: string; title: string; week: string; category: WeeklyCategory; note: string }
const blank = (week = 1): Draft => ({ title: '', week: String(week), category: 'DRILLING', note: '' });

export default function RoadmapPage() {
  const { data, toggleTask, saveTask, deleteTask } = useAppState();
  const { notify } = useToast();
  const { date: today } = useToday();
  const current = getWeekInfo(today).week;
  const [open, setOpen] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [toDelete, setToDelete] = useState<RoadmapTask | null>(null);

  const total = data.tasks.length;
  const done = data.tasks.filter((t) => t.done).length;

  const submit = () => {
    if (!draft) return;
    const res = saveTask({ title: draft.title, week: Number(draft.week), category: draft.category, note: draft.note }, draft.id);
    if (!res.ok) return setErrors(res.errors);
    notify('success', draft.id ? 'Tugas diperbarui.' : 'Tugas ditambahkan.');
    setDraft(null);
    setErrors({});
  };

  return (
    <>
      <PageHeader
        title="Roadmap Belajar"
        description="Persiapan awal dan enam pekan menuju periode SKD. Centang, ubah, tambah, atau hapus tugas."
        actions={<Button onClick={() => { setDraft(blank(Math.min(Math.max(current, 0), 6))); setErrors({}); }}><Plus className="h-4 w-4" aria-hidden /> Tambah tugas</Button>}
      />

      <Card className="mb-4">
        <CardContent className="pt-5">
          <div className="mb-2 flex items-baseline justify-between text-sm">
            <span className="font-medium">Progres keseluruhan</span>
            <span className="tabular-nums text-muted-foreground">{done}/{total} tugas · {total ? Math.round((done / total) * 100) : 0}%</span>
          </div>
          <Progress value={total ? (done / total) * 100 : 0} label="Progres roadmap keseluruhan" />
        </CardContent>
      </Card>

      <div className="space-y-4">
        {WEEKS.map((w) => {
          const tasks = data.tasks.filter((t) => t.week === w);
          const wd = tasks.filter((t) => t.done).length;
          return (
            <Card key={w} className={cn(w === current && 'border-primary/50')}>
              <CardHeader>
                <div>
                  <CardTitle>{WEEK_FOCUS[w]}</CardTitle>
                  <CardDescription>{rangeLabel(w)}</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  {w === current && <Badge variant="primary">Sedang berjalan</Badge>}
                  <span className="text-sm tabular-nums text-muted-foreground">{wd}/{tasks.length}</span>
                </div>
              </CardHeader>
              <CardContent>
                <Progress value={tasks.length ? (wd / tasks.length) * 100 : 0} className="mb-3" label={`Progres ${WEEK_FOCUS[w]}`} />
                {tasks.length === 0 && <p className="px-2 text-sm text-muted-foreground">Belum ada tugas pada pekan ini.</p>}
                <ul className="space-y-1">
                  {tasks.map((t) => (
                    <li key={t.id} className="rounded-md hover:bg-muted/60">
                      <div className="flex items-start gap-3 px-2 py-2">
                        <button type="button" role="checkbox" aria-checked={t.done} aria-label={`Tandai selesai: ${t.title}`} onClick={() => toggleTask(t.id)}
                          className={cn('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border', t.done ? 'border-primary bg-primary text-primary-foreground' : 'border-border')}>
                          {t.done && <Check className="h-3.5 w-3.5" aria-hidden />}
                        </button>
                        <button type="button" aria-expanded={open === t.id} onClick={() => setOpen(open === t.id ? null : t.id)} className="min-w-0 flex-1 text-left">
                          <span className={cn('block text-sm', t.done && 'text-muted-foreground line-through')}>{t.title}</span>
                          {t.note && <span className="block text-xs text-muted-foreground">{t.note}</span>}
                        </button>
                        {t.inferred && <Badge variant="warning" title="Penempatan pekan adalah inferensi dari urutan slot SKPL, bukan ketentuan eksplisit.">Inferensi</Badge>}
                        <Badge className="shrink-0">{CATEGORY_LABEL[t.category]}</Badge>
                        <ChevronDown className={cn('mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform', open === t.id && 'rotate-180')} aria-hidden />
                      </div>
                      {open === t.id && (
                        <div className="border-t border-border px-2 py-3 pl-10 text-sm">
                          <dl className="grid gap-1 text-muted-foreground sm:grid-cols-2">
                            <div><dt className="inline">Sumber: </dt><dd className="inline text-foreground">{t.origin === 'seed' ? 'Bawaan SKPL' : 'Tugas Anda'}</dd></div>
                            <div><dt className="inline">Status: </dt><dd className="inline text-foreground">{t.done ? 'Selesai' : 'Belum selesai'}</dd></div>
                            {t.completedAt && <div><dt className="inline">Selesai pada: </dt><dd className="inline text-foreground">{new Date(t.completedAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' })} WIB</dd></div>}
                          </dl>
                          {t.inferred && <p className="mt-2 text-xs text-warning">Penempatan pekan untuk tugas ini adalah inferensi dari urutan slot di SKPL.</p>}
                          <div className="mt-3 flex gap-2">
                            <Button size="sm" variant="secondary" onClick={() => { setDraft({ id: t.id, title: t.title, week: String(t.week), category: t.category, note: t.note ?? '' }); setErrors({}); }}><Pencil className="h-3.5 w-3.5" aria-hidden /> Ubah</Button>
                            <Button size="sm" variant="outline" onClick={() => setToDelete(t)}><Trash2 className="h-3.5 w-3.5" aria-hidden /> Hapus</Button>
                          </div>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Modal open={draft !== null} title={draft?.id ? 'Ubah tugas' : 'Tambah tugas'} onClose={() => setDraft(null)}>
        {draft && (
          <div className="space-y-4">
            <Field label="Judul tugas" error={errors.title}>
              <Input invalid={!!errors.title} value={draft.title} maxLength={120} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Pekan" error={errors.week}>
                <Select value={draft.week} onChange={(e) => setDraft({ ...draft, week: e.target.value })}>
                  {WEEKS.map((w) => <option key={w} value={w}>{WEEK_FOCUS[w]}</option>)}
                </Select>
              </Field>
              <Field label="Kategori">
                <Select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value as WeeklyCategory })}>
                  {(Object.keys(CATEGORY_LABEL) as WeeklyCategory[]).map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
                </Select>
              </Field>
            </div>
            <Field label="Catatan (opsional)">
              <Textarea value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setDraft(null)}>Batal</Button>
              <Button onClick={submit}>Simpan</Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        title="Hapus tugas?"
        description={`"${toDelete?.title ?? ''}" akan dihapus dari roadmap. Tindakan ini tidak dapat dibatalkan (tugas bawaan dapat dipulihkan lewat Pengaturan → Kembalikan data awal).`}
        onCancel={() => setToDelete(null)}
        onConfirm={() => { if (toDelete) { deleteTask(toDelete.id); notify('success', 'Tugas dihapus.'); } setToDelete(null); }}
      />
    </>
  );
}

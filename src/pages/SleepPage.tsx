import { useMemo, useState } from 'react';
import { MoonStar, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog, Modal } from '@/components/ui/dialog';
import { Field, Input, Textarea } from '@/components/ui/field';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { useToast } from '@/components/common/Toast';
import { SLEEP_MIN_HOURS, SLEEP_TARGETS, WEEKEND_WAKE_LIMIT } from '@/constants/sleep';
import { addDays, formatKey, getWeekInfo, parseKey, toKey } from '@/services/dates';
import type { FieldErrors } from '@/services/drilling';
import { evaluateSleep, formatDuration, sortSleeps, weeklySleepStats } from '@/services/sleep';
import { useToday } from '@/hooks/useToday';
import { useAppState } from '@/store/AppState';
import type { SleepLog } from '@/types';

interface Draft { id?: string; date: string; sleepTime: string; wakeTime: string; notes: string }

export default function SleepPage() {
  const { data, saveSleep, deleteSleep } = useAppState();
  const { notify } = useToast();
  const { key: todayKey, date: today } = useToday();
  const week = getWeekInfo(today).week;
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [toDelete, setToDelete] = useState<SleepLog | null>(null);

  const logs = useMemo(() => sortSleeps(data.sleeps), [data.sleeps]);
  const stats = useMemo(() => weeklySleepStats(data.sleeps), [data.sleeps]);
  const statOf = (w: number) => stats.find((s) => s.week === w);

  const openNew = () => { setDraft({ date: toKey(addDays(parseKey(todayKey), -1)), sleepTime: '', wakeTime: '', notes: '' }); setErrors({}); };
  const openEdit = (s: SleepLog) => { setDraft({ id: s.id, date: s.date, sleepTime: s.sleepTime, wakeTime: s.wakeTime, notes: s.notes ?? '' }); setErrors({}); };
  const submit = () => {
    if (!draft) return;
    const res = saveSleep({ date: draft.date, sleepTime: draft.sleepTime, wakeTime: draft.wakeTime, notes: draft.notes }, draft.id);
    if (!res.ok) return setErrors(res.errors);
    notify('success', draft.id ? 'Catatan tidur diperbarui.' : 'Catatan tidur disimpan.');
    setDraft(null);
  };
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => draft && setDraft({ ...draft, [k]: v });

  return (
    <>
      <PageHeader
        title="Pelacakan Tidur"
        description="Jam tidur diperbaiki bertahap selama enam pekan. Malam tanpa catatan tidak dihitung sebagai nol."
        actions={<Button onClick={openNew}><Plus className="h-4 w-4" aria-hidden /> Catat tidur</Button>}
      />
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Target dan rata-rata mingguan</CardTitle>
              <CardDescription>Durasi minimal {SLEEP_MIN_HOURS} jam · bangun akhir pekan {WEEKEND_WAKE_LIMIT}</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[32rem] text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr>
                  <th className="py-2 font-medium">Pekan</th>
                  <th className="py-2 font-medium">Target tidur</th>
                  <th className="py-2 text-right font-medium">Malam tercatat</th>
                  <th className="py-2 text-right font-medium">Rata-rata durasi</th>
                  <th className="py-2 text-right font-medium">Sesuai target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border tabular-nums">
                {stats.some((s) => s.week === 0) && (
                  <tr>
                    <td className="py-2.5">Persiapan Awal{week === 0 && <Badge variant="primary" className="ml-2">Pekan ini</Badge>}</td>
                    <td className="py-2.5 text-muted-foreground">Belum ada target</td>
                    <td className="py-2.5 text-right">{statOf(0)!.nights}</td>
                    <td className="py-2.5 text-right">{formatDuration(statOf(0)!.avgMinutes)}</td>
                    <td className="py-2.5 text-right text-muted-foreground">–</td>
                  </tr>
                )}
                {SLEEP_TARGETS.map((t) => {
                  const s = statOf(t.week);
                  return (
                    <tr key={t.week}>
                      <td className="py-2.5">{t.label}{t.week === week && <Badge variant="primary" className="ml-2">Pekan ini</Badge>}</td>
                      <td className="py-2.5 font-medium">{t.bedtime}</td>
                      <td className="py-2.5 text-right">{s ? s.nights : '–'}</td>
                      <td className="py-2.5 text-right">{s ? formatDuration(s.avgMinutes) : '–'}</td>
                      <td className="py-2.5 text-right">{s ? `${s.onTarget}/${s.targetNights}` : '–'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Riwayat tidur</CardTitle>
              <CardDescription>Tanggal = malam mulai tidur (WIB). Terbaru lebih dulu.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {logs.length === 0 ? (
              <EmptyState icon={MoonStar} title="Belum ada catatan tidur" description="Tekan “Catat tidur” untuk memasukkan jam tidur dan bangun." />
            ) : (
              <ul className="divide-y divide-border text-sm">
                {logs.map((s) => {
                  const ev = evaluateSleep(s);
                  return (
                    <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                      <div>
                        <p>{formatKey(s.date)} · {s.sleepTime}–{s.wakeTime}{ev && <span className="ml-2 font-medium tabular-nums">{formatDuration(ev.minutes)}</span>}</p>
                        {s.notes && <p className="text-xs text-muted-foreground">{s.notes}</p>}
                        {ev && (
                          <div className="mt-1 flex flex-wrap gap-1.5">
                            {ev.bedtimeOnTarget === null ? <Badge>Tanpa target jam tidur</Badge> : <Badge variant={ev.bedtimeOnTarget ? 'success' : 'warning'}>{ev.bedtimeOnTarget ? 'Jam tidur sesuai target' : 'Jam tidur melewati target'}</Badge>}
                            <Badge variant={ev.durationOk ? 'success' : 'warning'}>{ev.durationOk ? `≥ ${SLEEP_MIN_HOURS} jam` : `< ${SLEEP_MIN_HOURS} jam`}</Badge>
                            {ev.weekendWakeOk !== null && <Badge variant={ev.weekendWakeOk ? 'success' : 'warning'}>{ev.weekendWakeOk ? 'Bangun akhir pekan sesuai' : `Bangun melewati ${WEEKEND_WAKE_LIMIT}`}</Badge>}
                          </div>
                        )}
                      </div>
                      <div className="whitespace-nowrap">
                        <Button size="icon" variant="ghost" aria-label="Ubah catatan tidur" onClick={() => openEdit(s)}><Pencil className="h-4 w-4" /></Button>
                        <Button size="icon" variant="ghost" aria-label="Hapus catatan tidur" onClick={() => setToDelete(s)}><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Modal open={draft !== null} title={draft?.id ? 'Ubah catatan tidur' : 'Catat tidur'} onClose={() => setDraft(null)}>
        {draft && (
          <div className="space-y-4">
            <Field label="Malam tanggal" error={errors.date} hint="Tanggal saat Anda mulai tidur.">
              <Input type="date" invalid={!!errors.date} max={todayKey} value={draft.date} onChange={(e) => set('date', e.target.value)} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Waktu tidur" error={errors.sleepTime}><Input type="time" invalid={!!errors.sleepTime} value={draft.sleepTime} onChange={(e) => set('sleepTime', e.target.value)} /></Field>
              <Field label="Waktu bangun" error={errors.wakeTime}><Input type="time" invalid={!!errors.wakeTime} value={draft.wakeTime} onChange={(e) => set('wakeTime', e.target.value)} /></Field>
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
        title="Hapus catatan tidur?"
        description={toDelete ? `Catatan malam ${formatKey(toDelete.date)} (${toDelete.sleepTime}–${toDelete.wakeTime}) akan dihapus.` : ''}
        onCancel={() => setToDelete(null)}
        onConfirm={() => { if (toDelete) { deleteSleep(toDelete.id); notify('success', 'Catatan tidur dihapus.'); } setToDelete(null); }}
      />
    </>
  );
}

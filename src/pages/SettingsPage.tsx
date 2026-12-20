import { useRef, useState } from 'react';
import { CheckCircle2, Download, RefreshCw, Upload, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/dialog';
import { PageHeader } from '@/components/common/PageHeader';
import { useToast } from '@/components/common/Toast';
import { PROGRAM, SKD } from '@/constants/config';
import { parseBackup, type ParseResult } from '@/services/backup';
import { nowIso } from '@/services/ids';
import { countRows } from '@/services/schema';
import { validateConfig } from '@/services/scoring';
import { useAppState } from '@/store/AppState';

const STATUS_TEXT = {
  ready: 'Penyimpanan siap (migrasi sudah selesai sebelumnya).',
  migrated: 'Data Fase 1 dari localStorage berhasil dimigrasi dan diverifikasi.',
  fresh: 'Penyimpanan baru dibuat dengan data awal.',
  failed: 'Migrasi/penyimpanan gagal. Aplikasi memakai salinan sementara.',
  unavailable: 'IndexedDB tidak tersedia. Data hanya tersimpan selama halaman terbuka.',
} as const;

type Pending = Extract<ParseResult, { ok: true }>;

export default function SettingsPage() {
  const { exportBackup, applySnapshot, resetAll, retryStorage, report, storageKind } = useAppState();
  const { notify } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [busy, setBusy] = useState(false);
  const checks = validateConfig();

  const download = () => {
    const blob = new Blob([exportBackup()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skd-tracker-backup-${new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' })}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const res = parseBackup(await file.text(), nowIso());
    if (fileRef.current) fileRef.current.value = '';
    if (!res.ok) return setMessage({ ok: false, text: res.message });
    setMessage(null);
    setPending(res);
  };

  const confirmImport = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      await applySnapshot(pending.snapshot);
      setMessage({ ok: true, text: `Cadangan (format v${pending.source === 'v1' ? '1' : '2'}) dipulihkan.${pending.warnings.length ? ` ${pending.warnings.join(' ')}` : ''}` });
      notify('success', 'Cadangan dipulihkan.');
    } catch {
      setMessage({ ok: false, text: 'Gagal menulis cadangan ke penyimpanan lokal. Data sebelumnya tidak diubah.' });
    } finally {
      setBusy(false);
      setPending(null);
    }
  };

  const retry = async () => {
    setBusy(true);
    await retryStorage();
    setBusy(false);
  };

  return (
    <>
      <PageHeader title="Pengaturan" description="Penyimpanan data, cadangan, dan pemeriksaan angka terhadap Kepmen PANRB 674/2026." />
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Penyimpanan data</CardTitle>
              <CardDescription>{storageKind === 'dexie' ? 'IndexedDB (Dexie) · database skd2026' : 'Memori sementara (tidak permanen)'}</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <p className="flex items-start gap-2 text-sm">
              {report.status === 'failed' || report.status === 'unavailable' ? <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />}
              <span>{STATUS_TEXT[report.status]}{report.message ? ` ${report.message}` : ''}</span>
            </p>
            {report.counts && <p className="mt-2 text-xs text-muted-foreground tabular-nums">Dimigrasi/disemai: {Object.entries(report.counts).map(([k, v]) => `${k} ${v}`).join(' · ')}</p>}
            {report.legacyRetained && <p className="mt-2 text-xs text-muted-foreground">Data lama di localStorage (kunci skd2026:data:v1) tidak dihapus oleh aplikasi dan tetap menjadi cadangan.</p>}
            {(report.status === 'failed' || report.status === 'unavailable') && (
              <Button className="mt-3" variant="secondary" disabled={busy} onClick={retry}><RefreshCw className="h-4 w-4" aria-hidden /> Coba lagi</Button>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Target dan ambang batas</CardTitle>
              <CardDescription>{PROGRAM.target} · SKD 2–21 Februari 2027 · {SKD.durationMinutes} menit · {SKD.totalQuestions} soal</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr>
                  <th className="py-2 font-medium">Komponen</th>
                  <th className="py-2 text-right font-medium">Soal</th>
                  <th className="py-2 text-right font-medium">Maks</th>
                  <th className="py-2 text-right font-medium">Ambang</th>
                  <th className="py-2 text-right font-medium">Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border tabular-nums">
                {(['TWK', 'TIU', 'TKP'] as const).map((c) => (
                  <tr key={c}>
                    <td className="py-2">{c}</td>
                    <td className="py-2 text-right">{SKD.components[c].questions}</td>
                    <td className="py-2 text-right">{SKD.components[c].max}</td>
                    <td className="py-2 text-right">{SKD.components[c].passingGrade}</td>
                    <td className="py-2 text-right">{SKD.components[c].target}</td>
                  </tr>
                ))}
                <tr className="font-semibold">
                  <td className="py-2">Total</td>
                  <td className="py-2 text-right">{SKD.totalQuestions}</td>
                  <td className="py-2 text-right">{SKD.maxTotal}</td>
                  <td className="py-2 text-right">{SKD.passingGradeTotal}</td>
                  <td className="py-2 text-right">{SKD.safeTargetTotal}</td>
                </tr>
              </tbody>
            </table>
            <ul className="mt-4 space-y-1.5">
              {checks.map((c) => (
                <li key={c.label} className="flex items-center gap-2 text-sm">
                  {c.ok ? <CheckCircle2 className="h-4 w-4 text-success" aria-hidden /> : <XCircle className="h-4 w-4 text-destructive" aria-hidden />}
                  <span className={c.ok ? 'text-muted-foreground' : 'text-destructive'}>{c.label}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Cadangan data</CardTitle>
              <CardDescription>Ekspor menghasilkan berkas JSON v2. Impor menerima v2 dan ekspor Fase 1 (v1).</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={download}><Download className="h-4 w-4" aria-hidden /> Ekspor JSON</Button>
              <Button variant="secondary" disabled={busy} onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4" aria-hidden /> Impor JSON</Button>
              <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} />
            </div>
            {message && <p role="status" className={message.ok ? 'mt-3 text-sm text-success' : 'mt-3 text-sm text-destructive'}>{message.text}</p>}
            <div className="mt-5 border-t border-border pt-4">
              <Button variant="outline" disabled={busy} onClick={() => setConfirmReset(true)}>Kembalikan data awal</Button>
              <p className="mt-2 text-xs text-muted-foreground">Menghapus semua catatan Anda dan memulihkan roadmap bawaan serta baseline TO #1.</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={pending !== null}
        title="Ganti seluruh data dengan cadangan?"
        confirmLabel="Ganti data"
        description={pending ? `Semua data saat ini akan diganti. Isi cadangan: ${Object.entries(countRows(pending.snapshot)).filter(([k]) => k !== 'errors').map(([k, v]) => `${k} ${v}`).join(', ')}. Ekspor dulu bila ingin menyimpan data saat ini.` : ''}
        onCancel={() => setPending(null)}
        onConfirm={() => void confirmImport()}
      />
      <ConfirmDialog
        open={confirmReset}
        title="Kembalikan data awal?"
        confirmLabel="Ya, hapus semua"
        description="Semua centang, jadwal, tugas, drilling, tryout, dan catatan tidur akan dihapus dari perangkat ini. Tindakan ini tidak dapat dibatalkan."
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => { void resetAll().then(() => { setMessage({ ok: true, text: 'Data dikembalikan ke kondisi awal.' }); }).catch(() => setMessage({ ok: false, text: 'Gagal mereset data.' })); setConfirmReset(false); }}
      />
    </>
  );
}

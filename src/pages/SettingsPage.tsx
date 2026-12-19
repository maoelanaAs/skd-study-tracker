import { useRef, useState } from 'react';
import { CheckCircle2, Download, Upload, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/common/PageHeader';
import { PROGRAM, SKD } from '@/constants/config';
import { validateConfig } from '@/services/scoring';
import { useAppState } from '@/store/AppState';

export default function SettingsPage() {
  const { exportJson, importJson, resetAll } = useAppState();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const checks = validateConfig();

  const download = () => {
    const blob = new Blob([exportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skd-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const result = importJson(await file.text());
    setMessage({ ok: result.ok, text: result.message });
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <>
      <PageHeader title="Pengaturan" description="Konfigurasi target, cadangan data, dan pemeriksaan angka terhadap Kepmen PANRB 674/2026." />
      <div className="space-y-4">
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
              <CardDescription>Data tersimpan di peramban perangkat ini. Sinkronisasi cloud menyusul di Fase 2.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={download}><Download className="h-4 w-4" aria-hidden /> Ekspor JSON</Button>
              <Button variant="secondary" onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4" aria-hidden /> Impor JSON</Button>
              <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
            </div>
            {message && (
              <p role="status" className={message.ok ? 'mt-3 text-sm text-success' : 'mt-3 text-sm text-destructive'}>{message.text}</p>
            )}
            <div className="mt-5 border-t border-border pt-4">
              {confirmReset ? (
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm">Semua centang, jadwal, dan catatan di perangkat ini akan dihapus.</p>
                  <Button variant="destructive" size="sm" onClick={() => { resetAll(); setConfirmReset(false); setMessage({ ok: true, text: 'Data dikembalikan ke kondisi awal.' }); }}>Ya, hapus</Button>
                  <Button variant="ghost" size="sm" onClick={() => setConfirmReset(false)}>Batal</Button>
                </div>
              ) : (
                <Button variant="outline" onClick={() => setConfirmReset(true)}>Kembalikan data awal</Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

import { FileWarning } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { SUBMATERI } from '@/constants/submateri';
import { useAppState } from '@/store/AppState';

export default function ErrorLogPage() {
  const { data } = useAppState();
  return (
    <>
      <PageHeader title="Error Log" description="Catatan soal salah atau ragu, pola jebakan, dan trik penyelesaian cepat." />
      {data.errors.length === 0 ? (
        <EmptyState
          icon={FileWarning}
          title="Belum ada catatan"
          description="Entri error log, filter, dan pencarian tersedia di Fase 2. Entri yang sudah ada akan tampil di halaman ini."
        />
      ) : (
        <ul className="space-y-3">
          {data.errors.map((e) => (
            <li key={e.id}>
              <Card>
                <CardContent className="pt-5">
                  <div className="mb-2 flex flex-wrap gap-2">
                    <Badge variant="info">{e.category}</Badge>
                    <Badge>{SUBMATERI.find((s) => s.id === e.submateriId)?.name ?? e.submateriId}</Badge>
                    <Badge variant="warning">{e.mistakeType}</Badge>
                  </div>
                  <p className="text-sm font-medium">{e.questionSummary}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{e.shortcutNote}</p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

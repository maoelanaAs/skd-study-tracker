import { useState } from 'react';
import { Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { useAppState } from '@/store/AppState';

export default function FlashcardPage() {
  const { data } = useAppState();
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const cards = data.errors;
  const card = cards[index];

  const go = (n: number) => {
    setIndex((i) => (i + n + cards.length) % cards.length);
    setRevealed(false);
  };

  return (
    <>
      <PageHeader title="Flashcard" description="Review cepat error log dengan satu tangan saat ISHOMA atau menunggu orderan." />
      {!card ? (
        <EmptyState icon={Layers} title="Belum ada kartu" description="Kartu dibuat dari entri Error Log. Fitur penambahan entri tersedia di Fase 2." />
      ) : (
        <Card className="mx-auto max-w-md">
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">Kartu {index + 1} dari {cards.length}</p>
            <p className="mt-3 min-h-[5rem] text-lg font-medium">{card.questionSummary}</p>
            {revealed ? (
              <p className="mt-4 rounded-lg bg-muted p-4 text-sm">{card.shortcutNote}</p>
            ) : (
              <Button className="mt-4 w-full" variant="secondary" onClick={() => setRevealed(true)}>Tampilkan pembahasan</Button>
            )}
            <div className="mt-5 flex justify-between">
              <Button variant="ghost" onClick={() => go(-1)}>Sebelumnya</Button>
              <Button variant="ghost" onClick={() => go(1)}>Berikutnya</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </>
  );
}

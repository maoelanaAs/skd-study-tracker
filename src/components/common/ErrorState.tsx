import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function ErrorState({ title, description }: { title: string; description: string }) {
  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center py-20 text-center">
      <AlertTriangle className="mb-3 h-7 w-7 text-destructive" aria-hidden />
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      <Button className="mt-4" variant="outline" onClick={() => window.location.reload()}>
        Muat ulang
      </Button>
    </div>
  );
}

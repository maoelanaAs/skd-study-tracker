import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

const control = 'w-full rounded-md border bg-muted px-3 text-sm placeholder:text-muted-foreground disabled:opacity-60';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  ({ className, invalid, ...p }, ref) => (
    <input ref={ref} aria-invalid={invalid || undefined} className={cn(control, 'h-10', invalid ? 'border-destructive' : 'border-border', className)} {...p} />
  ),
);
Input.displayName = 'Input';

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }>(
  ({ className, invalid, ...p }, ref) => (
    <select ref={ref} aria-invalid={invalid || undefined} className={cn(control, 'h-10', invalid ? 'border-destructive' : 'border-border', className)} {...p} />
  ),
);
Select.displayName = 'Select';

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(
  ({ className, invalid, ...p }, ref) => (
    <textarea ref={ref} aria-invalid={invalid || undefined} className={cn(control, 'min-h-[4.5rem] py-2', invalid ? 'border-destructive' : 'border-border', className)} {...p} />
  ),
);
Textarea.displayName = 'Textarea';

/** Label membungkus kontrol sehingga terhubung otomatis; pesan galat dibacakan (role=alert). */
export function Field({ label, error, hint, children, className }: { label: string; error?: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn('block', className)}>
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
      {error ? (
        <span role="alert" className="mt-1 block text-xs text-destructive">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>
      ) : null}
    </label>
  );
}

/** Mengubah teks input menjadi angka; kosong → null; bukan angka → NaN. */
export const parseNum = (s: string): number | null => (s.trim() === '' ? null : Number(s));

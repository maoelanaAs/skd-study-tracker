import { percent } from '@/services/scoring';
import { cn } from '@/lib/utils';

interface Props {
  label: string;
  score: number | null;
  max: number;
  passingGrade: number;
  target: number;
  barClassName: string;
}

/** Bar skor dengan penanda ambang batas (PG) dan target aman. Penanda adalah informasi, bukan hiasan. */
export function ScoreMeter({ label, score, max, passingGrade, target, barClassName }: Props) {
  const pgPos = percent(passingGrade, max);
  const targetPos = percent(target, max);
  const reachedPg = score !== null && score >= passingGrade;
  const reachedTarget = score !== null && score >= target;
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-sm tabular-nums">
          <span className="font-semibold">{score ?? '–'}</span>
          <span className="text-muted-foreground"> / {max}</span>
        </span>
      </div>
      <div className="relative h-2.5 rounded-full bg-muted" role="img" aria-label={`${label}: ${score ?? 'belum ada'} dari ${max}. Ambang ${passingGrade}, target ${target}.`}>
        <div className={cn('h-full rounded-full', barClassName)} style={{ width: `${score === null ? 0 : percent(score, max)}%` }} />
        <span className="absolute -top-1 w-0.5 bg-destructive" style={{ left: `${pgPos}%`, height: '18px' }} aria-hidden />
        <span className="absolute -top-1 w-0.5 bg-success" style={{ left: `${targetPos}%`, height: '18px' }} aria-hidden />
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">
        Ambang {passingGrade} · target {target}
        {score !== null && (
          <span className={cn('ml-2 font-medium', reachedTarget ? 'text-success' : reachedPg ? 'text-warning' : 'text-destructive')}>
            {reachedTarget ? 'Di atas target' : reachedPg ? `Kurang ${target - score} ke target` : `Di bawah ambang (${passingGrade - score})`}
          </span>
        )}
      </p>
    </div>
  );
}

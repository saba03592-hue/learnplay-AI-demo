import { FlaskConical, Sparkles } from 'lucide-react';

export default function DemoModeBadge({ mode = 'demo', provider = 'demo', notice }) {
  const isLive = mode === 'live';

  if (notice) {
    return (
      <div
        className={`flex items-start gap-3 rounded-xl border p-3.5 text-xs leading-relaxed ${
          isLive
            ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
            : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200'
        }`}
      >
        {isLive ? (
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        ) : (
          <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        )}
        <div>
          <span className="mr-1.5 font-bold uppercase tracking-wider">
            {isLive ? `Live AI (${provider})` : 'Demo Mode'}:
          </span>
          <span>{notice}</span>
        </div>
      </div>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
        isLive
          ? 'border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300'
          : 'border border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300'
      }`}
    >
      {isLive ? <Sparkles className="h-3 w-3" /> : <FlaskConical className="h-3 w-3" />}
      {isLive ? `Live AI • ${provider.toUpperCase()}` : 'Demo Mode • Offline NLP'}
    </span>
  );
}

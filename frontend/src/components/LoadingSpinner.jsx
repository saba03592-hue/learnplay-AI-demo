import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  const inner = (
    <div className="flex flex-col items-center justify-center gap-3 py-8 text-slate-500 dark:text-slate-400">
      <Loader2 className="h-7 w-7 animate-spin text-indigo-600 dark:text-violet-400" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        {inner}
      </div>
    );
  }
  return inner;
}

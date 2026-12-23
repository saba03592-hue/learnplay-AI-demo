import { Sparkles } from 'lucide-react';

export default function BrandLogo({ size = 'md', showTagline = false }) {
  const sizes = {
    sm: { box: 'h-8 w-8 rounded-lg', icon: 'h-4 w-4', text: 'text-base' },
    md: { box: 'h-10 w-10 rounded-xl', icon: 'h-5 w-5', text: 'text-lg' },
    lg: { box: 'h-12 w-12 rounded-2xl', icon: 'h-6 w-6', text: 'text-2xl' },
  }[size];

  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`${sizes.box} flex items-center justify-center bg-gradient-to-br from-indigo-600 via-violet-600 to-blue-500 text-white shadow-md shadow-indigo-500/25`}
      >
        <Sparkles className={sizes.icon} />
      </div>
      <div className="leading-tight">
        <span className={`${sizes.text} font-extrabold tracking-tight text-slate-900 dark:text-white`}>
          Learn<span className="gradient-text">Play</span>{' '}
          <span className="rounded-md bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
            AI
          </span>
        </span>
        {showTagline && (
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Smart Interactive Learning
          </p>
        )}
      </div>
    </div>
  );
}

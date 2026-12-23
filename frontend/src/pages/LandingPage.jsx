import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  Gamepad2,
  Globe2,
  HelpCircle,
  Moon,
  Sparkles,
  Sun,
  Trophy,
  Zap,
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const FEATURES = [
  {
    icon: Bot,
    title: 'AI Learning Assistant',
    desc: 'Ask any question and get beginner-friendly explanations in English and Tamil with real-world examples and short notes.',
    color: 'from-indigo-500 to-violet-600',
  },
  {
    icon: HelpCircle,
    title: 'Smart Quiz Generator',
    desc: 'Instant topic-based MCQs with four answer options, auto-scoring, instant explanations, and saved attempt history.',
    color: 'from-blue-500 to-cyan-500',
  },
  {
    icon: Gamepad2,
    title: 'Educational Games',
    desc: 'Learn through Word Guessing, Memory Matching, Mathematics Challenge, and Science Quiz games that award points.',
    color: 'from-violet-500 to-fuchsia-500',
  },
  {
    icon: BarChart3,
    title: 'Progress & Analytics',
    desc: 'Interactive Chart.js visualizations track your weekly points, topic mastery, learning streak, and quiz accuracy.',
    color: 'from-sky-500 to-indigo-500',
  },
  {
    icon: Zap,
    title: 'AI Study Recommendations',
    desc: 'Automatically identifies weak topics from your quiz history and suggests targeted practice questions to improve fast.',
    color: 'from-amber-500 to-orange-500',
  },
  {
    icon: Globe2,
    title: 'Bilingual English & Tamil',
    desc: 'Seamless learning support in both English and தமிழ் so students truly understand concepts in their preferred language.',
    color: 'from-emerald-500 to-teal-500',
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-md dark:border-slate-800/70 dark:bg-slate-950/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/">
            <BrandLogo size="md" />
          </Link>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300"
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {user ? (
              <Link to="/dashboard" className="gradient-btn">
                Open Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="secondary-btn hidden sm:inline-flex">
                  Log in
                </Link>
                <Link to="/register" className="gradient-btn">
                  Get Started <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-96 w-[720px] -translate-x-1/2 rounded-full bg-gradient-to-r from-indigo-500/20 via-violet-500/25 to-blue-500/20 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 lg:px-8 lg:pt-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="animate-fade-in-up lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-bold text-indigo-700 dark:border-indigo-800/70 dark:bg-indigo-500/15 dark:text-indigo-300">
                <Sparkles className="h-3.5 w-3.5" />
                AI-Powered • English & தமிழ் • Gamified Learning
              </div>
              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
                Learn Smarter, Play Harder with{' '}
                <span className="gradient-text">LearnPlay AI</span>
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                Your personal AI tutor, smart quiz generator, interactive brain games hub, and
                real-time progress tracker — designed to make mastering every subject simple,
                visual, and genuinely fun.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link to={user ? '/dashboard' : '/register'} className="gradient-btn px-7 py-3.5 text-base">
                  {user ? 'Go to Dashboard' : 'Start Learning Free'}
                  <ArrowRight className="h-4.5 w-4.5" />
                </Link>
                {!user && (
                  <Link to="/login" className="secondary-btn px-6 py-3.5 text-base">
                    Student Login
                  </Link>
                )}
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-slate-600 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Bilingual Explanations
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" /> 4 Interactive Games
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Personalized Analytics
                </span>
              </div>
            </div>

            {/* Interactive Preview Card */}
            <div className="animate-float lg:col-span-5">
              <div className="glass-card relative overflow-hidden p-6 shadow-soft">
                <div className="absolute right-0 top-0 h-32 w-32 rounded-bl-full bg-gradient-to-br from-indigo-500/15 to-blue-500/10" />
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
                    <Trophy className="h-3.5 w-3.5" /> Student Snapshot
                  </span>
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    Live Preview
                  </span>
                </div>

                <div className="mt-5 rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-blue-600 p-5 text-white shadow-lg">
                  <p className="text-xs font-semibold uppercase tracking-wider text-indigo-100">
                    AI Tutor • English & தமிழ்
                  </p>
                  <p className="mt-2 text-sm font-bold">
                    &ldquo;How does photosynthesis help plants grow?&rdquo;
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-indigo-100">
                    Plants use chlorophyll and sunlight to turn water and CO₂ into glucose and
                    oxygen — like solar-powered kitchens inside every green leaf!
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3">
                  {[
                    { label: 'Quizzes', value: '4 Types' },
                    { label: 'Brain Games', value: '4 Modes' },
                    { label: 'Languages', value: 'EN + தமிழ்' },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-center dark:border-slate-800 dark:bg-slate-950/60"
                    >
                      <p className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
                        {item.value}
                      </p>
                      <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {item.label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="border-t border-slate-200/70 bg-white py-20 dark:border-slate-800/70 dark:bg-slate-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              Everything Students Need in <span className="gradient-text">One Platform</span>
            </h2>
            <p className="mt-3 text-sm text-slate-600 sm:text-base dark:text-slate-400">
              Built with React, Tailwind CSS, Chart.js, FastAPI, Python NLP, and SQLite for fast,
              reliable learning.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, desc, color }) => (
              <div
                key={title}
                className="glass-card group p-6 hover:-translate-y-1 hover:shadow-soft"
              >
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${color} text-white shadow-md transition-transform group-hover:scale-105`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-blue-600 p-8 text-center text-white shadow-xl sm:p-12">
            <h2 className="text-2xl font-extrabold sm:text-3xl">
              Ready to Turn Study Time Into Play Time?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-indigo-100 sm:text-base">
              Create your free student account to save quiz scores, unlock streaks, earn points,
              and get personalized AI study recommendations.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-indigo-700 shadow-md transition hover:bg-indigo-50"
              >
                Create Free Account <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20"
              >
                I Already Have an Account
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200/70 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        © {new Date().getFullYear()} LearnPlay AI — Smart Interactive Learning Platform. Built for
        curious minds everywhere.
      </footer>
    </div>
  );
}

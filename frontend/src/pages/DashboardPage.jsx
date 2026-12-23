import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import {
  ArrowRight,
  Bot,
  Flame,
  Gamepad2,
  HelpCircle,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { api } from '../api/client';
import DemoModeBadge from '../components/DemoModeBadge';
import ErrorBanner from '../components/ErrorBanner';
import Layout from '../components/Layout';
import LoadingSpinner from '../components/LoadingSpinner';
import StatCard from '../components/StatCard';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Filler,
  Tooltip,
  Legend
);

const ACTIVITY_BADGES = {
  assistant: { label: 'AI Tutor', color: 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300' },
  quiz: { label: 'Quiz', color: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300' },
  game: { label: 'Game', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300' },
};

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user, updateUserState } = useAuth();
  const { isDark } = useTheme();

  useEffect(() => {
    let active = true;
    api
      .getDashboard()
      .then((res) => {
        if (!active) return;
        setData(res);
        updateUserState({
          total_points: res.summary.total_points,
          current_streak: res.summary.current_streak,
          longest_streak: res.summary.longest_streak,
        });
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const lineData = data
    ? {
        labels: data.weekly_progress.labels,
        datasets: [
          {
            label: 'Points Earned',
            data: data.weekly_progress.points,
            borderColor: '#6366f1',
            backgroundColor: isDark ? 'rgba(99, 102, 241, 0.25)' : 'rgba(99, 102, 241, 0.14)',
            pointBackgroundColor: '#8b5cf6',
            pointRadius: 4,
            tension: 0.4,
            fill: true,
          },
        ],
      }
    : null;

  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: isDark ? '#94a3b8' : '#64748b' },
      },
      y: {
        beginAtZero: true,
        grid: { color: isDark ? 'rgba(148,163,184,0.1)' : 'rgba(148,163,184,0.2)' },
        ticks: { color: isDark ? '#94a3b8' : '#64748b', precision: 0 },
      },
    },
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Hero Greeting Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-blue-600 p-6 text-white shadow-lg sm:p-8">
          <div className="absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/10 blur-xl" />
          <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="mb-2">
                {data?.ai_status && (
                  <DemoModeBadge
                    mode={data.ai_status.mode}
                    provider={data.ai_status.provider}
                  />
                )}
              </div>
              <h1 className="text-2xl font-extrabold sm:text-3xl">
                Hi {user?.full_name?.split(' ')[0] || 'Student'}, ready to level up?
              </h1>
              <p className="mt-1.5 max-w-xl text-sm text-indigo-100">
                Goal: {user?.learning_goal || 'Master core concepts through interactive practice.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                to="/assistant"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-indigo-700 shadow transition hover:bg-indigo-50"
              >
                <Bot className="h-4 w-4" /> Ask AI Tutor
              </Link>
              <Link
                to="/quizzes"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/15 px-4 py-2.5 text-sm font-bold text-white backdrop-blur transition hover:bg-white/25"
              >
                <HelpCircle className="h-4 w-4" /> Take a Quiz
              </Link>
            </div>
          </div>
        </div>

        <ErrorBanner message={error} onDismiss={() => setError('')} />

        {loading ? (
          <LoadingSpinner label="Loading your learning dashboard..." />
        ) : data ? (
          <>
            {/* Stats Row */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                icon={HelpCircle}
                label="Quizzes Completed"
                value={data.summary.total_quizzes}
                hint={`Avg Score: ${data.summary.average_quiz_score}%`}
                gradient="from-blue-500 to-cyan-500"
              />
              <StatCard
                icon={Trophy}
                label="Learning Points"
                value={data.summary.total_points}
                hint={`${data.summary.games_played} games • ${data.summary.ai_questions_asked} AI Qs`}
                gradient="from-indigo-500 to-violet-600"
              />
              <StatCard
                icon={Flame}
                label="Learning Streak"
                value={`${data.summary.current_streak}d`}
                hint={`Best streak: ${data.summary.longest_streak} days`}
                gradient="from-amber-500 to-orange-500"
              />
              <StatCard
                icon={Target}
                label="Topics Tracked"
                value={data.topic_performance.length}
                hint={
                  data.topic_performance.length
                    ? `Lowest: ${data.topic_performance[0].topic}`
                    : 'Take a quiz to start'
                }
                gradient="from-emerald-500 to-teal-500"
              />
            </div>

            {/* Chart + AI Recommendations */}
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="glass-card p-6 lg:col-span-7">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                      Weekly Learning Points
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Points earned over the last 7 days
                    </p>
                  </div>
                  <Link
                    to="/progress"
                    className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    Full Analytics <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <div className="h-64">
                  <Line data={lineData} options={lineOptions} />
                </div>
              </div>

              <div className="glass-card p-6 lg:col-span-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                    <Sparkles className="h-5 w-5 text-violet-500" /> AI Study Recommendations
                  </h2>
                </div>
                <div className="space-y-3">
                  {data.recommendations.map((rec, idx) => (
                    <div
                      key={`${rec.topic}-${idx}`}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {rec.topic}
                        </p>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            rec.priority === 'high'
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                              : rec.priority === 'medium'
                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                          }`}
                        >
                          {rec.priority}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {rec.reason}
                      </p>
                      <p className="mt-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        Next: {rec.action}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Topic Performance + Recent Activities */}
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="glass-card p-6 lg:col-span-6">
                <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-white">
                  Topic-wise Performance
                </h2>
                {data.topic_performance.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center dark:border-slate-700">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      No quiz topics recorded yet.
                    </p>
                    <Link to="/quizzes" className="gradient-btn mt-4">
                      Generate Your First Quiz
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {data.topic_performance.map((topic) => (
                      <div key={topic.topic}>
                        <div className="mb-1.5 flex items-center justify-between text-sm">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {topic.topic}
                          </span>
                          <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
                            {topic.average_score}% ({topic.attempts} quiz
                            {topic.attempts > 1 ? 'zes' : ''})
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              topic.status === 'strong'
                                ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                                : topic.status === 'moderate'
                                ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                                : 'bg-gradient-to-r from-rose-500 to-orange-500'
                            }`}
                            style={{ width: `${Math.min(topic.average_score, 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="glass-card p-6 lg:col-span-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Recent Activities
                  </h2>
                  <Link
                    to="/games"
                    className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    <Gamepad2 className="h-3.5 w-3.5" /> Play Games
                  </Link>
                </div>
                {data.recent_activities.length === 0 ? (
                  <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                    Your recent AI questions, quizzes, and game scores will appear here.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {data.recent_activities.map((act) => {
                      const badge = ACTIVITY_BADGES[act.activity_type] || {
                        label: act.activity_type,
                        color: 'bg-slate-100 text-slate-700',
                      };
                      return (
                        <div
                          key={act.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/70 p-3 dark:border-slate-800"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${badge.color}`}>
                                {badge.label}
                              </span>
                              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                                {act.title}
                              </p>
                            </div>
                            {act.subtitle && (
                              <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                                {act.subtitle}
                              </p>
                            )}
                          </div>
                          <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                            +{act.points_earned} pts
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </>
        ) : null}
      </div>
    </Layout>
  );
}

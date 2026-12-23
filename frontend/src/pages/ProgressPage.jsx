import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Bot,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { api } from '../api/client';
import ErrorBanner from '../components/ErrorBanner';
import Layout from '../components/Layout';
import LoadingSpinner from '../components/LoadingSpinner';
import { useTheme } from '../context/ThemeContext';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Tooltip,
  Legend
);

export default function ProgressPage() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { isDark } = useTheme();

  useEffect(() => {
    api
      .getAnalytics()
      .then(setAnalytics)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const tickColor = isDark ? '#94a3b8' : '#64748b';
  const gridColor = isDark ? 'rgba(148,163,184,0.1)' : 'rgba(148,163,184,0.2)';

  const barData = analytics
    ? {
        labels: analytics.topic_performance.map((t) => t.topic),
        datasets: [
          {
            label: 'Average Score (%)',
            data: analytics.topic_performance.map((t) => t.average_score),
            backgroundColor: analytics.topic_performance.map((t) =>
              t.status === 'strong'
                ? '#10b981'
                : t.status === 'moderate'
                ? '#f59e0b'
                : '#ef4444'
            ),
            borderRadius: 10,
          },
        ],
      }
    : null;

  const trendData = analytics
    ? {
        labels: analytics.quiz_trend.map((q) => q.label),
        datasets: [
          {
            label: 'Quiz Score (%)',
            data: analytics.quiz_trend.map((q) => q.score),
            borderColor: '#8b5cf6',
            backgroundColor: 'rgba(139, 92, 246, 0.2)',
            tension: 0.35,
            pointRadius: 5,
            pointBackgroundColor: '#6366f1',
          },
        ],
      }
    : null;

  const activityMix = analytics
    ? {
        labels: ['Quizzes', 'Games', 'AI Questions'],
        datasets: [
          {
            data: [
              analytics.total_quizzes,
              analytics.total_games,
              analytics.total_ai_questions,
            ],
            backgroundColor: ['#6366f1', '#10b981', '#8b5cf6'],
            borderWidth: 0,
          },
        ],
      }
    : null;

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900 dark:text-white">
              <BarChart3 className="h-7 w-7 text-indigo-600 dark:text-violet-400" />
              Progress Tracking & AI Recommendations
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Analyze quiz performance, spot weak topics, and follow personalized study recommendations.
            </p>
          </div>
          <Link to="/quizzes" className="gradient-btn">
            Practice a Quiz
          </Link>
        </div>

        <ErrorBanner message={error} onDismiss={() => setError('')} />

        {loading ? (
          <LoadingSpinner label="Analyzing your learning performance..." />
        ) : analytics ? (
          <>
            {/* Top Metrics */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: 'Average Quiz Score', value: `${analytics.average_score}%`, color: 'text-indigo-600 dark:text-indigo-400' },
                { label: 'Total Quizzes', value: analytics.total_quizzes, color: 'text-blue-600 dark:text-sky-400' },
                { label: 'Strong Topics (80%+)', value: analytics.strong_topics.length, color: 'text-emerald-600 dark:text-emerald-400' },
                { label: 'Weak Topics (<60%)', value: analytics.weak_topics.length, color: 'text-rose-600 dark:text-rose-400' },
              ].map((stat) => (
                <div key={stat.label} className="glass-card p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {stat.label}
                  </p>
                  <p className={`mt-2 text-3xl font-extrabold ${stat.color}`}>{stat.value}</p>
                </div>
              ))}
            </div>

            {/* Charts */}
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="glass-card p-6 lg:col-span-7">
                <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                  <TrendingUp className="h-5 w-5 text-violet-500" /> Topic-wise Average Score
                </h2>
                {analytics.topic_performance.length === 0 ? (
                  <p className="py-12 text-center text-sm text-slate-500">
                    Take a quiz to unlock your topic mastery chart.
                  </p>
                ) : (
                  <div className="h-64">
                    <Bar
                      data={barData}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { display: false } },
                        scales: {
                          x: { grid: { display: false }, ticks: { color: tickColor } },
                          y: { beginAtZero: true, max: 100, grid: { color: gridColor }, ticks: { color: tickColor } },
                        },
                      }}
                    />
                  </div>
                )}
              </div>

              <div className="glass-card p-6 lg:col-span-5">
                <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                  <Award className="h-5 w-5 text-emerald-500" /> Learning Activity Mix
                </h2>
                {analytics.total_quizzes + analytics.total_games + analytics.total_ai_questions === 0 ? (
                  <p className="py-12 text-center text-sm text-slate-500">
                    Start asking questions, taking quizzes, or playing games to see your mix.
                  </p>
                ) : (
                  <div className="mx-auto h-64 max-w-[260px]">
                    <Doughnut
                      data={activityMix}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                          legend: {
                            position: 'bottom',
                            labels: { color: tickColor, padding: 16 },
                          },
                        },
                      }}
                    />
                  </div>
                )}
              </div>
            </div>

            {analytics.quiz_trend.length > 0 && (
              <div className="glass-card p-6">
                <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-white">
                  Quiz Score Trend
                </h2>
                <div className="h-64">
                  <Line
                    data={trendData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { display: false } },
                      scales: {
                        x: { grid: { display: false }, ticks: { color: tickColor } },
                        y: { beginAtZero: true, max: 100, grid: { color: gridColor }, ticks: { color: tickColor } },
                      },
                    }}
                  />
                </div>
              </div>
            )}

            {/* Personalized Study Recommendations */}
            <div className="glass-card p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                  <Sparkles className="h-5 w-5 text-violet-500" />
                  Personalized AI Study Recommendations
                </h2>
                <Link
                  to="/assistant"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  <Bot className="h-4 w-4" /> Open AI Tutor
                </Link>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {analytics.recommendations.map((rec, idx) => (
                  <div
                    key={`${rec.topic}-${idx}`}
                    className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-950/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                        {rec.priority === 'high' && (
                          <AlertTriangle className="h-4 w-4 text-rose-500" />
                        )}
                        {rec.topic}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          rec.priority === 'high'
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                            : rec.priority === 'medium'
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                        }`}
                      >
                        {rec.priority} priority
                      </span>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {rec.reason}
                    </p>
                    <p className="mt-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      Recommended Next Step: {rec.action}
                    </p>

                    <div className="mt-3 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Suggested Practice Questions
                      </p>
                      <ul className="mt-2 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                        {rec.practice_questions.map((pq, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-500" />
                            <span>{pq}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : null}
      </div>
    </Layout>
  );
}

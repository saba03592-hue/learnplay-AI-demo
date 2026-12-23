import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  Loader2,
  RefreshCw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { api } from '../api/client';
import DemoModeBadge from '../components/DemoModeBadge';
import ErrorBanner from '../components/ErrorBanner';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';

const POPULAR_TOPICS = ['Science', 'Mathematics', 'Computer Science', 'Physics', 'Biology', 'General Knowledge'];

export default function QuizPage() {
  const { updateUserState } = useAuth();
  const [topic, setTopic] = useState('Science');
  const [difficulty, setDifficulty] = useState('medium');
  const [numQuestions, setNumQuestions] = useState(5);
  const [language, setLanguage] = useState('en');

  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submission, setSubmission] = useState(null);
  const [history, setHistory] = useState([]);

  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadHistory = () => {
    api.getQuizHistory().then(setHistory).catch(() => {});
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setError('');
    if (topic.trim().length < 2) {
      setError('Please enter a valid quiz topic.');
      return;
    }

    setGenerating(true);
    setSubmission(null);
    setAnswers({});
    try {
      const res = await api.generateQuiz({
        topic: topic.trim(),
        difficulty,
        num_questions: Number(numQuestions),
        language,
      });
      setQuiz(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = async () => {
    if (!quiz) return;
    setError('');
    const orderedAnswers = quiz.questions.map((q) =>
      answers[q.id] !== undefined ? answers[q.id] : -1
    );
    if (orderedAnswers.includes(-1)) {
      setError('Please answer all questions before submitting your quiz.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.submitQuiz({
        topic: quiz.topic,
        difficulty: quiz.difficulty,
        questions: quiz.questions,
        user_answers: orderedAnswers,
        mode: quiz.mode,
        provider: quiz.provider,
      });
      setSubmission(res);
      updateUserState({
        total_points: res.new_total_points,
        current_streak: res.current_streak,
      });
      loadHistory();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const answeredCount = Object.keys(answers).length;

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900 dark:text-white">
            <HelpCircle className="h-7 w-7 text-blue-600 dark:text-sky-400" />
            Smart Quiz Generator
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Generate multiple-choice quizzes on any topic, get instant scores, and review clear explanations.
          </p>
        </div>

        <ErrorBanner message={error} onDismiss={() => setError('')} />

        {/* Configuration Card */}
        <form onSubmit={handleGenerate} className="glass-card p-6">
          <div className="grid gap-4 md:grid-cols-12">
            <div className="md:col-span-5">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Quiz Topic
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g., Photosynthesis, Algebra, Python"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                required
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Difficulty
              </label>
              <select
                className="input-field"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Questions
              </label>
              <select
                className="input-field"
                value={numQuestions}
                onChange={(e) => setNumQuestions(Number(e.target.value))}
              >
                <option value={3}>3 MCQs</option>
                <option value={5}>5 MCQs</option>
                <option value={8}>8 MCQs</option>
                <option value={10}>10 MCQs</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Language
              </label>
              <select
                className="input-field"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                <option value="en">English</option>
                <option value="ta">தமிழ் (Tamil)</option>
              </select>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {POPULAR_TOPICS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTopic(t)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    topic === t
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <button type="submit" disabled={generating} className="gradient-btn">
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Generating...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" /> Generate Quiz
                </>
              )}
            </button>
          </div>
        </form>

        {/* Active Quiz or Results */}
        {quiz && (
          <div className="space-y-5">
            {quiz.demo_notice && (
              <DemoModeBadge
                mode={quiz.mode}
                provider={quiz.provider}
                notice={quiz.demo_notice}
              />
            )}

            {submission && (
              <div className="animate-fade-in-up rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-blue-600 p-6 text-white shadow-xl">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 backdrop-blur">
                      <Trophy className="h-8 w-8 text-amber-300" />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-indigo-100">
                        Quiz Completed • {submission.topic}
                      </p>
                      <h2 className="text-3xl font-extrabold">
                        {submission.correct_answers} / {submission.total_questions} ({submission.score_percent}%)
                      </h2>
                      <p className="mt-0.5 text-sm text-indigo-100">
                        Earned <span className="font-bold text-amber-300">+{submission.points_earned} points</span> • Total: {submission.new_total_points} pts
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleGenerate}
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-indigo-700 transition hover:bg-indigo-50"
                  >
                    <RefreshCw className="h-4 w-4" /> New Quiz
                  </button>
                </div>
              </div>
            )}

            {/* Questions List */}
            <div className="space-y-4">
              {quiz.questions.map((q, qIdx) => {
                const resItem = submission?.results?.find((r) => r.id === q.id);
                return (
                  <div key={q.id} className="glass-card p-5">
                    <p className="text-sm font-bold text-slate-900 sm:text-base dark:text-white">
                      <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-100 text-xs font-extrabold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                        {qIdx + 1}
                      </span>
                      {q.question}
                    </p>

                    <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                      {q.options.map((opt, optIdx) => {
                        const isSelected = answers[q.id] === optIdx;
                        const isCorrectOpt = resItem && resItem.correct_index === optIdx;
                        const isWrongSelected =
                          resItem && resItem.selected_index === optIdx && !resItem.is_correct;

                        let style =
                          'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200';
                        if (!resItem && isSelected) {
                          style =
                            'border-indigo-500 bg-indigo-50 text-indigo-800 ring-2 ring-indigo-500/20 dark:border-violet-500 dark:bg-indigo-950/60 dark:text-indigo-200';
                        } else if (isCorrectOpt) {
                          style =
                            'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200';
                        } else if (isWrongSelected) {
                          style =
                            'border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-200';
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={Boolean(submission)}
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                            className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${style}`}
                          >
                            <span>
                              <span className="mr-2 font-bold">
                                {String.fromCharCode(65 + optIdx)}.
                              </span>
                              {opt}
                            </span>
                            {isCorrectOpt && <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-600" />}
                            {isWrongSelected && <XCircle className="h-4.5 w-4.5 shrink-0 text-rose-600" />}
                          </button>
                        );
                      })}
                    </div>

                    {resItem && (
                      <div className="mt-3 rounded-xl bg-slate-100/80 p-3 text-xs leading-relaxed text-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
                        <span className="font-bold text-indigo-600 dark:text-indigo-400">
                          Explanation:{' '}
                        </span>
                        {resItem.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {!submission && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                  Answered {answeredCount} of {quiz.questions.length} questions
                </p>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="gradient-btn px-7 py-3"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Scoring...
                    </>
                  ) : (
                    'Submit Quiz & Calculate Score'
                  )}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Recent Attempts */}
        <div className="glass-card p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Quiz History
          </h2>
          {history.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
              Complete a quiz above to see your score history here.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="pb-2.5 pr-4">Topic</th>
                    <th className="pb-2.5 pr-4">Difficulty</th>
                    <th className="pb-2.5 pr-4">Score</th>
                    <th className="pb-2.5 pr-4">Points</th>
                    <th className="pb-2.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {history.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">
                        {item.topic}
                      </td>
                      <td className="py-3 pr-4 capitalize text-slate-600 dark:text-slate-300">
                        {item.difficulty}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            item.score_percent >= 80
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                              : item.score_percent >= 60
                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                              : 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                          }`}
                        >
                          {item.correct_answers}/{item.total_questions} ({item.score_percent}%)
                        </span>
                      </td>
                      <td className="py-3 pr-4 font-bold text-indigo-600 dark:text-indigo-400">
                        +{item.points_earned}
                      </td>
                      <td className="py-3 text-xs text-slate-500 dark:text-slate-400">
                        {new Date(item.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

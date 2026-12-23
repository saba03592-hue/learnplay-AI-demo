import { useEffect, useState } from 'react';
import {
  BookOpen,
  Bot,
  Globe2,
  Lightbulb,
  Loader2,
  NotebookPen,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { api } from '../api/client';
import DemoModeBadge from '../components/DemoModeBadge';
import ErrorBanner from '../components/ErrorBanner';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';

const QUICK_PROMPTS = [
  'Explain photosynthesis simply',
  'What is gravity and Newton’s laws?',
  'Explain Ohm’s Law with examples',
  'How do Python algorithms and loops work?',
  'What is a quadratic equation?',
  'Explain DNA in beginner-friendly language',
];

export default function AssistantPage() {
  const { user, updateUserState } = useAuth();
  const [question, setQuestion] = useState('');
  const [language, setLanguage] = useState(user?.preferred_language || 'en');
  const [aiStatus, setAiStatus] = useState(null);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getAIStatus().then(setAiStatus).catch(() => {});
    api
      .getAssistantHistory()
      .then((rows) => {
        setHistory(rows);
        if (rows.length > 0 && !result) {
          setResult(rows[0]);
        }
      })
      .catch(() => {})
      .finally(() => setHistoryLoading(false));
  }, []);

  const handleAsk = async (e, overrideQuestion) => {
    if (e) e.preventDefault();
    const prompt = (overrideQuestion ?? question).trim();
    setError('');
    if (prompt.length < 3) {
      setError('Please type an educational question (at least 3 characters).');
      return;
    }

    setLoading(true);
    try {
      const response = await api.explainConcept({ question: prompt, language });
      setResult(response);
      setQuestion('');
      setHistory((prev) => [response, ...prev.filter((item) => item.id !== response.id)]);
      if (user) {
        updateUserState({
          total_points: (user.total_points || 0) + (response.points_earned || 0),
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteAssistantHistory(id);
      setHistory((prev) => prev.filter((item) => item.id !== id));
      if (result?.id === id) setResult(null);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900 dark:text-white">
              <Bot className="h-7 w-7 text-indigo-600 dark:text-violet-400" />
              AI Learning Assistant
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Ask any concept in English or தமிழ் to receive clear explanations, examples, and short notes.
            </p>
          </div>
          {aiStatus && (
            <DemoModeBadge mode={aiStatus.mode} provider={aiStatus.provider} />
          )}
        </div>

        {aiStatus?.mode === 'demo' && (
          <DemoModeBadge mode="demo" provider="demo" notice={aiStatus.message} />
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Main Prompt & Answer Area */}
          <div className="space-y-5 lg:col-span-8">
            <form onSubmit={handleAsk} className="glass-card p-5 space-y-4">
              <ErrorBanner message={error} onDismiss={() => setError('')} />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Ask Your Question
                </label>
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
                  <Globe2 className="ml-2 h-3.5 w-3.5 text-slate-400" />
                  {[
                    { code: 'en', label: 'English' },
                    { code: 'ta', label: 'தமிழ்' },
                    { code: 'both', label: 'Both' },
                  ].map((opt) => (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => setLanguage(opt.code)}
                      className={`rounded-lg px-3 py-1 text-xs font-bold transition ${
                        language === opt.code
                          ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                rows={3}
                className="input-field resize-none"
                placeholder="e.g., Explain photosynthesis simply with real-world examples..."
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Earn <span className="font-bold text-indigo-600 dark:text-indigo-400">+10 pts</span> for every question explored.
                </p>
                <button type="submit" disabled={loading} className="gradient-btn">
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Explaining...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" /> Explain Concept
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {QUICK_PROMPTS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setQuestion(chip);
                      handleAsk(null, chip);
                    }}
                    className="rounded-full border border-indigo-200/80 bg-indigo-50/70 px-3 py-1 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-800/70 dark:bg-indigo-500/10 dark:text-indigo-300 dark:hover:bg-indigo-500/20"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </form>

            {/* Explanation Result */}
            {loading ? (
              <div className="glass-card flex flex-col items-center justify-center p-12 text-center">
                <Loader2 className="h-8 w-8 animate-spin text-indigo-600 dark:text-violet-400" />
                <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Preparing your beginner-friendly explanation...
                </p>
              </div>
            ) : result ? (
              <div className="glass-card animate-fade-in-up space-y-5 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-4 dark:border-slate-800">
                  <div>
                    <span className="rounded-md bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                      {result.topic}
                    </span>
                    <h2 className="mt-2 text-lg font-extrabold text-slate-900 dark:text-white">
                      {result.question}
                    </h2>
                  </div>
                  <DemoModeBadge mode={result.mode} provider={result.provider} />
                </div>

                {result.demo_notice && (
                  <DemoModeBadge
                    mode={result.mode}
                    provider={result.provider}
                    notice={result.demo_notice}
                  />
                )}

                <div>
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                    <BookOpen className="h-4 w-4 text-indigo-500" /> Simple Explanation
                  </h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                    {result.explanation}
                  </p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl border border-blue-200/70 bg-blue-50/60 p-4 dark:border-blue-900/60 dark:bg-blue-950/30">
                    <h4 className="flex items-center gap-2 text-sm font-bold text-blue-800 dark:text-blue-300">
                      <Lightbulb className="h-4 w-4" /> Real-World Examples
                    </h4>
                    <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      {(result.examples || []).map((ex, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
                          <span>{ex}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-2xl border border-violet-200/70 bg-violet-50/60 p-4 dark:border-violet-900/60 dark:bg-violet-950/30">
                    <h4 className="flex items-center gap-2 text-sm font-bold text-violet-800 dark:text-violet-300">
                      <NotebookPen className="h-4 w-4" /> Short Revision Notes
                    </h4>
                    <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      {(result.short_notes || []).map((note, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-violet-500" />
                          <span>{note}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {(result.keywords || []).length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      NLP Keywords:
                    </span>
                    {result.keywords.map((kw) => (
                      <span
                        key={kw}
                        className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      >
                        #{kw}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="glass-card p-10 text-center">
                <Bot className="mx-auto h-10 w-10 text-indigo-400" />
                <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Pick a quick topic or ask your first question above!
                </p>
              </div>
            )}
          </div>

          {/* Saved History Sidebar */}
          <div className="glass-card h-fit p-5 lg:col-span-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Recent Questions
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Saved automatically in your database
            </p>
            <div className="mt-4 space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
              {historyLoading ? (
                <p className="py-4 text-center text-xs text-slate-400">Loading history...</p>
              ) : history.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  No saved questions yet.
                </p>
              ) : (
                history.map((item) => (
                  <div
                    key={item.id}
                    className={`group flex cursor-pointer items-start justify-between gap-2 rounded-xl border p-3 transition ${
                      result?.id === item.id
                        ? 'border-indigo-400 bg-indigo-50/70 dark:border-violet-500 dark:bg-indigo-950/40'
                        : 'border-slate-200/70 hover:border-indigo-300 dark:border-slate-800'
                    }`}
                    onClick={() => setResult(item)}
                  >
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                        {item.topic} • {item.language.toUpperCase()}
                      </span>
                      <p className="mt-0.5 line-clamp-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {item.question}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(item.id);
                      }}
                      className="rounded-lg p-1 text-slate-400 opacity-0 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100 dark:hover:bg-rose-950/50"
                      aria-label="Delete saved question"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

import { useEffect, useState } from 'react';
import {
  Brain,
  Calculator,
  CheckCircle2,
  FlaskConical,
  Gamepad2,
  Grid3X3,
  RefreshCw,
  Timer,
  Trophy,
} from 'lucide-react';
import { api } from '../api/client';
import ErrorBanner from '../components/ErrorBanner';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';

const GAMES = [
  { id: 'word_guess', title: 'Word Guessing', desc: 'Guess science & tech terms from smart hints', icon: Brain, color: 'from-violet-500 to-indigo-600' },
  { id: 'memory_match', title: 'Memory Match', desc: 'Flip cards to match educational concept pairs', icon: Grid3X3, color: 'from-blue-500 to-cyan-500' },
  { id: 'math_challenge', title: 'Math Challenge', desc: '60-second rapid-fire math & algebra sprint', icon: Calculator, color: 'from-amber-500 to-orange-500' },
  { id: 'science_quiz', title: 'Science Quiz', desc: 'Beat the science MCQ challenge for bonus points', icon: FlaskConical, color: 'from-emerald-500 to-teal-500' },
];

const MEMORY_SYMBOLS = [
  { key: 'atom', label: 'Atom', emoji: '⚛️' },
  { key: 'dna', label: 'DNA', emoji: '🧬' },
  { key: 'math', label: 'Pi', emoji: 'π' },
  { key: 'globe', label: 'Earth', emoji: '🌍' },
  { key: 'bolt', label: 'Energy', emoji: '⚡' },
  { key: 'book', label: 'Study', emoji: '📚' },
];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeMathQuestion() {
  const ops = ['+', '-', '×'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  let a;
  let b;
  let answer;
  if (op === '+') {
    a = Math.floor(Math.random() * 40) + 10;
    b = Math.floor(Math.random() * 30) + 5;
    answer = a + b;
  } else if (op === '-') {
    a = Math.floor(Math.random() * 50) + 20;
    b = Math.floor(Math.random() * 19) + 1;
    answer = a - b;
  } else {
    a = Math.floor(Math.random() * 12) + 2;
    b = Math.floor(Math.random() * 12) + 2;
    answer = a * b;
  }
  const distractors = new Set([answer]);
  while (distractors.size < 4) {
    const offset = Math.floor(Math.random() * 15) - 7;
    if (offset !== 0 && answer + offset >= 0) distractors.add(answer + offset);
  }
  return {
    text: `${a} ${op} ${b} = ?`,
    answer,
    options: shuffle([...distractors]),
  };
}

// --- 1. Word Guessing Game ---
function WordGuessGame({ onSaveScore }) {
  const [bank, setBank] = useState([]);
  const [index, setIndex] = useState(0);
  const [guessed, setGuessed] = useState([]);
  const [wrong, setWrong] = useState(0);
  const [status, setStatus] = useState('playing'); // playing | won | lost
  const [saving, setSaving] = useState(false);
  const maxWrong = 6;

  useEffect(() => {
    api
      .getWordChallenges()
      .then((res) => setBank(res.words || []))
      .catch(() =>
        setBank([
          { word: 'GRAVITY', hint: 'Invisible force pulling objects to Earth', category: 'Physics' },
          { word: 'PYTHON', hint: 'Beginner-friendly programming language', category: 'Computer Science' },
        ])
      );
  }, []);

  const current = bank[index % Math.max(bank.length, 1)];
  const word = current?.word || '';

  const guessLetter = async (letter) => {
    if (status !== 'playing' || guessed.includes(letter) || !word) return;
    const nextGuessed = [...guessed, letter];
    setGuessed(nextGuessed);

    if (!word.includes(letter)) {
      const nextWrong = wrong + 1;
      setWrong(nextWrong);
      if (nextWrong >= maxWrong) {
        setStatus('lost');
      }
      return;
    }

    const allRevealed = word.split('').every((ch) => nextGuessed.includes(ch));
    if (allRevealed) {
      setStatus('won');
      const score = Math.max(20, 100 - wrong * 12);
      setSaving(true);
      await onSaveScore('word_guess', score, 100, { word, wrong_guesses: wrong });
      setSaving(false);
    }
  };

  const nextWord = () => {
    setIndex((prev) => prev + 1);
    setGuessed([]);
    setWrong(0);
    setStatus('playing');
  };

  if (!current) return <p className="text-sm text-slate-500">Loading word challenge...</p>;

  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

  return (
    <div className="space-y-5 text-center">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
        <span className="rounded-full bg-violet-100 px-3 py-1 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
          Category: {current.category}
        </span>
        <span className="rounded-full bg-rose-50 px-3 py-1 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
          Lives Left: {maxWrong - wrong} / {maxWrong}
        </span>
      </div>

      <p className="rounded-xl bg-slate-100/80 p-3.5 text-sm font-medium text-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
        Hint: <span className="font-bold">{current.hint}</span>
      </p>

      <div className="flex flex-wrap justify-center gap-2 py-2">
        {word.split('').map((ch, idx) => {
          const visible = guessed.includes(ch) || status !== 'playing';
          return (
            <span
              key={idx}
              className="flex h-12 w-10 items-center justify-center rounded-xl border-2 border-indigo-200 bg-white text-xl font-extrabold text-indigo-700 shadow-sm dark:border-indigo-700 dark:bg-slate-900 dark:text-indigo-300"
            >
              {visible ? ch : '_'}
            </span>
          );
        })}
      </div>

      {status === 'won' && (
        <div className="rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
          Awesome! You guessed &ldquo;{word}&rdquo;! {saving ? 'Saving points...' : 'Points awarded.'}
        </div>
      )}
      {status === 'lost' && (
        <div className="rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
          Out of lives! The word was &ldquo;{word}&rdquo;. Try the next one!
        </div>
      )}

      <div className="mx-auto flex max-w-xl flex-wrap justify-center gap-1.5">
        {alphabet.map((letter) => {
          const isGuessed = guessed.includes(letter);
          const isHit = isGuessed && word.includes(letter);
          return (
            <button
              key={letter}
              type="button"
              disabled={isGuessed || status !== 'playing'}
              onClick={() => guessLetter(letter)}
              className={`h-9 w-9 rounded-lg text-xs font-bold transition ${
                isHit
                  ? 'bg-emerald-500 text-white'
                  : isGuessed
                  ? 'bg-slate-200 text-slate-400 dark:bg-slate-800 dark:text-slate-600'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-indigo-400 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {letter}
            </button>
          );
        })}
      </div>

      <button type="button" onClick={nextWord} className="gradient-btn">
        <RefreshCw className="h-4 w-4" /> Next Word
      </button>
    </div>
  );
}

// --- 2. Memory Matching Game ---
function MemoryMatchGame({ onSaveScore }) {
  const buildDeck = () =>
    shuffle(
      [...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS].map((item, idx) => ({
        uid: `${item.key}-${idx}`,
        ...item,
      }))
    );

  const [cards, setCards] = useState(buildDeck);
  const [flipped, setFlipped] = useState([]);
  const [matched, setMatched] = useState([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const [won, setWon] = useState(false);

  const reset = () => {
    setCards(buildDeck());
    setFlipped([]);
    setMatched([]);
    setMoves(0);
    setLocked(false);
    setWon(false);
  };

  const handleFlip = async (card) => {
    if (locked || flipped.some((c) => c.uid === card.uid) || matched.includes(card.key)) return;
    const nextFlipped = [...flipped, card];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      setLocked(true);
      const [first, second] = nextFlipped;
      if (first.key === second.key) {
        const nextMatched = [...matched, first.key];
        setMatched(nextMatched);
        setFlipped([]);
        setLocked(false);
        if (nextMatched.length === MEMORY_SYMBOLS.length) {
          setWon(true);
          const score = Math.max(30, 100 - Math.max(0, moves + 1 - MEMORY_SYMBOLS.length) * 6);
          await onSaveScore('memory_match', score, 100, { moves: moves + 1 });
        }
      } else {
        setTimeout(() => {
          setFlipped([]);
          setLocked(false);
        }, 700);
      }
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
        <span className="rounded-full bg-blue-100 px-3 py-1 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">
          Matched: {matched.length} / {MEMORY_SYMBOLS.length}
        </span>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          Moves: {moves}
        </span>
      </div>

      {won && (
        <div className="rounded-xl bg-emerald-50 p-3 text-center text-sm font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
          You matched all pairs in {moves} moves! Points saved to your profile.
        </div>
      )}

      <div className="mx-auto grid max-w-lg grid-cols-3 gap-3 sm:grid-cols-4">
        {cards.map((card) => {
          const isOpen =
            flipped.some((c) => c.uid === card.uid) || matched.includes(card.key);
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleFlip(card)}
              className={`flex h-24 flex-col items-center justify-center rounded-2xl border-2 text-center font-bold transition-all duration-200 ${
                matched.includes(card.key)
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : isOpen
                  ? 'border-indigo-400 bg-white text-slate-900 shadow-md dark:border-violet-500 dark:bg-slate-800 dark:text-white'
                  : 'border-transparent bg-gradient-to-br from-indigo-500 via-violet-500 to-blue-500 text-white hover:brightness-110'
              }`}
            >
              {isOpen ? (
                <>
                  <span className="text-2xl">{card.emoji}</span>
                  <span className="mt-1 text-[11px]">{card.label}</span>
                </>
              ) : (
                <span className="text-xl font-extrabold opacity-80">?</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="text-center">
        <button type="button" onClick={reset} className="secondary-btn">
          <RefreshCw className="h-4 w-4" /> Restart Board
        </button>
      </div>
    </div>
  );
}

// --- 3. Mathematics Challenge ---
function MathChallengeGame({ onSaveScore }) {
  const [started, setStarted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(45);
  const [question, setQuestion] = useState(makeMathQuestion);
  const [score, setScore] = useState(0);
  const [attempted, setAttempted] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (!started || finished) return;
    if (timeLeft <= 0) {
      setFinished(true);
      onSaveScore('math_challenge', score * 10, 100, { correct: score, attempted });
      return;
    }
    const timer = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(timer);
  }, [started, timeLeft, finished]);

  const start = () => {
    setStarted(true);
    setFinished(false);
    setTimeLeft(45);
    setScore(0);
    setAttempted(0);
    setFeedback('');
    setQuestion(makeMathQuestion());
  };

  const pick = (opt) => {
    if (finished) return;
    setAttempted((a) => a + 1);
    if (opt === question.answer) {
      setScore((s) => s + 1);
      setFeedback('Correct! +10');
    } else {
      setFeedback(`Oops! Answer was ${question.answer}`);
    }
    setQuestion(makeMathQuestion());
  };

  if (!started) {
    return (
      <div className="space-y-4 py-8 text-center">
        <Calculator className="mx-auto h-12 w-12 text-amber-500" />
        <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
          45-Second Math Sprint
        </h3>
        <p className="mx-auto max-w-md text-sm text-slate-500 dark:text-slate-400">
          Solve as many addition, subtraction, and multiplication problems as you can before the clock hits zero!
        </p>
        <button type="button" onClick={start} className="gradient-btn px-7 py-3">
          Start Challenge
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5 text-center">
      <div className="flex items-center justify-between text-sm font-bold">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
          <Timer className="h-4 w-4" /> {timeLeft}s left
        </span>
        <span className="rounded-full bg-indigo-100 px-3 py-1 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
          Score: {score * 10} pts
        </span>
      </div>

      {finished ? (
        <div className="space-y-4 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 p-8 text-white">
          <Trophy className="mx-auto h-10 w-10" />
          <h3 className="text-2xl font-extrabold">Time&apos;s Up!</h3>
          <p className="text-sm font-medium">
            You solved {score} out of {attempted} problems correctly! Points saved.
          </p>
          <button
            type="button"
            onClick={start}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-orange-600"
          >
            <RefreshCw className="h-4 w-4" /> Play Again
          </button>
        </div>
      ) : (
        <>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 py-10 text-4xl font-extrabold text-slate-900 dark:border-slate-800 dark:bg-slate-950/60 dark:text-white">
            {question.text}
          </div>
          {feedback && (
            <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400">{feedback}</p>
          )}
          <div className="mx-auto grid max-w-md grid-cols-2 gap-3">
            {question.options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => pick(opt)}
                className="rounded-xl border border-slate-200 bg-white py-4 text-lg font-extrabold text-slate-800 transition hover:border-amber-400 hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:border-amber-500"
              >
                {opt}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// --- 4. Science Quiz Game ---
function ScienceQuizGame({ onSaveScore }) {
  const [questions, setQuestions] = useState([]);
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [selected, setSelected] = useState(null);
  const [done, setDone] = useState(false);

  const load = () => {
    setDone(false);
    setIdx(0);
    setScore(0);
    setSelected(null);
    api
      .getScienceQuestions()
      .then((res) => setQuestions((res.questions || []).slice(0, 5)))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  if (!questions.length) {
    return <p className="text-center text-sm text-slate-500">Loading science questions...</p>;
  }

  const current = questions[idx];

  const choose = (optIdx) => {
    if (selected !== null) return;
    setSelected(optIdx);
    if (optIdx === current.correct_index) {
      setScore((s) => s + 1);
    }
  };

  const next = async () => {
    if (idx + 1 >= questions.length) {
      setDone(true);
      await onSaveScore('science_quiz', score * 20, questions.length * 20, {
        correct: score,
        total: questions.length,
      });
    } else {
      setIdx((i) => i + 1);
      setSelected(null);
    }
  };

  if (done) {
    return (
      <div className="space-y-4 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 p-8 text-center text-white">
        <CheckCircle2 className="mx-auto h-12 w-12" />
        <h3 className="text-2xl font-extrabold">
          Science Score: {score} / {questions.length}
        </h3>
        <p className="text-sm text-emerald-100">Great job! Your points have been saved.</p>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-teal-700"
        >
          <RefreshCw className="h-4 w-4" /> Play Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs font-bold">
        <span className="text-slate-500 dark:text-slate-400">
          Question {idx + 1} of {questions.length}
        </span>
        <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
          Correct: {score}
        </span>
      </div>

      <h3 className="text-lg font-bold text-slate-900 dark:text-white">{current.question}</h3>

      <div className="grid gap-3 sm:grid-cols-2">
        {current.options.map((opt, optIdx) => {
          let cls =
            'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-teal-400 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100';
          if (selected !== null) {
            if (optIdx === current.correct_index) {
              cls = 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200';
            } else if (optIdx === selected) {
              cls = 'border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200';
            }
          }
          return (
            <button
              key={optIdx}
              type="button"
              onClick={() => choose(optIdx)}
              className={`rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${cls}`}
            >
              {opt}
            </button>
          );
        })}
      </div>

      {selected !== null && (
        <div className="flex flex-col justify-between gap-3 rounded-xl bg-slate-100/80 p-3.5 sm:flex-row sm:items-center dark:bg-slate-800/80">
          <p className="text-xs text-slate-700 dark:text-slate-200">{current.explanation}</p>
          <button type="button" onClick={next} className="gradient-btn shrink-0">
            {idx + 1 >= questions.length ? 'Finish & Save' : 'Next Question'}
          </button>
        </div>
      )}
    </div>
  );
}

export default function GamesPage() {
  const [activeGame, setActiveGame] = useState('word_guess');
  const [history, setHistory] = useState([]);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const { updateUserState } = useAuth();

  const loadHistory = () => {
    api.getGameHistory().then(setHistory).catch(() => {});
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleSaveScore = async (game_type, score, max_score, details = {}) => {
    setError('');
    try {
      const res = await api.submitGameScore({ game_type, score, max_score, details });
      updateUserState({
        total_points: res.new_total_points,
        current_streak: res.current_streak,
      });
      setToast(`+${res.points_earned} learning points earned!`);
      setTimeout(() => setToast(''), 4000);
      loadHistory();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900 dark:text-white">
              <Gamepad2 className="h-7 w-7 text-violet-600 dark:text-violet-400" />
              Educational Games Hub
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Play interactive brain games to reinforce concepts and earn bonus learning points.
            </p>
          </div>
          {toast && (
            <div className="animate-fade-in-up inline-flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-2 text-xs font-bold text-white shadow-lg">
              <Trophy className="h-4 w-4" /> {toast}
            </div>
          )}
        </div>

        <ErrorBanner message={error} onDismiss={() => setError('')} />

        {/* Game Selector Tabs */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {GAMES.map(({ id, title, desc, icon: Icon, color }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveGame(id)}
              className={`glass-card flex items-start gap-3 p-4 text-left transition ${
                activeGame === id
                  ? 'border-indigo-500 ring-2 ring-indigo-500/25 dark:border-violet-500'
                  : 'hover:border-indigo-300'
              }`}
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${color} text-white shadow`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{title}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                  {desc}
                </p>
              </div>
            </button>
          ))}
        </div>

        {/* Active Game Arena */}
        <div className="glass-card p-6 sm:p-8">
          {activeGame === 'word_guess' && <WordGuessGame onSaveScore={handleSaveScore} />}
          {activeGame === 'memory_match' && <MemoryMatchGame onSaveScore={handleSaveScore} />}
          {activeGame === 'math_challenge' && <MathChallengeGame onSaveScore={handleSaveScore} />}
          {activeGame === 'science_quiz' && <ScienceQuizGame onSaveScore={handleSaveScore} />}
        </div>

        {/* Recent Game Scores */}
        <div className="glass-card p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Recent Game Scores</h2>
          {history.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
              Finish any game above to save your score and earn points!
            </p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {history.slice(0, 6).map((row) => (
                <div
                  key={row.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {row.game_label}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Score: {row.score} / {row.max_score}
                    </p>
                  </div>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                    +{row.points_earned} pts
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

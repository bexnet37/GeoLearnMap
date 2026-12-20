import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Flame,
  HelpCircle,
  MapPin,
  RotateCcw,
  Shield,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import type { LoadedCountryDataset } from '../../data/countries/registry';
import { useMapStore } from '../../store/useMapStore';
import { useQuizStore } from '../../store/useQuizStore';
import { useUiStore } from '../../store/useUiStore';
import { useUserStore } from '../../store/useUserStore';
import type { QuizMode, QuizQuestion } from '../../types/quiz';
import { CategoryBadge } from '../common/CategoryBadge';
import { ClueImageCard } from '../common/ClueVisualFallback';

interface ChampionTrainerProps {
  dataset: LoadedCountryDataset;
}

const ISLAND_OPTIONS = [
  'Alle Inseln',
  'Java',
  'Sumatra',
  'Bali & Nusa Tenggara',
  'Kalimantan',
  'Sulawesi',
  'Maluku',
  'Papua',
];

const ISLAND_CAMERA: Record<string, { center: [number, number]; zoom: number }> = {
  'Alle Inseln': { center: [117.5, -2.2], zoom: 4.8 },
  Java: { center: [110.0, -7.2], zoom: 6.7 },
  Sumatra: { center: [101.2, -0.3], zoom: 5.7 },
  'Bali & Nusa Tenggara': { center: [119.5, -8.9], zoom: 6.4 },
  Kalimantan: { center: [114.2, -0.4], zoom: 5.9 },
  Sulawesi: { center: [121.3, -2.1], zoom: 6.1 },
  Maluku: { center: [128.5, -3.0], zoom: 6.1 },
  Papua: { center: [136.5, -4.2], zoom: 5.8 },
};

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function ChampionTrainer({ dataset }: ChampionTrainerProps) {
  const appMode = useUiStore((s) => s.appMode);
  const setAppMode = useUiStore((s) => s.setAppMode);
  const requestFlyTo = useMapStore((s) => s.requestFlyTo);

  const {
    phase,
    mode,
    islandFilter,
    questions,
    currentIndex,
    score,
    streak,
    bestStreak,
    attempts,
    lastAttempt,
    showHint,
    startSession,
    nextQuestion,
    revealHint,
    resetToSetup,
  } = useQuizStore();

  const { quizHighscores, bestStreakOverall, totalQuizCorrect, totalQuizRoundsPlayed, recordQuizResult } =
    useUserStore();

  const [selectedMode, setSelectedMode] = useState<QuizMode>('meta-guess');
  const [selectedIsland, setSelectedIsland] = useState<string>('Alle Inseln');
  const [roundCount, setRoundCount] = useState<number>(8);
  const [savedSummaryForRun, setSavedSummaryForRun] = useState(false);

  // Record finished session to localStorage once
  useEffect(() => {
    if (phase === 'summary' && !savedSummaryForRun && attempts.length > 0) {
      setSavedSummaryForRun(true);
      const correctCount = attempts.filter((a) => a.isCorrect).length;
      recordQuizResult({
        mode,
        islandFilter,
        score,
        maxScore: attempts.length * 5000,
        correctCount,
        totalRounds: attempts.length,
        bestStreak,
        date: new Date().toISOString(),
      });
    }
    if (phase !== 'summary' && savedSummaryForRun) {
      setSavedSummaryForRun(false);
    }
  }, [phase, savedSummaryForRun, attempts, mode, islandFilter, score, bestStreak, recordQuizResult]);

  // Enter hotkey to advance during feedback
  useEffect(() => {
    if (appMode !== 'quiz' || phase !== 'feedback') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        nextQuestion();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [appMode, phase, nextQuestion]);

  if (appMode !== 'quiz') return null;

  const handleStart = () => {
    let generated: QuizQuestion[] = [];

    if (selectedMode === 'meta-guess') {
      const pool = dataset.clues.filter(
        (c) =>
          c.provinceIds &&
          c.provinceIds.length > 0 &&
          (selectedIsland === 'Alle Inseln' || c.islandGroup === selectedIsland),
      );
      const picked = shuffle(pool.length >= 3 ? pool : dataset.clues).slice(0, roundCount);
      generated = picked.map((clue) => ({
        id: `q-${clue.id}-${Date.now()}`,
        mode: 'meta-guess',
        targetId: clue.id,
        clueId: clue.id,
        promptTitle: clue.title,
        promptSubtitle: clue.subtitle,
        targetCenter: clue.focusPoint,
        targetProvinceIds: clue.provinceIds,
        explanation: `${clue.regionLabel}: ${clue.summary}`,
        islandGroup: clue.islandGroup,
      }));
    } else if (selectedMode === 'province-drill') {
      const pool = dataset.adminIndex.provinces.filter(
        (p) => selectedIsland === 'Alle Inseln' || p.islandGroup === selectedIsland,
      );
      const picked = shuffle(pool).slice(0, Math.min(roundCount, pool.length));
      generated = picked.map((prov) => ({
        id: `q-${prov.id}-${Date.now()}`,
        mode: 'province-drill',
        targetId: prov.id,
        adminLevel: 1,
        promptTitle: prov.name,
        promptSubtitle: `Provinsi · ${prov.islandGroup}`,
        targetCenter: prov.center,
        targetBbox: prov.bbox,
        explanation: `${prov.name} (${prov.id}) liegt in der Inselgruppe ${prov.islandGroup}.`,
        islandGroup: prov.islandGroup,
      }));
    } else {
      const pool = dataset.adminIndex.kabupatens.filter(
        (k) => selectedIsland === 'Alle Inseln' || k.islandGroup === selectedIsland,
      );
      const picked = shuffle(pool).slice(0, Math.min(roundCount, pool.length));
      generated = picked.map((kab) => ({
        id: `q-${kab.id}-${Date.now()}`,
        mode: 'kabupaten-drill',
        targetId: kab.id,
        adminLevel: 2,
        promptTitle: kab.name,
        promptSubtitle: `${kab.adminType} in ${kab.provinceName}`,
        targetCenter: kab.center,
        targetBbox: kab.bbox,
        explanation: `${kab.adminType} ${kab.name} gehört zur Provinz ${kab.provinceName} (${kab.islandGroup}).`,
        islandGroup: kab.islandGroup,
      }));
    }

    const cam = ISLAND_CAMERA[selectedIsland] || ISLAND_CAMERA['Alle Inseln'];
    requestFlyTo({ center: cam.center, zoom: cam.zoom, duration: 850 });
    startSession({
      mode: selectedMode,
      islandFilter: selectedIsland,
      questions: generated,
    });
  };

  // === SETUP PHASE ===
  if (phase === 'setup') {
    const accuracy =
      totalQuizRoundsPlayed > 0
        ? Math.round((totalQuizCorrect / totalQuizRoundsPlayed) * 100)
        : 0;

    return (
      <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center p-4">
        <div
          id="quiz-setup-card"
          className="glass-panel-strong animate-fade-scale pointer-events-auto w-full max-w-xl rounded-2xl p-6 text-xs text-slate-200"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300 border border-amber-400/35">
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  Champion-Trainer · Indonesien
                </h2>
                <p className="text-xs text-slate-400">
                  Trainiere Regionen-Metas, alle 38 Provinzen und 515 Kabupatens direkt auf der Karte.
                </p>
              </div>
            </div>
          </div>

          {/* Persistent Stats Strip */}
          <div className="mt-4 grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-white/8 bg-slate-900/65 p-2.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">
                Trefferquote
              </div>
              <div className="mt-0.5 font-mono-tech text-base font-bold text-emerald-300">
                {accuracy}%
              </div>
            </div>
            <div className="rounded-xl border border-white/8 bg-slate-900/65 p-2.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">
                Bester Streak
              </div>
              <div className="mt-0.5 flex items-center gap-1 font-mono-tech text-base font-bold text-amber-300">
                <Flame className="h-4 w-4" />
                {bestStreakOverall}
              </div>
            </div>
            <div className="rounded-xl border border-white/8 bg-slate-900/65 p-2.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">
                Highscore
              </div>
              <div className="mt-0.5 font-mono-tech text-base font-bold text-sky-300">
                {quizHighscores[0]?.score.toLocaleString('de-DE') || '—'}
              </div>
            </div>
          </div>

          {/* Mode Selection */}
          <div className="mt-5">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              1. Trainingsmodus wählen
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {[
                {
                  id: 'meta-guess' as QuizMode,
                  title: 'Meta-Guess',
                  desc: 'Clue & Bild sehen → richtige Region klicken',
                  icon: Sparkles,
                },
                {
                  id: 'province-drill' as QuizMode,
                  title: 'Provinz-Drill',
                  desc: '38 Provinsi-Namen blind auf der Karte treffen',
                  icon: Shield,
                },
                {
                  id: 'kabupaten-drill' as QuizMode,
                  title: 'Kabupaten-Drill',
                  desc: '515 Kabupatens & Kota (Pro-Modus)',
                  icon: MapPin,
                },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = selectedMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setSelectedMode(opt.id);
                      if (opt.id === 'kabupaten-drill' && selectedIsland === 'Alle Inseln') {
                        setSelectedIsland('Java');
                      }
                    }}
                    className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                      active
                        ? 'border-amber-400/50 bg-amber-500/15 text-white'
                        : 'border-white/10 bg-slate-900/60 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 ${active ? 'text-amber-300' : 'text-slate-400'}`}
                    />
                    <div className="mt-1.5 font-semibold">{opt.title}</div>
                    <div className="mt-0.5 text-[11px] leading-snug text-slate-400">
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Region Filter */}
          <div className="mt-4">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              2. Insel-Region eingrenzen
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ISLAND_OPTIONS.map((isl) => (
                <button
                  key={isl}
                  type="button"
                  onClick={() => setSelectedIsland(isl)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                    selectedIsland === isl
                      ? 'border-emerald-400/45 bg-emerald-500/20 text-emerald-200'
                      : 'border-white/10 bg-slate-900/60 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {isl}
                </button>
              ))}
            </div>
          </div>

          {/* Round Count & Start */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-400">Runden:</span>
              {[5, 8, 12].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRoundCount(n)}
                  className={`rounded-lg px-2.5 py-1 font-mono-tech text-xs font-semibold cursor-pointer ${
                    roundCount === n
                      ? 'bg-white/15 text-white'
                      : 'bg-white/5 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAppMode('explore')}
                className="rounded-xl px-3 py-2 text-xs text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                Zurück zum Atlas
              </button>
              <button
                id="btn-quiz-start"
                type="button"
                onClick={handleStart}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2 text-xs font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-300 cursor-pointer"
              >
                <span>Session starten</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // === SUMMARY PHASE ===
  if (phase === 'summary') {
    const correctCount = attempts.filter((a) => a.isCorrect).length;
    const maxScore = attempts.length * 5000;
    const pct = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;

    return (
      <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center p-4">
        <div className="glass-panel-strong animate-fade-scale pointer-events-auto w-full max-w-lg rounded-2xl p-6 text-xs text-slate-200">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300 border border-emerald-400/35">
              <Award className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Training abgeschlossen!
              </h2>
              <p className="text-slate-400">
                {correctCount} von {attempts.length} Volltreffern · Bester Streak: {bestStreak}
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-4 text-center">
            <div className="font-mono-tech text-3xl font-bold text-emerald-200">
              {score.toLocaleString('de-DE')} / {maxScore.toLocaleString('de-DE')}
            </div>
            <div className="mt-1 text-xs text-emerald-300">
              {pct}% Champion-Wertung (in localStorage gespeichert)
            </div>
          </div>

          <div className="mt-4 max-h-52 space-y-1.5 overflow-y-auto pr-1">
            {attempts.map((a, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between rounded-xl border border-white/8 bg-slate-900/60 px-3 py-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {a.isCorrect ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                  )}
                  <span className="truncate font-medium text-white">{a.promptTitle}</span>
                </div>
                <div className="ml-3 shrink-0 font-mono-tech text-[11px] text-slate-300">
                  {a.isCorrect ? 'Treffer' : `${a.distanceKm} km`} ·{' '}
                  <span className="text-emerald-300">{a.points}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 flex justify-end gap-2 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={() => {
                resetToSetup();
                setAppMode('explore');
              }}
              className="rounded-xl px-3.5 py-2 text-slate-300 hover:bg-white/10 cursor-pointer"
            >
              Zurück zum Atlas
            </button>
            <button
              type="button"
              onClick={resetToSetup}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Neue Session
            </button>
          </div>
        </div>
      </div>
    );
  }

  // === PLAYING & FEEDBACK HUD (Compact Floating Top-Center Card) ===
  const currentQ = questions[currentIndex];
  if (!currentQ) return null;
  const activeClue = currentQ.clueId
    ? dataset.clues.find((c) => c.id === currentQ.clueId)
    : undefined;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[4.5rem] z-30 flex justify-center px-3">
      <div
        id="quiz-active-hud"
        className="glass-panel-strong pointer-events-auto w-full max-w-xl rounded-2xl p-3.5 text-xs text-slate-100"
      >
        {/* Top Telemetry Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-amber-500/20 px-2 py-0.5 font-mono-tech text-[11px] font-bold text-amber-200">
              Runde {currentIndex + 1}/{questions.length}
            </span>
            <span className="text-[11px] text-slate-400">
              {mode === 'meta-guess'
                ? 'Meta-Guess'
                : mode === 'province-drill'
                  ? 'Provinz-Drill'
                  : 'Kabupaten-Drill'}
            </span>
          </div>

          <div className="flex items-center gap-3 font-mono-tech">
            <span className="inline-flex items-center gap-1 text-amber-300">
              <Flame className="h-3.5 w-3.5" />
              {streak}
            </span>
            <span className="font-bold text-emerald-300">
              {score.toLocaleString('de-DE')} Pkt
            </span>
            <button
              type="button"
              onClick={resetToSetup}
              className="rounded-md bg-white/5 px-2 py-0.5 text-[10px] font-sans text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              Beenden
            </button>
          </div>
        </div>

        {/* Prompt Body */}
        <div className="mt-2.5 flex flex-col gap-3 sm:flex-row sm:items-center">
          {activeClue?.images[0] && (
            <div className="w-full shrink-0 sm:w-44">
              <ClueImageCard
                image={activeClue.images[0]}
                category={activeClue.category}
                title={activeClue.title}
                heightClass="h-24"
                compact
              />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              {activeClue && <CategoryBadge category={activeClue.category} compact />}
              {phase === 'playing' && (
                <span className="text-[11px] text-amber-200">
                  Klicke auf die richtige Region auf der Karte!
                </span>
              )}
            </div>

            <h3 className="mt-1 font-display text-base font-bold text-white">
              {currentQ.promptTitle}
            </h3>

            {showHint && currentQ.promptSubtitle && (
              <p className="mt-1 text-[11px] text-sky-300">
                Hinweis: {currentQ.promptSubtitle}
              </p>
            )}

            {phase === 'playing' && !showHint && currentQ.promptSubtitle && (
              <button
                type="button"
                onClick={revealHint}
                className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-sky-300 cursor-pointer"
              >
                <HelpCircle className="h-3 w-3" />
                Hinweis anzeigen
              </button>
            )}
          </div>
        </div>

        {/* Instant Feedback Strip */}
        {phase === 'feedback' && lastAttempt && (
          <div
            className={`mt-3 rounded-xl border p-3 ${
              lastAttempt.isCorrect
                ? 'border-emerald-400/40 bg-emerald-500/15'
                : 'border-rose-400/40 bg-rose-500/15'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold">
                {lastAttempt.isCorrect ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                ) : (
                  <XCircle className="h-4 w-4 text-rose-300" />
                )}
                <span className="text-white">
                  {lastAttempt.isCorrect
                    ? 'Volltreffer!'
                    : `Daneben (${lastAttempt.distanceKm} km entfernt${
                        lastAttempt.clickedFeatureName
                          ? ` · geklickt: ${lastAttempt.clickedFeatureName}`
                          : ''
                      })`}
                </span>
              </div>
              <span className="font-mono-tech font-bold text-emerald-200">
                +{lastAttempt.points} Pkt
              </span>
            </div>

            <p className="mt-1.5 leading-relaxed text-slate-200">{currentQ.explanation}</p>

            <div className="mt-2.5 flex justify-end">
              <button
                id="btn-quiz-next"
                type="button"
                onClick={nextQuestion}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-slate-200 cursor-pointer"
              >
                <span>
                  {currentIndex + 1 >= questions.length
                    ? 'Auswertung anzeigen'
                    : 'Nächste Frage'}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

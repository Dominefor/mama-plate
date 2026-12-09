import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { WARMUP_ROUTINES } from '../data/everydayHelpers';
import { WarmupRoutine } from '../types/nutrition';
import { formatSecondsClock } from '../utils/formatters';
import { playTimerDoneChime, playWaterGoalChime } from '../utils/sound';

interface WarmupPanelProps {
  soundEnabled: boolean;
  warmupDoneToday: boolean;
  onCompleteWarmup: () => void;
}

export const WarmupPanel: React.FC<WarmupPanelProps> = ({
  soundEnabled,
  warmupDoneToday,
  onCompleteWarmup,
}) => {
  const [activeRoutine, setActiveRoutine] = useState<WarmupRoutine | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [remainingSec, setRemainingSec] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [endsAtMs, setEndsAtMs] = useState<number | null>(null);
  const [finishedRoutineTitle, setFinishedRoutineTitle] = useState<string | null>(null);

  const currentExercise = activeRoutine ? activeRoutine.exercises[stepIdx] : null;

  useEffect(() => {
    if (!isRunning || endsAtMs === null) return;

    const tick = () => {
      const left = Math.max(0, Math.ceil((endsAtMs - Date.now()) / 1000));
      setRemainingSec(left);
      if (left <= 0) {
        setIsRunning(false);
        setEndsAtMs(null);
        if (soundEnabled) {
          playTimerDoneChime();
        }
      }
    };

    tick();
    const id = window.setInterval(tick, 400);
    return () => window.clearInterval(id);
  }, [isRunning, endsAtMs, soundEnabled]);

  const startRoutine = (routine: WarmupRoutine) => {
    setFinishedRoutineTitle(null);
    setActiveRoutine(routine);
    setStepIdx(0);
    const firstSec = routine.exercises[0].seconds;
    setRemainingSec(firstSec);
    setEndsAtMs(Date.now() + firstSec * 1000);
    setIsRunning(true);
  };

  const goToStep = (nextIndex: number) => {
    if (!activeRoutine) return;
    const bounded = Math.max(0, Math.min(activeRoutine.exercises.length - 1, nextIndex));
    const sec = activeRoutine.exercises[bounded].seconds;
    setStepIdx(bounded);
    setRemainingSec(sec);
    setEndsAtMs(Date.now() + sec * 1000);
    setIsRunning(true);
  };

  const togglePause = () => {
    if (isRunning) {
      setIsRunning(false);
      setEndsAtMs(null);
    } else if (remainingSec > 0) {
      setEndsAtMs(Date.now() + remainingSec * 1000);
      setIsRunning(true);
    }
  };

  const finishRoutine = () => {
    if (!activeRoutine) return;
    const title = activeRoutine.title;
    setIsRunning(false);
    setEndsAtMs(null);
    setActiveRoutine(null);
    setFinishedRoutineTitle(title);
    onCompleteWarmup();
    if (soundEnabled) {
      playWaterGoalChime();
    }
  };

  if (activeRoutine && currentExercise) {
    const isLast = stepIdx === activeRoutine.exercises.length - 1;
    const stepProgressPct = Math.min(
      100,
      Math.round(((currentExercise.seconds - remainingSec) / currentExercise.seconds) * 100)
    );

    return (
      <section className="rounded-3xl bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] p-5 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEAE0] dark:border-[#33302B] pb-4">
          <div>
            <div className="text-xs sm:text-sm font-semibold text-[#2F6B4B] dark:text-[#6BB68B] tabular-nums">
              {activeRoutine.title} · Шаг {stepIdx + 1} из {activeRoutine.exercises.length}
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] mt-0.5">
              {currentExercise.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              setIsRunning(false);
              setEndsAtMs(null);
              setActiveRoutine(null);
            }}
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[#E6E0D4] dark:border-[#33302B] text-sm font-semibold text-[#5E584F] dark:text-[#B8B1A6] hover:text-[#1F1D1A] dark:hover:text-[#F2EFE9] cursor-pointer"
          >
            Выйти
          </button>
        </div>

        {/* Таймер шага */}
        <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#25221E] border border-[#EFEAE0] dark:border-[#33302B] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-[#5E584F] dark:text-[#B8B1A6]">
              {remainingSec === 0 ? 'Время упражнения вышло — можно переходить дальше' : 'Осталось времени'}
            </div>
            <div className="text-4xl font-bold text-[#2F6B4B] dark:text-[#6BB68B] tabular-nums mt-1">
              {formatSecondsClock(remainingSec)}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={togglePause}
              disabled={remainingSec === 0}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#2F6B4B] hover:bg-[#25573C] disabled:opacity-45 text-white px-4 py-2 text-sm font-semibold cursor-pointer"
            >
              {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isRunning ? 'Пауза' : 'Продолжить'}
            </button>
            <button
              type="button"
              onClick={() => goToStep(stepIdx)}
              aria-label="Начать шаг заново"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[#D9D1C3] dark:border-[#3A352E] bg-white dark:bg-[#201E1B] text-[#5E584F] dark:text-[#B8B1A6] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="h-2 w-full rounded-full bg-[#EFEAE0] dark:bg-[#2C2924] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#2F6B4B] dark:bg-[#6BB68B] transition-all duration-300"
            style={{ width: `${stepProgressPct}%` }}
          />
        </div>

        {/* Инструкция */}
        <div className="space-y-3">
          <p className="text-base sm:text-lg text-[#1F1D1A] dark:text-[#F2EFE9] leading-relaxed">
            {currentExercise.instruction}
          </p>
          <div className="rounded-2xl bg-[#F4F7F4] dark:bg-[#1E2922] border border-[#DCE6DC] dark:border-[#2E3F34] p-4 text-sm text-[#234E36] dark:text-[#96D1AE]">
            <strong>Бережно:</strong> {currentExercise.gentleTip}
          </div>
        </div>

        {/* Навигация по упражнениям */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EFEAE0] dark:border-[#33302B]">
          <button
            type="button"
            onClick={() => goToStep(stepIdx - 1)}
            disabled={stepIdx === 0}
            className="min-h-[48px] inline-flex items-center gap-1.5 rounded-xl border border-[#E6E0D4] dark:border-[#33302B] px-4 py-2 text-sm font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            Назад
          </button>

          {isLast ? (
            <button
              type="button"
              onClick={finishRoutine}
              className="flex-1 sm:flex-initial min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#2F6B4B] hover:bg-[#25573C] text-white px-6 py-2.5 text-sm sm:text-base font-semibold cursor-pointer"
            >
              <Check className="w-5 h-5" />
              Завершить и отметить движение
            </button>
          ) : (
            <button
              type="button"
              onClick={() => goToStep(stepIdx + 1)}
              className="flex-1 sm:flex-initial min-h-[48px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2F6B4B] hover:bg-[#25573C] text-white px-6 py-2.5 text-sm sm:text-base font-semibold cursor-pointer"
            >
              Следующее упражнение
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      {finishedRoutineTitle && (
        <div className="rounded-2xl bg-[#EBF5EE] dark:bg-[#1E2E23] border border-[#2F6B4B]/40 p-4 flex items-center gap-3 text-sm sm:text-base font-semibold text-[#234E36] dark:text-[#9CE0B8]">
          <Sparkles className="w-5 h-5 shrink-0" />
          <span>
            «{finishedRoutineTitle}» выполнена! Мы уже отметили сегодняшнюю разминку в вашей тарелке дня.
          </span>
        </div>
      )}

      {warmupDoneToday && !finishedRoutineTitle && (
        <div className="rounded-2xl bg-[#FDF5F1] dark:bg-[#2B201B] border border-[#ECD3C6] dark:border-[#4D3428] px-4 py-3 flex items-center gap-2.5 text-sm font-medium text-[#7A3519] dark:text-[#F0B499]">
          <Heart className="w-4 h-4 text-[#B85D38] dark:text-[#E08A63] fill-current shrink-0" />
          <span>Сегодня движение уже отмечено. При желании можно сделать ещё один короткий комплекс для настроения.</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {WARMUP_ROUTINES.map((routine) => (
          <div
            key={routine.id}
            className="rounded-3xl border border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#201E1B] p-5 sm:p-6 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#2F6B4B] dark:text-[#6BB68B] tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {routine.totalMinutes} минут
                </span>
                <span>{routine.exercises.length} простых шагов</span>
              </div>

              <h3 className="text-lg sm:text-xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                {routine.title}
              </h3>

              <p className="text-sm text-[#4A453D] dark:text-[#D1CBBF] leading-relaxed">
                {routine.subtitle}
              </p>

              <p className="text-xs text-[#5E584F] dark:text-[#B8B1A6]">
                Когда лучше: {routine.whenToDo}
              </p>
            </div>

            <button
              type="button"
              onClick={() => startRoutine(routine)}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#2F6B4B] hover:bg-[#25573C] text-white font-semibold px-4 py-2.5 transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4" />
              Начать разминку
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

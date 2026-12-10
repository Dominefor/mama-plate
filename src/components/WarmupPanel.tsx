import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Heart,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { EXERCISE_GUIDELINES, WARMUP_ROUTINES } from '../data/everydayHelpers';
import { DailyProgress, WarmupRoutine } from '../types/nutrition';
import { formatSecondsClock, getDateKeyDaysAgo } from '../utils/formatters';
import { playTimerDoneChime, playWaterGoalChime } from '../utils/sound';

interface WarmupPanelProps {
  soundEnabled: boolean;
  warmupDoneToday: boolean;
  dailyProgressByDate: Record<string, DailyProgress>;
  onCompleteWarmup: (isStrength?: boolean) => void;
}

export const WarmupPanel: React.FC<WarmupPanelProps> = ({
  soundEnabled,
  warmupDoneToday,
  dailyProgressByDate,
  onCompleteWarmup,
}) => {
  const [activeRoutine, setActiveRoutine] = useState<WarmupRoutine | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [remainingSec, setRemainingSec] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [endsAtMs, setEndsAtMs] = useState<number | null>(null);
  const [finishedRoutineTitle, setFinishedRoutineTitle] = useState<string | null>(null);
  const [finishedWasStrength, setFinishedWasStrength] = useState(false);

  const currentExercise = activeRoutine ? activeRoutine.exercises[stepIdx] : null;

  const weeklyCounts = useMemo(() => {
    let movementDays = 0;
    let strengthDays = 0;
    for (let i = 0; i < 7; i += 1) {
      const key = getDateKeyDaysAgo(i);
      const day = dailyProgressByDate[key];
      if (!day) continue;
      if (day.warmupDone || day.plateChecks?.gentleWalk) {
        movementDays += 1;
      }
      if (day.strengthDone) {
        strengthDays += 1;
      }
    }
    return { movementDays, strengthDays };
  }, [dailyProgressByDate]);

  const strengthRoutines = useMemo(
    () => WARMUP_ROUTINES.filter((r) => Boolean(r.isStrength)),
    []
  );
  const dailyWarmups = useMemo(
    () => WARMUP_ROUTINES.filter((r) => !r.isStrength),
    []
  );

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
    setFinishedWasStrength(false);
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
    const wasStrength = Boolean(activeRoutine.isStrength);
    setIsRunning(false);
    setEndsAtMs(null);
    setActiveRoutine(null);
    setFinishedRoutineTitle(title);
    setFinishedWasStrength(wasStrength);
    onCompleteWarmup(wasStrength);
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
            className="min-h-[44px] px-3.5 py-1.5 rounded-xl border border-[#E6E0D4] dark:border-[#33302B] text-sm font-semibold text-[#5E584F] dark:text-[#B8B1A6] hover:text-[#1F1D1A] dark:hover:text-[#F2EFE9] cursor-pointer"
          >
            Выйти
          </button>
        </div>

        {/* Таймер шага */}
        <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#25221E] border border-[#EFEAE0] dark:border-[#33302B] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-[#5E584F] dark:text-[#B8B1A6]">
              {remainingSec === 0
                ? 'Время упражнения вышло — можно переходить дальше'
                : 'Осталось времени'}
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
              Завершить и отметить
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
    <div className="space-y-8">
      {/* Спокойная сводка за 7 дней */}
      <section className="rounded-3xl bg-[#F4F1EA] dark:bg-[#221F1B] border border-[#E6E0D4] dark:border-[#33302B] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#2F6B4B] dark:text-[#6BB68B]">
            <Activity className="w-4 h-4" />
            <span>Ритм за последние 7 дней (чтобы одежда сидела свободно)</span>
          </div>
          <p className="text-sm text-[#4A453D] dark:text-[#D1CBBF]">
            Спокойный тонус 2–3 раза в неделю удерживает мышцы и обмен веществ, а ежедневная ходьба убирает нагрузку с животика.
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0 tabular-nums">
          <div className="rounded-2xl bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] px-4 py-2.5 min-w-[140px]">
            <div className="text-xs text-[#5E584F] dark:text-[#B8B1A6]">Тонус 8–10 мин</div>
            <div className="text-lg font-bold text-[#2F6B4B] dark:text-[#6BB68B]">
              {weeklyCounts.strengthDays} из 2–3
            </div>
          </div>
          <div className="rounded-2xl bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] px-4 py-2.5 min-w-[140px]">
            <div className="text-xs text-[#5E584F] dark:text-[#B8B1A6]">Любое движение</div>
            <div className="text-lg font-bold text-[#1F1D1A] dark:text-[#F2EFE9]">
              {weeklyCounts.movementDays} из 7 дней
            </div>
          </div>
        </div>
      </section>

      {finishedRoutineTitle && (
        <div className="rounded-2xl bg-[#EBF5EE] dark:bg-[#1E2E23] border border-[#2F6B4B]/40 p-4 flex items-center gap-3 text-sm sm:text-base font-semibold text-[#234E36] dark:text-[#9CE0B8]">
          <Sparkles className="w-5 h-5 shrink-0" />
          <span>
            «{finishedRoutineTitle}» выполнена!{' '}
            {finishedWasStrength
              ? 'Записали домашний тонус в недельный ритм и отметили движение дня.'
              : 'Мы уже отметили сегодняшнюю разминку в вашей тарелке дня.'}
          </span>
        </div>
      )}

      {warmupDoneToday && !finishedRoutineTitle && (
        <div className="rounded-2xl bg-[#FDF5F1] dark:bg-[#2B201B] border border-[#ECD3C6] dark:border-[#4D3428] px-4 py-3 flex items-center gap-2.5 text-sm font-medium text-[#7A3519] dark:text-[#F0B499]">
          <Heart className="w-4 h-4 text-[#B85D38] dark:text-[#E08A63] fill-current shrink-0" />
          <span>
            Сегодня движение уже отмечено. При желании можно выбрать ещё один спокойный комплекс для настроения.
          </span>
        </div>
      )}

      {/* Группа 1: Домашний тонус для удержания веса и животика */}
      <section className="space-y-3.5">
        <div>
          <h2 className="text-xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
            Для удержания веса и подтянутого животика (2–3 раза в неделю)
          </h2>
          <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6] mt-0.5">
            Со стулом и бутылочками воды по 0,5 л — бережно к коленям, шее и пояснице.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {strengthRoutines.map((routine) => (
            <div
              key={routine.id}
              className="rounded-3xl border border-[#CFE0D4] dark:border-[#2E4234] bg-[#F8FBF9] dark:bg-[#1B231E] p-5 sm:p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#2F6B4B] dark:text-[#6BB68B] tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {routine.totalMinutes} минут · {routine.exercises.length} шагов
                  </span>
                  {routine.levelNote && <span>{routine.levelNote}</span>}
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
                Начать с таймером
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Группа 2: Быстрые ежедневные разминки на 4–5 минут */}
      <section className="space-y-3.5">
        <div>
          <h2 className="text-xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
            Быстрая разминка на каждый день (4–5 минут)
          </h2>
          <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6] mt-0.5">
            Чтобы проснуться утром, убрать тяжесть после еды или спокойно уснуть вечером.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {dailyWarmups.map((routine) => (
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
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#2F6B4B] text-[#2F6B4B] dark:text-[#6BB68B] hover:bg-[#F1F6F2] dark:hover:bg-[#1E2B22] font-semibold px-4 py-2.5 transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Начать разминку
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Группа 3: Понятные правила тренировок без перегрузки */}
      <section className="space-y-3.5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#2F6B4B] dark:text-[#6BB68B]" />
          <h2 className="text-xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
            Памятка по движениям: просто и без вреда для суставов
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {EXERCISE_GUIDELINES.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#201E1B] p-5 space-y-2"
            >
              <h3 className="text-base sm:text-lg font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                {item.title}
              </h3>
              <p className="text-sm font-semibold text-[#2F6B4B] dark:text-[#6BB68B]">
                {item.rule}
              </p>
              <p className="text-sm text-[#4A453D] dark:text-[#D1CBBF] leading-relaxed">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

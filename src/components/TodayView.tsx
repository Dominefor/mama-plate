import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CalendarRange,
  Check,
  Clock,
  Coffee,
  Droplets,
  GlassWater,
  Heart,
  HelpCircle,
  Lightbulb,
  Minus,
  Plus,
  RefreshCw,
  Ruler,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  User,
  Users,
  Utensils,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MEAL_LABELS, RECIPES } from '../data/recipes';
import { HEALTH_TIPS } from '../data/labelsAndTips';
import {
  getDailyWarmNote,
  MEAL_WARM_RESPONSES,
  PLATE_CHECK_WARM_NOTES,
} from '../data/warmMessages';
import {
  DailyProgress,
  DayOfWeekKey,
  ExtraSnackEntry,
  MacroValues,
  MealSlotType,
  NutrientKey,
  Recipe,
  WaistEntry,
  WaistFeeling,
  WeeklyPlan,
} from '../types/nutrition';
import { getCurrentDayKey, getDateKeyDaysAgo, getTimeGreeting } from '../utils/formatters';
import { assessRecipeForGout } from '../utils/goutRules';
import { playWaterGoalChime } from '../utils/sound';
import { CravingHelperSheet } from './CravingHelperSheet';
import { ExtraSnackSheet } from './ExtraSnackSheet';
import { RecipeImage } from './RecipeImage';
import { WeeklySummaryPanel } from './WeeklySummaryPanel';

interface TodayViewProps {
  portions: 1 | 2;
  onSetPortions: (p: 1 | 2) => void;
  sashaGoutMode: boolean;
  onToggleSashaGoutMode: () => void;
  onOpenGoutGuide: () => void;
  waterGoalMl: number;
  dailyTargets: MacroValues;
  soundEnabled: boolean;
  onToggleSound: () => void;
  todayProgress: DailyProgress;
  dailyProgressByDate: Record<string, DailyProgress>;
  waistHistory: WaistEntry[];
  weeklyPlan: WeeklyPlan;
  waterGoalJustReached: boolean;
  onDismissWaterCelebration: () => void;
  onAddWater: (ml: number) => void;
  onToggleMealEaten: (slot: MealSlotType) => void;
  onTogglePlateCheck: (key: keyof DailyProgress['plateChecks']) => void;
  onAddExtraSnack: (snack: Omit<ExtraSnackEntry, 'id' | 'createdAt'>) => void;
  onRemoveExtraSnack: (id: string) => void;
  onAddWaistEntry: (cm: number, feeling: WaistFeeling, note?: string) => void;
  onRemoveWaistEntry: (id: string) => void;
  onOpenRecipe: (recipe: Recipe) => void;
  onRequestReplaceMeal: (day: DayOfWeekKey, slot: MealSlotType) => void;
  onApplyLazyDay: () => void;
  onOpenSnacksTab: () => void;
  onOpenTipsTab: () => void;
  onOpenWarmupTab: () => void;
  onOpenTargetsModal: () => void;
  onOpenNutrientInfo: (key: NutrientKey) => void;
}

const SLOTS_ORDER: MealSlotType[] = ['breakfast', 'lunch', 'snack', 'dinner'];

export const TodayView: React.FC<TodayViewProps> = ({
  portions,
  onSetPortions,
  sashaGoutMode,
  onToggleSashaGoutMode,
  onOpenGoutGuide,
  waterGoalMl,
  dailyTargets,
  soundEnabled,
  onToggleSound,
  todayProgress,
  dailyProgressByDate,
  waistHistory,
  weeklyPlan,
  waterGoalJustReached,
  onDismissWaterCelebration,
  onAddWater,
  onToggleMealEaten,
  onTogglePlateCheck,
  onAddExtraSnack,
  onRemoveExtraSnack,
  onAddWaistEntry,
  onRemoveWaistEntry,
  onOpenRecipe,
  onRequestReplaceMeal,
  onApplyLazyDay,
  onOpenSnacksTab,
  onOpenTipsTab,
  onOpenWarmupTab,
  onOpenTargetsModal,
  onOpenNutrientInfo,
}) => {
  const todayDayKey = getCurrentDayKey();
  const todayMealsMap = weeklyPlan[todayDayKey];

  const todayRecipes = SLOTS_ORDER.map((slot) => {
    const recipe = RECIPES.find((r) => r.id === todayMealsMap[slot]) || RECIPES[0];
    return { slot, recipe };
  });

  const extraSnacks = todayProgress.extraSnacks || [];

  const mealEatenMacros = todayRecipes.reduce(
    (acc, { slot, recipe }) => {
      if (!todayProgress.eatenMeals.includes(slot)) return acc;
      return {
        protein: acc.protein + recipe.macros.protein,
        fat: acc.fat + recipe.macros.fat,
        carbs: acc.carbs + recipe.macros.carbs,
        fiber: acc.fiber + recipe.macros.fiber,
        kcal: acc.kcal + recipe.macros.kcal,
      };
    },
    { protein: 0, fat: 0, carbs: 0, fiber: 0, kcal: 0 }
  );

  const eatenMacros = extraSnacks.reduce(
    (acc, s) => ({
      protein: acc.protein + s.macros.protein,
      fat: acc.fat + s.macros.fat,
      carbs: acc.carbs + s.macros.carbs,
      fiber: acc.fiber + s.macros.fiber,
      kcal: acc.kcal + s.macros.kcal,
    }),
    mealEatenMacros
  );

  const plannedMacros = todayRecipes.reduce(
    (acc, { recipe }) => ({
      protein: acc.protein + recipe.macros.protein,
      fat: acc.fat + recipe.macros.fat,
      carbs: acc.carbs + recipe.macros.carbs,
      fiber: acc.fiber + recipe.macros.fiber,
      kcal: acc.kcal + recipe.macros.kcal,
    }),
    { protein: 0, fat: 0, carbs: 0, fiber: 0, kcal: 0 }
  );

  const waterPct = Math.min(100, Math.round((todayProgress.waterMl / waterGoalMl) * 100));
  const glassesCount = Math.round(todayProgress.waterMl / 250);
  const goalGlasses = Math.ceil(waterGoalMl / 250);

  const [subMode, setSubMode] = useState<'day' | 'week'>('day');
  const [tipOffset, setTipOffset] = useState(0);
  const [warmFeedback, setWarmFeedback] = useState<string | null>(null);
  const [greeting, setGreeting] = useState<string>(() => getTimeGreeting());
  const [extraSnackOpen, setExtraSnackOpen] = useState(false);
  const [cravingOpen, setCravingOpen] = useState(false);

  useEffect(() => {
    const updateGreeting = () => setGreeting(getTimeGreeting());
    updateGreeting();
    const timer = window.setInterval(updateGreeting, 60_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') updateGreeting();
    };
    window.addEventListener('focus', updateGreeting);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', updateGreeting);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const dayOfYear = Math.floor(
    (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24)
  );
  const currentTipIndex = (dayOfYear + tipOffset) % HEALTH_TIPS.length;
  const tipOfTheDay = HEALTH_TIPS[currentTipIndex];
  const dailyWarmNote = getDailyWarmNote(dayOfYear);

  const latestWaist = waistHistory.length > 0 ? waistHistory[waistHistory.length - 1] : null;
  const sevenDaysAgoKey = getDateKeyDaysAgo(7);
  const shouldSuggestWaistCheck = !latestWaist || latestWaist.date <= sevenDaysAgoKey;

  const handleToggleMealWithWarmth = (slot: MealSlotType, alreadyEaten: boolean) => {
    onToggleMealEaten(slot);
    if (!alreadyEaten) {
      const pool = MEAL_WARM_RESPONSES[slot];
      setWarmFeedback(pool[dayOfYear % pool.length]);
    }
  };

  const handleTogglePlateCheckWithWarmth = (
    key: keyof DailyProgress['plateChecks'],
    alreadyChecked: boolean
  ) => {
    onTogglePlateCheck(key);
    if (!alreadyChecked) {
      setWarmFeedback(PLATE_CHECK_WARM_NOTES[key]);
    }
  };

  return (
    <div className="space-y-8">
      {/* Приветствие, подрежим «На сегодня / Неделя и талия» и переключатель порций */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
            {greeting}
          </h1>
          <p className="text-[#5E584F] dark:text-[#B8B1A6] mt-1.5 max-w-2xl flex items-start gap-2">
            <Heart className="w-4 h-4 text-[#B85D38] dark:text-[#E08A63] fill-current shrink-0 mt-1" />
            <span>{dailyWarmNote}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start">
          {/* Подвкладка День / Неделя и талия */}
          <div
            className="inline-flex p-1.5 rounded-2xl bg-[#EFEAE0] dark:bg-[#24211D] border border-[#E6E0D4] dark:border-[#33302B]"
            role="tablist"
            aria-label="Режим просмотра"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subMode === 'day'}
              onClick={() => setSubMode('day')}
              className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                subMode === 'day'
                  ? 'bg-white dark:bg-[#322E28] text-[#1F1D1A] dark:text-[#F2EFE9] shadow-xs'
                  : 'text-[#5E584F] dark:text-[#B8B1A6] hover:text-[#1F1D1A] dark:hover:text-[#F2EFE9]'
              }`}
            >
              На сегодня
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subMode === 'week'}
              onClick={() => setSubMode('week')}
              className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                subMode === 'week'
                  ? 'bg-white dark:bg-[#322E28] text-[#1F1D1A] dark:text-[#F2EFE9] shadow-xs'
                  : 'text-[#5E584F] dark:text-[#B8B1A6] hover:text-[#1F1D1A] dark:hover:text-[#F2EFE9]'
              }`}
            >
              <CalendarRange className="w-4 h-4 text-[#2F6B4B] dark:text-[#6BB68B]" />
              Неделя и талия
            </button>
          </div>

          {subMode === 'day' && (
            <>
              <div
                className="inline-flex p-1.5 rounded-2xl bg-[#EFEAE0] dark:bg-[#24211D] border border-[#E6E0D4] dark:border-[#33302B]"
                role="group"
                aria-label="Режим порций"
              >
                <button
                  type="button"
                  onClick={() => onSetPortions(1)}
                  className={`min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    portions === 1
                      ? 'bg-white dark:bg-[#322E28] text-[#1F1D1A] dark:text-[#F2EFE9] shadow-xs'
                      : 'text-[#5E584F] dark:text-[#B8B1A6] hover:text-[#1F1D1A] dark:hover:text-[#F2EFE9]'
                  }`}
                >
                  <User className="w-4 h-4 text-[#2F6B4B] dark:text-[#6BB68B]" />
                  Себе (×1)
                </button>
                <button
                  type="button"
                  onClick={() => onSetPortions(2)}
                  className={`min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    portions === 2
                      ? 'bg-white dark:bg-[#322E28] text-[#1F1D1A] dark:text-[#F2EFE9] shadow-xs'
                      : 'text-[#5E584F] dark:text-[#B8B1A6] hover:text-[#1F1D1A] dark:hover:text-[#F2EFE9]'
                  }`}
                >
                  <Users className="w-4 h-4 text-[#B85D38] dark:text-[#E08A63]" />
                  На двоих (×2)
                </button>
              </div>

              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onToggleSashaGoutMode}
                  className={`min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    sashaGoutMode
                      ? 'bg-[#2F6B4B] border-[#2F6B4B] text-white'
                      : 'bg-white dark:bg-[#201E1B] border-[#E6E0D4] dark:border-[#33302B] text-[#4A453D] dark:text-[#D1CBBF] hover:border-[#2F6B4B]'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  {sashaGoutMode ? 'Подагра Саши: учтена' : 'Для Саши (подагра)'}
                </button>

                {sashaGoutMode && (
                  <button
                    type="button"
                    onClick={onOpenGoutGuide}
                    className="min-h-[44px] inline-flex items-center px-3 py-2 rounded-xl text-sm font-semibold border border-[#DCE6DC] dark:border-[#2E3F34] bg-[#F4F7F4] dark:bg-[#1E2922] text-[#2F6B4B] dark:text-[#6BB68B] cursor-pointer whitespace-nowrap"
                  >
                    Памятка №6
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </section>

      {subMode === 'week' ? (
        <WeeklySummaryPanel
          dailyProgressByDate={dailyProgressByDate}
          waterGoalMl={waterGoalMl}
          waistHistory={waistHistory}
          onAddWaistEntry={onAddWaistEntry}
          onRemoveWaistEntry={onRemoveWaistEntry}
        />
      ) : (
        <>
          {/* Главная карточка: Тарелка Марины + Трекер воды */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] p-5 sm:p-6 flex flex-col justify-between gap-5">
              <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center">
                <RecipeImage
                  imageKey="plate"
                  title="Правило здоровой тарелки"
                  className="w-full sm:w-44 h-40 sm:h-36 rounded-2xl shrink-0"
                />
                <div className="space-y-2.5 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-xl sm:text-2xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                      Тарелка на сегодня
                    </h2>
                    <button
                      type="button"
                      onClick={onOpenTargetsModal}
                      className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-[#E6E0D4] dark:border-[#33302B] bg-[#FAF8F4] dark:bg-[#26231F] hover:border-[#2F6B4B] px-3 py-1 text-xs font-semibold text-[#2F6B4B] dark:text-[#6BB68B] cursor-pointer whitespace-nowrap"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      Цель: {dailyTargets.kcal} ккал
                    </button>
                  </div>
                  <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6]">
                    Половина — овощи или салат, четверть — белок с ладонь, четверть — крупа или хлеб.
                  </p>

                  {/* Кликабельные ориентиры КБЖУ и клетчатки */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs sm:text-sm tabular-nums">
                    {(
                      [
                        { key: 'protein', label: 'Белок', eaten: eatenMacros.protein, plan: plannedMacros.protein, target: dailyTargets.protein, unit: 'г' },
                        { key: 'fiber', label: 'Клетчатка', eaten: eatenMacros.fiber, plan: plannedMacros.fiber, target: dailyTargets.fiber, unit: 'г' },
                        { key: 'fat', label: 'Жиры', eaten: eatenMacros.fat, plan: plannedMacros.fat, target: dailyTargets.fat, unit: 'г' },
                        { key: 'carbs', label: 'Углеводы', eaten: eatenMacros.carbs, plan: plannedMacros.carbs, target: dailyTargets.carbs, unit: 'г' },
                      ] as { key: NutrientKey; label: string; eaten: number; plan: number; target: number; unit: string }[]
                    ).map((m) => (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => onOpenNutrientInfo(m.key)}
                        title={`Нажмите, чтобы узнать про ${m.label.toLowerCase()}`}
                        className="inline-flex items-center gap-1 text-left hover:text-[#2F6B4B] dark:hover:text-[#6BB68B] cursor-pointer py-0.5"
                      >
                        <span className="underline decoration-dotted underline-offset-2 font-medium">
                          {m.label}:
                        </span>{' '}
                        <strong>
                          {m.eaten}/{m.target} {m.unit}
                        </strong>
                        <span className="text-[#8A8377]">(в плане {m.plan})</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Тихая подсказка про КБЖУ и еженедельный замер талии */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EFEAE0] dark:border-[#33302B]">
                <span className="text-xs text-[#5E584F] dark:text-[#B8B1A6] flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4 text-[#2F6B4B] dark:text-[#6BB68B] shrink-0" />
                  Нажмите на «Белок», «Жиры», «Углеводы» или «Клетчатка», чтобы прочитать зачем они нужны
                </span>
                {shouldSuggestWaistCheck && (
                  <button
                    type="button"
                    onClick={() => setSubMode('week')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B85D38] dark:text-[#E08A63] hover:underline cursor-pointer py-1"
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    Записать талию (1 раз в неделю)
                  </button>
                )}
              </div>

              {/* Три спокойные галочки дня */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    key: 'veggiesTwice' as const,
                    label: 'Овощи и зелень 2 раза',
                    hint: 'Защищают талию',
                  },
                  {
                    key: 'proteinEnough' as const,
                    label: 'Белок утром и днём',
                    hint: 'Сытость без срывов',
                  },
                  {
                    key: 'gentleWalk' as const,
                    label: 'Прогулка или разминка',
                    hint: 'Мягко снижает сахар',
                  },
                ].map((item) => {
                  const checked = todayProgress.plateChecks[item.key];
                  return (
                    <div
                      key={item.key}
                      className={`min-h-[56px] rounded-2xl p-3 border transition-colors flex flex-col justify-between gap-2 ${
                        checked
                          ? 'bg-[#F1F6F2] dark:bg-[#1E2B22] border-[#2F6B4B] dark:border-[#5DA67E]'
                          : 'bg-[#FAF8F4] dark:bg-[#26231F] border-[#E6E0D4] dark:border-[#33302B] hover:border-[#C9C1B2]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleTogglePlateCheckWithWarmth(item.key, checked)}
                        className="text-left flex items-start gap-3 w-full cursor-pointer"
                      >
                        <span
                          className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 border ${
                            checked
                              ? 'bg-[#2F6B4B] border-[#2F6B4B] text-white'
                              : 'border-[#C9C1B2] dark:border-[#524D45] bg-white dark:bg-[#201E1B]'
                          }`}
                        >
                          {checked && <Check className="w-4 h-4" />}
                        </span>
                        <span>
                          <span className="block text-sm font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] leading-snug">
                            {item.label}
                          </span>
                          <span className="block text-xs text-[#5E584F] dark:text-[#B8B1A6] mt-0.5">
                            {item.hint}
                          </span>
                        </span>
                      </button>
                      {item.key === 'gentleWalk' && !checked && (
                        <button
                          type="button"
                          onClick={onOpenWarmupTab}
                          className="text-left text-xs font-semibold text-[#2F6B4B] dark:text-[#6BB68B] hover:underline pl-9 cursor-pointer"
                        >
                          Сделать разминку 5 мин дома →
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Правая колонка: Трекер воды со звуком */}
            <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-[#EBF3F7] dark:bg-[#1C2A33] flex items-center justify-center text-[#2B6B84] dark:text-[#7AC2DE]">
                    <Droplets className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                      Вода за день
                    </h2>
                    <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6] tabular-nums">
                      {todayProgress.waterMl} из {waterGoalMl} мл ({waterPct}%)
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (!soundEnabled) playWaterGoalChime();
                    onToggleSound();
                  }}
                  aria-label={soundEnabled ? 'Выключить звук воды' : 'Включить звук воды'}
                  title={soundEnabled ? 'Звук при цели включён' : 'Звук при цели выключен'}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E6E0D4] dark:border-[#33302B] text-[#5E584F] dark:text-[#B8B1A6] hover:bg-[#FAF8F4] dark:hover:bg-[#2A2723] cursor-pointer"
                >
                  {soundEnabled ? (
                    <Volume2 className="w-5 h-5 text-[#2F6B4B] dark:text-[#6BB68B]" />
                  ) : (
                    <VolumeX className="w-5 h-5" />
                  )}
                </button>
              </div>

              <div className="space-y-2.5">
                <div className="flex flex-wrap gap-2">
                  {Array.from({ length: goalGlasses }).map((_, idx) => {
                    const filled = idx < glassesCount;
                    return (
                      <div
                        key={idx}
                        className={`w-9 h-10 rounded-xl border flex items-center justify-center transition-colors ${
                          filled
                            ? 'bg-[#2B6B84] border-[#2B6B84] text-white dark:bg-[#498CA6] dark:border-[#498CA6]'
                            : 'bg-[#FAF8F4] dark:bg-[#26231F] border-[#E6E0D4] dark:border-[#33302B] text-[#9E978B]'
                        }`}
                      >
                        <GlassWater className="w-4 h-4" />
                      </div>
                    );
                  })}
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#EFEAE0] dark:bg-[#2C2924] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#2B6B84] dark:bg-[#5BA4C0] transition-all duration-300"
                    style={{ width: `${waterPct}%` }}
                  />
                </div>
              </div>

              {waterGoalJustReached && (
                <div className="rounded-2xl bg-[#EBF5EE] dark:bg-[#1E2E23] border border-[#2F6B4B]/40 p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#234E36] dark:text-[#9CE0B8]">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>Цель по воде выполнена! Забота о себе тебе очень к лицу, мама.</span>
                  </div>
                  <button
                    type="button"
                    onClick={onDismissWaterCelebration}
                    className="text-xs font-medium underline text-[#2F6B4B] dark:text-[#9CE0B8] cursor-pointer px-2 py-1"
                  >
                    Скрыть
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onAddWater(250)}
                  className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#2B6B84] hover:bg-[#23576B] dark:bg-[#3A7D96] dark:hover:bg-[#306A80] text-white font-semibold px-4 py-2.5 transition-colors cursor-pointer"
                >
                  <GlassWater className="w-4 h-4" />+ Стакан (250 мл)
                </button>
                <button
                  type="button"
                  onClick={() => onAddWater(-250)}
                  disabled={todayProgress.waterMl === 0}
                  aria-label="Убавить 250 мл"
                  title="Отменить последний стакан"
                  className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border border-[#E6E0D4] dark:border-[#33302B] text-[#5E584F] dark:text-[#B8B1A6] hover:bg-[#FAF8F4] dark:hover:bg-[#2A2723] disabled:opacity-40 cursor-pointer"
                >
                  <Minus className="w-5 h-5" />
                </button>
              </div>
            </div>
          </section>

          {/* Приёмы пищи на сегодня + перекус вне меню + помощь со сладким */}
          <section className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                  Что едим сегодня
                </h2>
                <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6] tabular-nums mt-0.5">
                  В меню дня: {plannedMacros.kcal} ккал · Белок {plannedMacros.protein} г · Клетчатка {plannedMacros.fiber} г
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onApplyLazyDay();
                    setWarmFeedback(
                      'Сегодня ленивый день — подобрали самые быстрые блюда без долгой готовки.'
                    );
                  }}
                  title="Заменить сегодняшние блюда на самые быстрые (остальная неделя не изменится)"
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-[#DCE6DC] dark:border-[#2E3F34] bg-[#F4F7F4] dark:bg-[#1E2922] hover:border-[#2F6B4B] px-3.5 py-2 text-sm font-semibold text-[#234E36] dark:text-[#96D1AE] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Clock className="w-4 h-4 text-[#2F6B4B] dark:text-[#6BB68B]" />
                  Ленивый день
                </button>
                <button
                  type="button"
                  onClick={onOpenSnacksTab}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#201E1B] hover:border-[#2F6B4B] px-3.5 py-2 text-sm font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Utensils className="w-4 h-4 text-[#2F6B4B] dark:text-[#6BB68B]" />
                  Перекусы и кафе
                </button>
                <button
                  type="button"
                  onClick={() => setExtraSnackOpen(true)}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#201E1B] hover:border-[#2F6B4B] px-3.5 py-2 text-sm font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4 text-[#2F6B4B] dark:text-[#6BB68B]" />
                  Вне меню
                </button>
                <button
                  type="button"
                  onClick={() => setCravingOpen(true)}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-[#ECD3C6] dark:border-[#4D3428] bg-[#FDF5F1] dark:bg-[#2B201B] hover:border-[#B85D38] px-3.5 py-2 text-sm font-semibold text-[#7A3519] dark:text-[#F0B499] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Coffee className="w-4 h-4 text-[#B85D38] dark:text-[#E08A63]" />
                  Хочется сладкого?
                </button>
              </div>
            </div>

            {warmFeedback && (
              <div className="rounded-2xl bg-[#FDF5F1] dark:bg-[#2B201B] border border-[#ECD3C6] dark:border-[#4D3428] px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-sm sm:text-base font-medium text-[#7A3519] dark:text-[#F0B499]">
                  <Heart className="w-4 h-4 text-[#B85D38] dark:text-[#E08A63] fill-current shrink-0" />
                  <span>{warmFeedback}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setWarmFeedback(null)}
                  aria-label="Скрыть пожелание"
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#8A6D60] dark:text-[#C5A799] hover:text-[#1F1D1A] dark:hover:text-[#F2EFE9] cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {todayRecipes.map(({ slot, recipe }) => {
                const eaten = todayProgress.eatenMeals.includes(slot);
                const goutInfo = sashaGoutMode ? assessRecipeForGout(recipe) : null;
                return (
                  <div
                    key={slot}
                    className={`rounded-2xl border p-4 sm:p-5 transition-colors flex flex-col justify-between gap-4 ${
                      eaten
                        ? 'bg-[#F5F8F5] dark:bg-[#1B241E] border-[#B6D0BE] dark:border-[#2E4636]'
                        : 'bg-white dark:bg-[#201E1B] border-[#E6E0D4] dark:border-[#33302B]'
                    }`}
                  >
                    <div
                      onClick={() => onOpenRecipe(recipe)}
                      className="cursor-pointer group space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#5E584F] dark:text-[#B8B1A6]">
                        <span className="font-semibold text-[#2F6B4B] dark:text-[#6BB68B]">
                          {MEAL_LABELS[slot]}
                          {recipe.airFryer ? ' · Аэрогриль' : ''}
                        </span>
                        <span className="tabular-nums">
                          {recipe.prepMinutes} мин · {recipe.macros.kcal} ккал · Белок{' '}
                          {recipe.macros.protein} г
                        </span>
                      </div>
                      <h3 className="text-lg font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] group-hover:text-[#2F6B4B] dark:group-hover:text-[#6BB68B] transition-colors">
                        {recipe.title}
                      </h3>
                      <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6]">
                        {recipe.shortBenefit}
                      </p>
                      {goutInfo && goutInfo.status === 'adapt' && (
                        <p className="text-xs font-medium text-[#7B5D19] dark:text-[#E5C97B]">
                          Для Саши: {goutInfo.tip}
                        </p>
                      )}
                      {goutInfo && goutInfo.status === 'avoid' && (
                        <p className="text-xs font-medium text-[#B85D38] dark:text-[#E08A63]">
                          Не подходит для диеты №6 Саши — нажмите на кнопку замены справа.
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EFEAE0] dark:border-[#33302B]">
                      <button
                        type="button"
                        onClick={() => handleToggleMealWithWarmth(slot, eaten)}
                        className={`min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          eaten
                            ? 'bg-[#2F6B4B] text-white'
                            : 'bg-[#FAF8F4] dark:bg-[#2A2723] text-[#1F1D1A] dark:text-[#F2EFE9] border border-[#E6E0D4] dark:border-[#33302B] hover:border-[#2F6B4B]'
                        }`}
                      >
                        <Check className="w-4 h-4" />
                        {eaten ? 'Съедено' : 'Отметить'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenRecipe(recipe)}
                        className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold border border-[#E6E0D4] dark:border-[#33302B] text-[#1F1D1A] dark:text-[#F2EFE9] hover:bg-[#FAF8F4] dark:hover:bg-[#2A2723] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Рецепт
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestReplaceMeal(todayDayKey, slot)}
                        aria-label={`Заменить ${MEAL_LABELS[slot].toLowerCase()}`}
                        title="Заменить блюдо"
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E6E0D4] dark:border-[#33302B] text-[#5E584F] dark:text-[#B8B1A6] hover:text-[#1F1D1A] dark:hover:text-[#F2EFE9] hover:bg-[#FAF8F4] dark:hover:bg-[#2A2723] cursor-pointer"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Список добавленного вне меню за сегодня */}
            {extraSnacks.length > 0 && (
              <div className="rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#201E1B] p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                    Добавлено вне меню сегодня
                  </h3>
                  <span className="text-xs text-[#5E584F] dark:text-[#B8B1A6] tabular-nums">
                    {extraSnacks.length} {extraSnacks.length === 1 ? 'запись' : 'записи'}
                  </span>
                </div>
                <ul className="divide-y divide-[#EFEAE0] dark:divide-[#33302B]">
                  {extraSnacks.map((item) => (
                    <li key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-medium text-[#1F1D1A] dark:text-[#F2EFE9]">
                          {item.title}
                        </div>
                        <div className="text-xs sm:text-sm text-[#5E584F] dark:text-[#B8B1A6] tabular-nums">
                          {item.createdAt} · {item.portionLabel} · {item.macros.kcal} ккал · Белок {item.macros.protein} г
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveExtraSnack(item.id)}
                        aria-label={`Удалить ${item.title}`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#8A8377] hover:text-[#B85D38] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Подсказка дня с кнопкой «Следующий совет» и переходом ко всем советам */}
          <section className="rounded-3xl bg-[#F5F1E8] dark:bg-[#221F1B] border border-[#E6E0D4] dark:border-[#33302B] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-white dark:bg-[#2E2A24] border border-[#E6E0D4] dark:border-[#3A352E] flex items-center justify-center text-[#B85D38] dark:text-[#E08A63] shrink-0">
                <Lightbulb className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#B85D38] dark:text-[#E08A63]">
                  Совет дня · {tipOfTheDay.category} · {currentTipIndex + 1} из {HEALTH_TIPS.length}
                </div>
                <h3 className="text-lg font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] mt-0.5">
                  {tipOfTheDay.title}
                </h3>
                <p className="text-sm sm:text-base text-[#4A453D] dark:text-[#D1CBBF] mt-1">
                  {tipOfTheDay.summary}
                </p>
                <p className="text-xs sm:text-sm text-[#2F6B4B] dark:text-[#7AC89D] font-medium mt-1.5">
                  На практике: {tipOfTheDay.dailyAction}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setTipOffset((prev) => prev + 1)}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#2F6B4B] hover:bg-[#25573C] text-white px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Shuffle className="w-4 h-4" />
                Следующий совет
              </button>
              <button
                type="button"
                onClick={onOpenTipsTab}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-white dark:bg-[#2E2A24] border border-[#D9D1C3] dark:border-[#3E3931] px-4 py-2.5 text-sm font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] hover:border-[#2F6B4B] transition-colors shrink-0 whitespace-nowrap cursor-pointer"
              >
                Все {HEALTH_TIPS.length} совета
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        </>
      )}

      {/* Лист добавления еды вне меню */}
      <ExtraSnackSheet
        isOpen={extraSnackOpen}
        onAddSnack={onAddExtraSnack}
        onShowFeedback={(msg) => setWarmFeedback(msg)}
        onClose={() => setExtraSnackOpen(false)}
      />

      {/* Лист помощника при тяге к сладкому */}
      <CravingHelperSheet
        isOpen={cravingOpen}
        onPickOptionAsSnack={onAddExtraSnack}
        onAddWaterGlass={() => onAddWater(250)}
        onOpenRecipe={onOpenRecipe}
        onShowFeedback={(msg) => setWarmFeedback(msg)}
        onClose={() => setCravingOpen(false)}
      />
    </div>
  );
};

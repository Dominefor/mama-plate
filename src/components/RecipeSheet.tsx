import React, { useEffect, useState } from 'react';
import {
  Ban,
  BookOpen,
  Check,
  ChefHat,
  Heart,
  HelpCircle,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Share,
  ShieldCheck,
  Timer,
  X,
} from 'lucide-react';
import { MEAL_LABELS } from '../data/recipes';
import { RECIPE_APPETITE_WISHES } from '../data/warmMessages';
import { NutrientKey, Recipe } from '../types/nutrition';
import {
  extractStepTimerMinutes,
  formatIngredientDisplay,
  formatPortionWord,
  formatSecondsClock,
  sumRecipeWeight,
} from '../utils/formatters';
import { exportToAppleNotes, formatRecipeForNotes } from '../utils/exportNotes';
import { assessRecipeForGout } from '../utils/goutRules';
import { playTimerDoneChime } from '../utils/sound';
import { RecipeImage } from './RecipeImage';

interface RecipeSheetProps {
  recipe: Recipe | null;
  defaultPortions: 1 | 2;
  sashaGoutMode: boolean;
  soundEnabled: boolean;
  isFavorite: boolean;
  isExcluded: boolean;
  onToggleFavorite: (recipeId: string) => void;
  onToggleExcludeRecipe: (recipeId: string) => void;
  onOpenProduct?: (productId: string) => void;
  onOpenNutrientInfo: (key: NutrientKey) => void;
  onClose: () => void;
}

export const RecipeSheet: React.FC<RecipeSheetProps> = ({
  recipe,
  defaultPortions,
  sashaGoutMode,
  soundEnabled,
  isFavorite,
  isExcluded,
  onToggleFavorite,
  onToggleExcludeRecipe,
  onOpenProduct,
  onOpenNutrientInfo,
  onClose,
}) => {
  const [portions, setPortions] = useState<number>(defaultPortions);
  const [notesFeedback, setNotesFeedback] = useState<string | null>(null);
  const [timerLabel, setTimerLabel] = useState<string | null>(null);
  const [timerLeftSec, setTimerLeftSec] = useState<number>(0);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [timerEndsAt, setTimerEndsAt] = useState<number | null>(null);
  const [timerFinished, setTimerFinished] = useState<boolean>(false);
  const [checkedSteps, setCheckedSteps] = useState<number[]>([]);

  useEffect(() => {
    setPortions(defaultPortions);
    setNotesFeedback(null);
    setTimerLabel(null);
    setTimerLeftSec(0);
    setTimerRunning(false);
    setTimerEndsAt(null);
    setTimerFinished(false);
    setCheckedSteps([]);
  }, [recipe?.id, defaultPortions]);

  const toggleStepChecked = (index: number) => {
    setCheckedSteps((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  };

  useEffect(() => {
    if (!timerRunning || timerEndsAt === null) return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((timerEndsAt - Date.now()) / 1000));
      setTimerLeftSec(left);
      if (left <= 0) {
        setTimerRunning(false);
        setTimerEndsAt(null);
        setTimerFinished(true);
        if (soundEnabled) {
          playTimerDoneChime();
        }
      }
    };
    tick();
    const id = window.setInterval(tick, 400);
    return () => window.clearInterval(id);
  }, [timerRunning, timerEndsAt, soundEnabled]);

  const startStepTimer = (minutes: number, label: string) => {
    const secs = Math.max(60, Math.round(minutes * 60));
    setTimerLabel(label);
    setTimerLeftSec(secs);
    setTimerEndsAt(Date.now() + secs * 1000);
    setTimerRunning(true);
    setTimerFinished(false);
  };

  const toggleTimerPause = () => {
    if (timerRunning) {
      setTimerRunning(false);
      setTimerEndsAt(null);
    } else if (timerLeftSec > 0) {
      setTimerEndsAt(Date.now() + timerLeftSec * 1000);
      setTimerRunning(true);
    }
  };

  const addOneMinuteToTimer = () => {
    const nextSec = timerLeftSec + 60;
    setTimerLeftSec(nextSec);
    setTimerFinished(false);
    if (timerRunning) {
      setTimerEndsAt(Date.now() + nextSec * 1000);
    }
  };

  const resetKitchenTimer = () => {
    setTimerLabel(null);
    setTimerLeftSec(0);
    setTimerRunning(false);
    setTimerEndsAt(null);
    setTimerFinished(false);
  };

  if (!recipe) return null;

  const totalWeight = sumRecipeWeight(recipe, portions);
  const goutInfo = sashaGoutMode || portions >= 2 ? assessRecipeForGout(recipe) : null;

  const handleShareToNotes = async () => {
    const text = formatRecipeForNotes(recipe, portions);
    const result = await exportToAppleNotes(recipe.title, text);
    if (result === 'copied') {
      setNotesFeedback('Рецепт скопирован — вставьте его в «Заметки» на iPhone');
      setTimeout(() => setNotesFeedback(null), 4000);
    } else if (result === 'shared') {
      setNotesFeedback('Открыто окно «Поделиться» — выберите «Заметки»');
      setTimeout(() => setNotesFeedback(null), 3500);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/55 backdrop-blur-xs p-0 md:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={recipe.title}
        className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-t-3xl md:rounded-3xl bg-[#FFFFFF] dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md:hidden pt-3 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-[#D9D1C3] dark:bg-[#44403A]" />
        </div>

        {/* Верхняя шапка диалога */}
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 pt-3 pb-4 border-b border-[#EFEAE0] dark:border-[#33302B] shrink-0">
          <div className="min-w-0">
            <div className="text-sm text-[#5E584F] dark:text-[#B8B1A6] flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="font-semibold text-[#2F6B4B] dark:text-[#6BB68B]">
                {MEAL_LABELS[recipe.mealType]}
              </span>
              {recipe.airFryer && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#B85D38] dark:text-[#E08A63]">
                    Для аэрогриля
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{recipe.prepMinutes} мин</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">1 порция ≈ {recipe.servingGrams} г</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] mt-1 leading-snug">
              {recipe.title}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onToggleFavorite(recipe.id)}
              aria-label={isFavorite ? 'Убрать из любимых' : 'Добавить в любимые'}
              title={isFavorite ? 'В любимых' : 'В любимые'}
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                isFavorite
                  ? 'border-[#B85D38] bg-[#B85D38]/10 text-[#B85D38] dark:border-[#E08A63] dark:text-[#E08A63]'
                  : 'border-[#E6E0D4] dark:border-[#33302B] text-[#5E584F] dark:text-[#B8B1A6] hover:bg-[#FAF8F4] dark:hover:bg-[#2A2723]'
              }`}
            >
              <Heart className={`w-5 h-5 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть рецепт"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5E584F] dark:text-[#B8B1A6] hover:bg-[#FAF8F4] dark:hover:bg-[#2A2723] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Прокручиваемое содержимое */}
        <div className="overflow-y-auto px-5 sm:px-6 py-5 space-y-6">
          {recipe.imageKey && (
            <RecipeImage
              imageKey={recipe.imageKey}
              title={recipe.title}
              className="w-full h-48 sm:h-56 rounded-2xl"
            />
          )}

          {/* Польза простыми словами */}
          <div className="rounded-2xl bg-[#F4F7F4] dark:bg-[#1E2922] border border-[#DCE6DC] dark:border-[#2E3F34] p-4">
            <p className="font-semibold text-[#234E36] dark:text-[#96D1AE]">
              {recipe.shortBenefit}
            </p>
            <p className="text-sm sm:text-base text-[#3A4A40] dark:text-[#CFE0D5] mt-1.5 leading-relaxed">
              {recipe.nutritionNote}
            </p>
          </div>

          {/* Подсказка для Саши (подагра, стол №6) */}
          {goutInfo && (
            <div
              className={`rounded-2xl border p-4 space-y-1 ${
                goutInfo.status === 'avoid'
                  ? 'bg-[#FDF5F1] dark:bg-[#2B201B] border-[#ECD3C6] dark:border-[#4D3428] text-[#7A3519] dark:text-[#F0B499]'
                  : goutInfo.status === 'adapt'
                  ? 'bg-[#FAF6EA] dark:bg-[#282317] border-[#E5D7AE] dark:border-[#4A4024] text-[#664D14] dark:text-[#E8CF8E]'
                  : 'bg-[#F4F7F4] dark:bg-[#1E2922] border-[#DCE6DC] dark:border-[#2E3F34] text-[#234E36] dark:text-[#96D1AE]'
              }`}
            >
              <div className="font-semibold flex items-center gap-2 text-sm sm:text-base">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Для Саши (подагра, стол №6): {goutInfo.summary}</span>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed opacity-95">{goutInfo.tip}</p>
            </div>
          )}

          {/* Кликабельное КБЖУ и клетчатка (нажми на любой показатель -> объяснение) */}
          <div className="rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-[#FAF8F4] dark:bg-[#25221E] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs text-[#5E584F] dark:text-[#B8B1A6]">
              <span>На 1 порцию (нажмите на любой показатель, чтобы узнать зачем он нужен):</span>
              <HelpCircle className="w-4 h-4 shrink-0 text-[#2F6B4B] dark:text-[#6BB68B]" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {(
                [
                  { key: 'kcal', label: 'Калории', val: `${recipe.macros.kcal} ккал` },
                  { key: 'protein', label: 'Белки', val: `${recipe.macros.protein} г` },
                  { key: 'fat', label: 'Жиры', val: `${recipe.macros.fat} г` },
                  { key: 'carbs', label: 'Углеводы', val: `${recipe.macros.carbs} г` },
                  { key: 'fiber', label: 'Клетчатка', val: `${recipe.macros.fiber} г` },
                ] as { key: NutrientKey; label: string; val: string }[]
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onOpenNutrientInfo(item.key)}
                  className="rounded-xl bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] hover:border-[#2F6B4B] p-2.5 text-center transition-colors cursor-pointer"
                >
                  <div className="text-xs font-medium text-[#2F6B4B] dark:text-[#6BB68B] underline decoration-dotted underline-offset-2">
                    {item.label}
                  </div>
                  <div className="text-base font-bold tabular-nums text-[#1F1D1A] dark:text-[#F2EFE9] mt-0.5">
                    {item.val}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Калькулятор порций и суммарного веса */}
          <div className="rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-[#FAF8F4] dark:bg-[#25221E] p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                  На сколько порций пересчитать?
                </p>
                <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6] tabular-nums">
                  Сейчас на <strong>{portions}</strong> {formatPortionWord(portions)} по{' '}
                  <strong>{recipe.servingGrams} г</strong> (итого ≈ {totalWeight} г)
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setPortions((p) => Math.max(1, p - 1))}
                  aria-label="Уменьшить количество порций"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#D9D1C3] dark:border-[#44403A] bg-white dark:bg-[#201E1B] cursor-pointer"
                >
                  <Minus className="w-5 h-5" />
                </button>
                <span className="min-w-[3.2rem] text-center text-lg font-bold tabular-nums text-[#1F1D1A] dark:text-[#F2EFE9]">
                  ×{portions}
                </span>
                <button
                  type="button"
                  onClick={() => setPortions((p) => Math.min(10, p + 1))}
                  aria-label="Увеличить количество порций"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#D9D1C3] dark:border-[#44403A] bg-white dark:bg-[#201E1B] cursor-pointer"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { count: 1, label: '1 порция (себе)' },
                { count: 2, label: '2 порции (вдвоём)' },
                { count: 4, label: '4 порции (на пару дней)' },
              ].map((preset) => (
                <button
                  key={preset.count}
                  type="button"
                  onClick={() => setPortions(preset.count)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    portions === preset.count
                      ? 'bg-[#2F6B4B] text-white'
                      : 'bg-white dark:bg-[#201E1B] text-[#4A453D] dark:text-[#D1CBBF] border border-[#E6E0D4] dark:border-[#33302B] hover:border-[#2F6B4B]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Ингредиенты с бытовыми мерами */}
          <div>
            <h3 className="text-lg font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] mb-3">
              Ингредиенты на {portions} {formatPortionWord(portions)}
            </h3>
            <ul className="divide-y divide-[#EFEAE0] dark:divide-[#33302B] rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] overflow-hidden">
              {recipe.ingredients.map((ing, idx) => {
                const { exact, household } = formatIngredientDisplay(ing, portions);
                return (
                  <li
                    key={`${ing.name}_${idx}`}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 px-4 py-3 bg-white dark:bg-[#201E1B]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[#1F1D1A] dark:text-[#F2EFE9] font-medium">
                        {ing.name}
                      </span>
                      {ing.productId && onOpenProduct && (
                        <button
                          type="button"
                          onClick={() => onOpenProduct(ing.productId!)}
                          title="Открыть в энциклопедии продуктов"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#2F6B4B] dark:text-[#6BB68B] hover:underline whitespace-nowrap shrink-0 cursor-pointer py-1 px-1.5"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          польза
                        </button>
                      )}
                    </div>
                    <div className="text-sm sm:text-base sm:text-right shrink-0">
                      <span className="font-semibold tabular-nums text-[#1F1D1A] dark:text-[#F2EFE9]">
                        {exact}
                      </span>
                      {household && (
                        <span className="text-[#5E584F] dark:text-[#B8B1A6] ml-2">
                          ({household})
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Шаги приготовления со встроенным таймером */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="text-lg font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] flex items-center gap-2">
                <ChefHat className="w-5 h-5 text-[#2F6B4B] dark:text-[#6BB68B]" />
                Как приготовить
              </h3>
              <button
                type="button"
                onClick={() =>
                  startStepTimer(recipe.prepMinutes, recipe.airFryer ? 'Таймер для аэрогриля' : 'Таймер готовки')
                }
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#E6E0D4] dark:border-[#33302B] bg-[#FAF8F4] dark:bg-[#25221E] hover:border-[#2F6B4B] px-3 py-1.5 text-xs sm:text-sm font-semibold text-[#2F6B4B] dark:text-[#6BB68B] cursor-pointer whitespace-nowrap"
              >
                <Timer className="w-4 h-4" />
                Таймер на {recipe.prepMinutes} мин
              </button>
            </div>

            {timerLabel && (
              <div
                className={`mb-4 rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  timerFinished
                    ? 'bg-[#EBF5EE] dark:bg-[#1E2E23] border-[#2F6B4B]'
                    : 'bg-[#FAF8F4] dark:bg-[#25221E] border-[#2F6B4B]/40'
                }`}
              >
                <div>
                  <div className="text-xs font-semibold text-[#2F6B4B] dark:text-[#6BB68B]">
                    {timerFinished ? 'Готово! Можно проверять блюдо' : timerLabel}
                  </div>
                  <div className="text-3xl font-bold text-[#1F1D1A] dark:text-[#F2EFE9] tabular-nums mt-0.5">
                    {formatSecondsClock(timerLeftSec)}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!timerFinished && (
                    <button
                      type="button"
                      onClick={toggleTimerPause}
                      className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-[#2F6B4B] hover:bg-[#25573C] text-white px-3.5 py-1.5 text-sm font-semibold cursor-pointer"
                    >
                      {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      {timerRunning ? 'Пауза' : 'Дальше'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={addOneMinuteToTimer}
                    className="min-h-[42px] px-3 py-1.5 rounded-xl border border-[#D9D1C3] dark:border-[#3A352E] bg-white dark:bg-[#201E1B] text-sm font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] cursor-pointer"
                  >
                    +1 мин
                  </button>
                  <button
                    type="button"
                    onClick={resetKitchenTimer}
                    aria-label="Сбросить таймер"
                    className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-[#D9D1C3] dark:border-[#3A352E] bg-white dark:bg-[#201E1B] text-[#5E584F] dark:text-[#B8B1A6] cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            <p className="text-xs text-[#5E584F] dark:text-[#B8B1A6] mb-3">
              Нажмите на любой шаг, чтобы отметить его галочкой во время готовки.
            </p>

            <ol className="space-y-3">
              {recipe.steps.map((step, i) => {
                const stepMinutes = extractStepTimerMinutes(step);
                const isDone = checkedSteps.includes(i);
                return (
                  <li
                    key={i}
                    onClick={() => toggleStepChecked(i)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleStepChecked(i);
                      }
                    }}
                    aria-pressed={isDone}
                    className={`flex items-start gap-3.5 rounded-2xl p-4 border transition-colors cursor-pointer select-none ${
                      isDone
                        ? 'bg-[#F1F6F2] dark:bg-[#1E2B22] border-[#2F6B4B]/50 dark:border-[#5DA67E]/60'
                        : 'bg-[#FAF8F4] dark:bg-[#25221E] border-[#EFEAE0] dark:border-[#33302B] hover:border-[#C9C1B2]'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-full text-sm font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums transition-colors ${
                        isDone
                          ? 'bg-[#2F6B4B] text-white'
                          : 'bg-[#2F6B4B]/15 dark:bg-[#2F6B4B]/35 text-[#2F6B4B] dark:text-[#96D1AE]'
                      }`}
                    >
                      {isDone ? <Check className="w-4 h-4" /> : i + 1}
                    </span>
                    <div className="flex-1 space-y-2">
                      <p
                        className={`leading-relaxed ${
                          isDone
                            ? 'text-[#3A4A40] dark:text-[#B5C9BC] line-through decoration-[#2F6B4B]/50'
                            : 'text-[#1F1D1A] dark:text-[#F2EFE9]'
                        }`}
                      >
                        {step}
                      </p>
                      {stepMinutes && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            startStepTimer(stepMinutes, `Шаг ${i + 1} · ${stepMinutes} мин`);
                          }}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-[#201E1B] border border-[#D9D1C3] dark:border-[#3A352E] hover:border-[#2F6B4B] px-3 py-1.5 text-xs sm:text-sm font-semibold text-[#2F6B4B] dark:text-[#6BB68B] cursor-pointer"
                        >
                          <Timer className="w-4 h-4" />
                          Запустить таймер ({stepMinutes} мин)
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>

            <div className="mt-4 rounded-2xl bg-[#FDF5F1] dark:bg-[#2B201B] border border-[#ECD3C6] dark:border-[#4D3428] px-4 py-3 flex items-center gap-2.5 text-sm sm:text-base font-medium text-[#7A3519] dark:text-[#F0B499]">
              <Heart className="w-4 h-4 text-[#B85D38] dark:text-[#E08A63] fill-current shrink-0" />
              <span>{RECIPE_APPETITE_WISHES[recipe.mealType]}</span>
            </div>
          </div>

          {/* Исключить этот рецепт */}
          <div className="pt-1 flex items-center justify-between gap-3 rounded-2xl border border-[#EFEAE0] dark:border-[#33302B] bg-[#FAF8F4] dark:bg-[#25221E] px-4 py-3">
            <span className="text-sm text-[#5E584F] dark:text-[#B8B1A6]">
              {isExcluded
                ? 'Этот рецепт скрыт и не попадает в автоподбор меню.'
                : 'Не любите это блюдо? Можно убрать его из плана.'}
            </span>
            <button
              type="button"
              onClick={() => {
                onToggleExcludeRecipe(recipe.id);
                if (!isExcluded) onClose();
              }}
              className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isExcluded
                  ? 'bg-[#2F6B4B] text-white'
                  : 'border border-[#B85D38]/50 text-[#B85D38] dark:text-[#E08A63] hover:bg-[#B85D38]/10'
              }`}
            >
              <Ban className="w-4 h-4" />
              {isExcluded ? 'Вернуть рецепт' : 'Не предлагать'}
            </button>
          </div>

          {notesFeedback && (
            <div className="rounded-xl bg-[#2F6B4B] text-white px-4 py-3 text-sm font-medium flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{notesFeedback}</span>
            </div>
          )}
        </div>

        {/* Нижняя панель действий */}
        <div className="px-5 sm:px-6 py-4 border-t border-[#EFEAE0] dark:border-[#33302B] bg-[#FAF8F4] dark:bg-[#1B1916] flex flex-col sm:flex-row gap-3 shrink-0 pb-safe">
          <button
            type="button"
            onClick={handleShareToNotes}
            className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#2F6B4B] text-[#2F6B4B] dark:border-[#6BB68B] dark:text-[#6BB68B] hover:bg-[#2F6B4B]/10 font-semibold px-4 py-2.5 transition-colors cursor-pointer"
          >
            <Share className="w-4 h-4" />
            Сохранить в Заметки iPhone
          </button>
          <button
            type="button"
            onClick={onClose}
            className="sm:w-40 min-h-[48px] inline-flex items-center justify-center rounded-xl bg-[#2F6B4B] hover:bg-[#25573C] text-white font-semibold px-5 py-2.5 transition-colors cursor-pointer"
          >
            Готово
          </button>
        </div>
      </div>
    </div>
  );
};

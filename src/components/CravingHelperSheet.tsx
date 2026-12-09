import React, { useState } from 'react';
import { BookOpen, Check, Coffee, Droplets, Heart, X } from 'lucide-react';
import { CRAVING_OPTIONS } from '../data/everydayHelpers';
import { RECIPES } from '../data/recipes';
import { CravingMood, CravingOption, ExtraSnackEntry, Recipe } from '../types/nutrition';

interface CravingHelperSheetProps {
  isOpen: boolean;
  onPickOptionAsSnack: (snack: Omit<ExtraSnackEntry, 'id' | 'createdAt'>) => void;
  onAddWaterGlass: () => void;
  onOpenRecipe: (recipe: Recipe) => void;
  onShowFeedback: (message: string) => void;
  onClose: () => void;
}

const MOOD_TABS: { id: CravingMood; label: string }[] = [
  { id: 'sweet', label: 'Сладкого к чаю' },
  { id: 'crunch', label: 'Пожевать вечером' },
  { id: 'hungry', label: 'Не наелась' },
];

export const CravingHelperSheet: React.FC<CravingHelperSheetProps> = ({
  isOpen,
  onPickOptionAsSnack,
  onAddWaterGlass,
  onOpenRecipe,
  onShowFeedback,
  onClose,
}) => {
  const [mood, setMood] = useState<CravingMood>('sweet');

  if (!isOpen) return null;

  const options = CRAVING_OPTIONS.filter((o) => o.mood === mood);

  const handleChoose = (opt: CravingOption) => {
    onPickOptionAsSnack({
      title: opt.title,
      portionLabel: opt.portionText,
      macros: opt.macros,
      comfortNote: opt.whyItHelps,
    });
    onShowFeedback(
      `Отличный мягкий выбор: «${opt.title}». Животик скажет спасибо, а тяга спокойно уйдёт!`
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/55 backdrop-blur-xs p-0 md:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Помощник, если хочется сладкого или перекусить"
        className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-t-3xl md:rounded-3xl bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md:hidden pt-3 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-[#D9D1C3] dark:bg-[#44403A]" />
        </div>

        <div className="px-5 sm:px-6 pt-3 pb-4 border-b border-[#EFEAE0] dark:border-[#33302B] flex items-start justify-between gap-3 shrink-0">
          <div>
            <div className="text-xs font-semibold text-[#B85D38] dark:text-[#E08A63] flex items-center gap-1.5">
              <Coffee className="w-3.5 h-3.5" />
              Спокойные замены для талии
            </div>
            <h2 className="text-xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] mt-0.5">
              Хочется сладкого или перекусить?
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5E584F] dark:text-[#B8B1A6] hover:bg-[#FAF8F4] dark:hover:bg-[#2A2723] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 sm:px-6 py-4 space-y-5 pb-safe">
          {/* Шаг 1: Проверка воды */}
          <div className="rounded-2xl bg-[#EBF3F7] dark:bg-[#1C2A33] border border-[#C8DFE9] dark:border-[#2C4554] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-sm text-[#1E4454] dark:text-[#CBE6F2]">
              <strong>Сначала маленький трюк:</strong> часто тяга к сладкому вечером — это просто усталость или жажда. Выпейте полстакана тёплой воды или травяного чая и подождите 10 минут.
            </div>
            <button
              type="button"
              onClick={() => {
                onAddWaterGlass();
                onShowFeedback('Стакан воды засчитан! Посмотрите через 10 минут — может, уже и не хочется сладкого.');
                onClose();
              }}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#2B6B84] hover:bg-[#23576B] text-white px-4 py-2 text-sm font-semibold shrink-0 whitespace-nowrap cursor-pointer"
            >
              <Droplets className="w-4 h-4" />
              Выпила воды
            </button>
          </div>

          {/* Шаг 2: Выбор настроения */}
          <div className="space-y-3">
            <p className="text-sm font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
              А если всё-таки хочется вкусного — что именно?
            </p>
            <div className="flex flex-wrap gap-2">
              {MOOD_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setMood(t.id)}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    mood === t.id
                      ? 'bg-[#2F6B4B] text-white'
                      : 'bg-[#FAF8F4] dark:bg-[#26231F] border border-[#E6E0D4] dark:border-[#33302B] text-[#4A453D] dark:text-[#D1CBBF]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Подходящие мягкие замены */}
          <div className="space-y-3">
            {options.map((opt) => {
              const linkedRecipe = opt.linkedRecipeId
                ? RECIPES.find((r) => r.id === opt.linkedRecipeId)
                : undefined;

              return (
                <div
                  key={opt.id}
                  className="rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-[#FAF8F4] dark:bg-[#25221E] p-4 space-y-3"
                >
                  <div className="space-y-1">
                    <div className="text-xs text-[#5E584F] dark:text-[#B8B1A6] tabular-nums">
                      {opt.portionText} · {opt.macros.kcal} ккал · Белок {opt.macros.protein} г
                    </div>
                    <h3 className="text-base sm:text-lg font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                      {opt.title}
                    </h3>
                    <p className="text-sm text-[#4A453D] dark:text-[#D1CBBF] leading-relaxed">
                      {opt.whyItHelps}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleChoose(opt)}
                      className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#2F6B4B] hover:bg-[#25573C] text-white px-4 py-2 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Check className="w-4 h-4" />
                      Выбрать и отметить
                    </button>
                    {linkedRecipe && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenRecipe(linkedRecipe);
                        }}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D9D1C3] dark:border-[#3A352E] bg-white dark:bg-[#201E1B] px-3.5 py-2 text-sm font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] hover:border-[#2F6B4B] cursor-pointer whitespace-nowrap"
                      >
                        <BookOpen className="w-4 h-4 text-[#2F6B4B] dark:text-[#6BB68B]" />
                        Рецепт
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl bg-[#FDF5F1] dark:bg-[#2B201B] border border-[#ECD3C6] dark:border-[#4D3428] px-4 py-3 flex items-center gap-2.5 text-sm text-[#7A3519] dark:text-[#F0B499]">
            <Heart className="w-4 h-4 text-[#B85D38] dark:text-[#E08A63] fill-current shrink-0" />
            <span>Даже если съели обычную конфету — вы всё равно заботитесь о себе. Завтра новый спокойный день.</span>
          </div>
        </div>
      </div>
    </div>
  );
};

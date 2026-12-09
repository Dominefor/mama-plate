import React, { useState } from 'react';
import { Check, Plus, Utensils, X } from 'lucide-react';
import { QUICK_SNACK_PRESETS } from '../data/everydayHelpers';
import { ExtraSnackEntry, QuickSnackPreset } from '../types/nutrition';

interface ExtraSnackSheetProps {
  isOpen: boolean;
  onAddSnack: (snack: Omit<ExtraSnackEntry, 'id' | 'createdAt'>) => void;
  onShowFeedback: (message: string) => void;
  onClose: () => void;
}

export const ExtraSnackSheet: React.FC<ExtraSnackSheetProps> = ({
  isOpen,
  onAddSnack,
  onShowFeedback,
  onClose,
}) => {
  const [filter, setFilter] = useState<'all' | 'home' | 'sweet' | 'light'>('all');
  const [customTitle, setCustomTitle] = useState('');
  const [customSize, setCustomSize] = useState<'small' | 'medium' | 'hearty'>('medium');

  if (!isOpen) return null;

  const filteredPresets =
    filter === 'all'
      ? QUICK_SNACK_PRESETS
      : QUICK_SNACK_PRESETS.filter((p) => p.category === filter);

  const handlePickPreset = (preset: QuickSnackPreset) => {
    onAddSnack({
      title: preset.title,
      portionLabel: preset.portionLabel,
      macros: preset.macros,
      comfortNote: preset.gentleNote,
    });
    onShowFeedback(preset.gentleNote);
    onClose();
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const title = customTitle.trim();
    if (!title) return;

    const sizeConfig =
      customSize === 'small'
        ? {
            label: 'небольшой перекус',
            macros: { kcal: 110, protein: 4, fat: 4, carbs: 14, fiber: 1 },
          }
        : customSize === 'medium'
        ? {
            label: 'обычная порция',
            macros: { kcal: 230, protein: 10, fat: 8, carbs: 26, fiber: 2 },
          }
        : {
            label: 'сытная порция',
            macros: { kcal: 360, protein: 16, fat: 14, carbs: 38, fiber: 3 },
          };

    const note =
      'Записали без граммов и лишних расчётов — главное спокойствие и вода в течение дня.';

    onAddSnack({
      title,
      portionLabel: sizeConfig.label,
      macros: sizeConfig.macros,
      comfortNote: note,
    });
    setCustomTitle('');
    onShowFeedback(note);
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
        aria-label="Добавить еду вне меню"
        className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-t-3xl md:rounded-3xl bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md:hidden pt-3 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-[#D9D1C3] dark:bg-[#44403A]" />
        </div>

        <div className="px-5 sm:px-6 pt-3 pb-4 border-b border-[#EFEAE0] dark:border-[#33302B] flex items-start justify-between gap-3 shrink-0">
          <div>
            <div className="text-xs font-semibold text-[#2F6B4B] dark:text-[#6BB68B]">
              Без взвешивания и чувства вины
            </div>
            <h2 className="text-xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] mt-0.5">
              Что съели вне меню?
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
          {/* Фильтр по типу перекуса */}
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all' as const, label: 'Всё подряд' },
              { id: 'home' as const, label: 'Домашнее' },
              { id: 'sweet' as const, label: 'К чаю' },
              { id: 'light' as const, label: 'Лёгкое' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  filter === item.id
                    ? 'bg-[#2F6B4B] text-white'
                    : 'bg-[#FAF8F4] dark:bg-[#26231F] border border-[#E6E0D4] dark:border-[#33302B] text-[#4A453D] dark:text-[#D1CBBF]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Быстрые домашние варианты */}
          <div className="space-y-2.5">
            {filteredPresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handlePickPreset(preset)}
                className="w-full text-left rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-[#FAF8F4] dark:bg-[#25221E] hover:border-[#2F6B4B] p-4 transition-colors cursor-pointer flex items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                    {preset.title}
                  </div>
                  <div className="text-xs sm:text-sm text-[#5E584F] dark:text-[#B8B1A6] tabular-nums">
                    {preset.portionLabel} · ≈ {preset.macros.kcal} ккал · Белок {preset.macros.protein} г
                  </div>
                </div>
                <span className="min-h-[40px] min-w-[40px] rounded-xl bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] flex items-center justify-center text-[#2F6B4B] dark:text-[#6BB68B] shrink-0">
                  <Plus className="w-5 h-5" />
                </span>
              </button>
            ))}
          </div>

          {/* Свой вариант в 1 строку */}
          <form
            onSubmit={handleAddCustom}
            className="rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#25221E] p-4 space-y-3"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
              <Utensils className="w-4 h-4 text-[#2F6B4B] dark:text-[#6BB68B]" />
              <span>Или напишите своё блюдо</span>
            </div>

            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Например: винегрет в гостях или кофе с молоком"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D9D1C3] dark:border-[#3A352E] bg-[#FAF8F4] dark:bg-[#1D1B18] text-sm sm:text-base text-[#1F1D1A] dark:text-[#F2EFE9] placeholder:text-[#8A8377] focus:outline-none focus:border-[#2F6B4B]"
            />

            <div className="flex flex-wrap gap-2">
              {[
                { id: 'small' as const, label: 'Немного (≈ 110 ккал)' },
                { id: 'medium' as const, label: 'Обычная (≈ 230 ккал)' },
                { id: 'hearty' as const, label: 'Сытная (≈ 360 ккал)' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCustomSize(opt.id)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                    customSize === opt.id
                      ? 'bg-[#2F6B4B] text-white'
                      : 'bg-[#FAF8F4] dark:bg-[#1D1B18] border border-[#E6E0D4] dark:border-[#33302B] text-[#4A453D] dark:text-[#D1CBBF]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={!customTitle.trim()}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#2F6B4B] hover:bg-[#25573C] disabled:opacity-45 text-white font-semibold px-4 py-2.5 transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Добавить в сегодняшний день
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { Minus, Plus, Sparkles, X } from 'lucide-react';
import { MacroValues } from '../types/nutrition';

interface TargetsModalProps {
  isOpen: boolean;
  currentTargets: MacroValues;
  onSave: (targets: MacroValues, rebuildMenu: boolean) => void;
  onClose: () => void;
}

const PRESETS: { id: string; title: string; subtitle: string; values: MacroValues }[] = [
  {
    id: 'gentle_loss',
    title: 'Мягкое снижение (без голода)',
    subtitle: '1400 ккал · белок 75 г · клетчатка 28 г',
    values: { kcal: 1400, protein: 75, fat: 48, carbs: 145, fiber: 28 },
  },
  {
    id: 'balanced',
    title: 'Комфортный баланс (рекомендуется)',
    subtitle: '1550 ккал · белок 80 г · клетчатка 28 г',
    values: { kcal: 1550, protein: 80, fat: 54, carbs: 165, fiber: 28 },
  },
  {
    id: 'hearty',
    title: 'Сытный режим / удержание веса',
    subtitle: '1750 ккал · белок 88 г · клетчатка 30 г',
    values: { kcal: 1750, protein: 88, fat: 60, carbs: 190, fiber: 30 },
  },
];

export const TargetsModal: React.FC<TargetsModalProps> = ({
  isOpen,
  currentTargets,
  onSave,
  onClose,
}) => {
  const [draft, setDraft] = useState<MacroValues>(currentTargets);

  useEffect(() => {
    if (isOpen) {
      setDraft(currentTargets);
    }
  }, [isOpen, currentTargets]);

  if (!isOpen) return null;

  const adjust = (key: keyof MacroValues, delta: number, min: number, max: number) => {
    setDraft((prev) => ({
      ...prev,
      [key]: Math.min(max, Math.max(min, prev[key] + delta)),
    }));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/55 backdrop-blur-xs p-0 md:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Цель по калориям и нутриентам"
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl md:rounded-3xl bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 sm:px-6 py-4 border-b border-[#EFEAE0] dark:border-[#33302B] flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
              Цель по калориям и КБЖУ
            </h2>
            <p className="text-xs sm:text-sm text-[#5E584F] dark:text-[#B8B1A6]">
              Под новую цель меню недели автоматически перестроится
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5E584F] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 sm:px-6 py-5 space-y-5 pb-safe">
          {/* Готовые мягкие режимы */}
          <div className="space-y-2">
            <div className="text-sm font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
              Готовые ориентиры (вес 68 кг, возраст 60+):
            </div>
            <div className="space-y-2">
              {PRESETS.map((p) => {
                const isSelected =
                  draft.kcal === p.values.kcal && draft.protein === p.values.protein;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setDraft(p.values)}
                    className={`w-full text-left rounded-2xl p-3.5 border transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#2F6B4B] bg-[#F1F6F2] dark:bg-[#1E2B22]'
                        : 'border-[#E6E0D4] dark:border-[#33302B] bg-[#FAF8F4] dark:bg-[#25221E] hover:border-[#2F6B4B]'
                    }`}
                  >
                    <div className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                      {p.title}
                    </div>
                    <div className="text-xs sm:text-sm text-[#5E584F] dark:text-[#B8B1A6] tabular-nums mt-0.5">
                      {p.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ручная настройка каждого показателя */}
          <div className="space-y-2.5">
            <div className="text-sm font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
              Или поправьте вручную:
            </div>
            {[
              { key: 'kcal' as const, label: 'Калории в день', unit: 'ккал', step: 50, min: 1200, max: 2400 },
              { key: 'protein' as const, label: 'Белки (для мышц и сытости)', unit: 'г', step: 5, min: 50, max: 140 },
              { key: 'fiber' as const, label: 'Клетчатка (для талии и ЖКТ)', unit: 'г', step: 2, min: 15, max: 45 },
              { key: 'fat' as const, label: 'Жиры', unit: 'г', step: 5, min: 35, max: 95 },
              { key: 'carbs' as const, label: 'Углеводы', unit: 'г', step: 10, min: 90, max: 280 },
            ].map((row) => (
              <div
                key={row.key}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-[#FAF8F4] dark:bg-[#25221E] px-4 py-2.5"
              >
                <span className="text-sm font-medium text-[#1F1D1A] dark:text-[#F2EFE9]">
                  {row.label}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => adjust(row.key, -row.step, row.min, row.max)}
                    aria-label={`Уменьшить ${row.label}`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#D9D1C3] dark:border-[#44403A] bg-white dark:bg-[#201E1B] cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="min-w-[5.2rem] text-center font-bold tabular-nums text-sm sm:text-base text-[#1F1D1A] dark:text-[#F2EFE9]">
                    {draft[row.key]} {row.unit}
                  </span>
                  <button
                    type="button"
                    onClick={() => adjust(row.key, row.step, row.min, row.max)}
                    aria-label={`Увеличить ${row.label}`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#D9D1C3] dark:border-[#44403A] bg-white dark:bg-[#201E1B] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="px-5 sm:px-6 py-4 border-t border-[#EFEAE0] dark:border-[#33302B] bg-[#FAF8F4] dark:bg-[#1B1916] flex flex-col sm:flex-row gap-2.5 shrink-0 pb-safe">
          <button
            type="button"
            onClick={() => {
              onSave(draft, true);
              onClose();
            }}
            className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#2F6B4B] hover:bg-[#25573C] text-white font-semibold px-4 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Сохранить и подобрать меню
          </button>
        </div>
      </div>
    </div>
  );
};

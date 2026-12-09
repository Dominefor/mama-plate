import React from 'react';
import { BookOpen, CheckCircle2, Info, X } from 'lucide-react';
import { NUTRIENTS_GUIDE } from '../data/nutrientsGuide';
import { MacroValues, NutrientKey } from '../types/nutrition';

interface NutrientInfoSheetProps {
  nutrientKey: NutrientKey | null;
  dailyTargets: MacroValues;
  onClose: () => void;
}

export const NutrientInfoSheet: React.FC<NutrientInfoSheetProps> = ({
  nutrientKey,
  dailyTargets,
  onClose,
}) => {
  if (!nutrientKey) return null;

  const info = NUTRIENTS_GUIDE[nutrientKey];
  const currentTarget = dailyTargets[nutrientKey];

  return (
    <div
      className="fixed inset-0 z-60 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-xs p-0 md:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={info.title}
        className="w-full max-w-lg max-h-[88vh] flex flex-col rounded-t-3xl md:rounded-3xl bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md:hidden pt-3 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-[#D9D1C3] dark:bg-[#44403A]" />
        </div>

        <div className="px-5 sm:px-6 pt-3 pb-4 border-b border-[#EFEAE0] dark:border-[#33302B] flex items-start justify-between gap-3 shrink-0">
          <div>
            <div className="text-xs font-semibold text-[#2F6B4B] dark:text-[#6BB68B] flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5" />
              Простыми словами о питании
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] mt-0.5">
              {info.title}
            </h2>
            <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6]">{info.shortSubtitle}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть подсказку"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5E584F] dark:text-[#B8B1A6] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 sm:px-6 py-5 space-y-5 pb-safe">
          {/* Суточная норма */}
          <div className="rounded-2xl bg-[#F1F6F2] dark:bg-[#1E2B22] border border-[#DCE6DC] dark:border-[#2E3F34] p-4 space-y-1">
            <div className="text-xs font-semibold text-[#2F6B4B] dark:text-[#7AC89D]">
              Ваша дневная цель сейчас
            </div>
            <div className="text-xl font-bold tabular-nums text-[#1F1D1A] dark:text-[#F2EFE9]">
              {currentTarget} {info.unit} в сутки
            </div>
            <p className="text-sm text-[#3A4A40] dark:text-[#CFE0D5] pt-0.5">
              {info.recommendedFormula}
            </p>
          </div>

          {/* Что это и зачем */}
          <div className="space-y-3 text-sm sm:text-base">
            <div>
              <h3 className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                Что это такое?
              </h3>
              <p className="text-[#4A453D] dark:text-[#D1CBBF] mt-1 leading-relaxed">
                {info.whatIsIt}
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                Зачем нужно для талии и после 60 лет
              </h3>
              <p className="text-[#4A453D] dark:text-[#D1CBBF] mt-1 leading-relaxed">
                {info.whyItMattersForWaistAndAge}
              </p>
            </div>
          </div>

          {/* Как аккуратно обходиться */}
          <div className="space-y-2">
            <h3 className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
              Как аккуратно с этим обходиться
            </h3>
            <ul className="space-y-2">
              {info.howToHandleCarefully.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#25221E] border border-[#EFEAE0] dark:border-[#33302B] p-3 text-sm text-[#3A352E] dark:text-[#E5E0D5]"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#2F6B4B] dark:text-[#6BB68B] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Лучшие источники */}
          <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#25221E] border border-[#EFEAE0] dark:border-[#33302B] p-4">
            <div className="text-sm font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] flex items-center gap-2 mb-2">
              <BookOpen className="w-4 h-4 text-[#B85D38] dark:text-[#E08A63]" />
              Где больше всего содержится
            </div>
            <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6]">
              {info.bestSources.join(' · ')}
            </p>
          </div>
        </div>

        <div className="px-5 sm:px-6 py-4 border-t border-[#EFEAE0] dark:border-[#33302B] bg-[#FAF8F4] dark:bg-[#1B1916] shrink-0 pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[48px] rounded-xl bg-[#2F6B4B] hover:bg-[#25573C] text-white font-semibold cursor-pointer"
          >
            Всё понятно
          </button>
        </div>
      </div>
    </div>
  );
};

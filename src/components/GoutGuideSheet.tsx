import React, { useMemo, useState } from 'react';
import { Check, Droplets, Search, ShieldCheck, X } from 'lucide-react';
import {
  GOUT_DOCTOR_DRINKS_AND_RULES,
  GOUT_PRODUCTS_TABLE,
} from '../utils/goutRules';

interface GoutGuideSheetProps {
  isOpen: boolean;
  sashaGoutMode: boolean;
  onToggleSashaGoutMode: () => void;
  onClose: () => void;
}

export const GoutGuideSheet: React.FC<GoutGuideSheetProps> = ({
  isOpen,
  sashaGoutMode,
  onToggleSashaGoutMode,
  onClose,
}) => {
  const [query, setQuery] = useState('');

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GOUT_PRODUCTS_TABLE;
    return GOUT_PRODUCTS_TABLE.filter(
      (r) =>
        r.category.toLowerCase().includes(q) ||
        r.allowed.toLowerCase().includes(q) ||
        r.forbidden.toLowerCase().includes(q)
    );
  }, [query]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/55 backdrop-blur-xs p-0 md:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Памятка для Саши по диете №6 при подагре"
        className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-t-3xl md:rounded-3xl bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md:hidden pt-3 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-[#D9D1C3] dark:bg-[#44403A]" />
        </div>

        <div className="px-5 sm:px-6 pt-3 pb-4 border-b border-[#EFEAE0] dark:border-[#33302B] flex items-start justify-between gap-3 shrink-0">
          <div>
            <div className="text-xs font-semibold text-[#2F6B4B] dark:text-[#6BB68B]">
              По рекомендациям врача · Диета №6 по Певзнеру
            </div>
            <h2 className="text-xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] mt-0.5">
              Общее меню с учётом подагры Саши
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть памятку"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5E584F] dark:text-[#B8B1A6] hover:bg-[#FAF8F4] dark:hover:bg-[#2A2723] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 sm:px-6 py-5 space-y-6 pb-safe">
          {/* Переключатель режима прямо в памятке */}
          <div className="rounded-2xl border border-[#DCE6DC] dark:border-[#2E3F34] bg-[#F4F7F4] dark:bg-[#1E2922] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#2F6B4B] dark:text-[#6BB68B] shrink-0" />
                <span>Автоматический фильтр меню для Саши</span>
              </div>
              <p className="text-xs sm:text-sm text-[#3A4A40] dark:text-[#CFE0D5]">
                {sashaGoutMode
                  ? 'Включён: запрещённые продукты убраны из плана, а в рецептах видны подсказки, как подать Саше.'
                  : 'Выключен: меню подбирается только под цели Марины.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleSashaGoutMode}
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                sashaGoutMode
                  ? 'bg-[#2F6B4B] text-white'
                  : 'bg-white dark:bg-[#201E1B] border border-[#2F6B4B] text-[#2F6B4B] dark:text-[#6BB68B]'
              }`}
            >
              {sashaGoutMode && <Check className="w-4 h-4" />}
              {sashaGoutMode ? 'Режим включён' : 'Включить режим'}
            </button>
          </div>

          {/* 6 главных правил от врача */}
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] flex items-center gap-2">
              <Droplets className="w-5 h-5 text-[#2B6B84] dark:text-[#7AC2DE]" />
              Главное из памятки врача
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {GOUT_DOCTOR_DRINKS_AND_RULES.map((rule) => (
                <div
                  key={rule.title}
                  className="rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-[#FAF8F4] dark:bg-[#25221E] p-4 space-y-1.5"
                >
                  <div className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                    {rule.title}
                  </div>
                  <p className="text-xs sm:text-sm text-[#4A453D] dark:text-[#D1CBBF] leading-relaxed">
                    {rule.text}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Таблица продуктов врача с поиском */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-lg font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                Что можно и что нельзя (шпаргалка)
              </h3>
              <span className="text-xs text-[#5E584F] dark:text-[#B8B1A6]">
                Контроль мочевой кислоты: каждые 3–6 мес
              </span>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#8A8377] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Быстро проверить продукт: сыр, шпинат, вишня, кофе..."
                className="w-full min-h-[44px] pl-10 pr-9 rounded-xl border border-[#D9D1C3] dark:border-[#3A352E] bg-[#FAF8F4] dark:bg-[#25221E] text-sm text-[#1F1D1A] dark:text-[#F2EFE9] placeholder:text-[#8A8377] focus:outline-none focus:border-[#2F6B4B]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Очистить поиск"
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center absolute right-1 top-1/2 -translate-y-1/2 text-[#8A8377] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {filteredRows.map((row) => (
                <div
                  key={row.category}
                  className="rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#25221E] p-4 space-y-2"
                >
                  <div className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                    {row.category}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm">
                    <div className="rounded-xl bg-[#F4F7F4] dark:bg-[#1E2922] p-3 text-[#234E36] dark:text-[#96D1AE]">
                      <strong className="block mb-0.5">Можно:</strong>
                      {row.allowed}
                    </div>
                    <div className="rounded-xl bg-[#FDF5F1] dark:bg-[#2B201B] p-3 text-[#7A3519] dark:text-[#F0B499]">
                      <strong className="block mb-0.5">Нельзя / убрать:</strong>
                      {row.forbidden}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="px-5 sm:px-6 py-4 border-t border-[#EFEAE0] dark:border-[#33302B] bg-[#FAF8F4] dark:bg-[#1B1916] shrink-0 pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[48px] inline-flex items-center justify-center rounded-xl bg-[#2F6B4B] hover:bg-[#25573C] text-white font-semibold px-5 py-2.5 transition-colors cursor-pointer"
          >
            Понятно, закрыть
          </button>
        </div>
      </div>
    </div>
  );
};

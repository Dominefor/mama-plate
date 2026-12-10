import React, { useEffect, useMemo, useState } from 'react';
import { Activity, Bookmark, Lightbulb, Shuffle } from 'lucide-react';
import { HEALTH_TIPS } from '../data/labelsAndTips';
import { DailyProgress, TipCategory } from '../types/nutrition';
import { WarmupPanel } from './WarmupPanel';

interface TipsViewProps {
  savedTipIds: string[];
  onToggleSaveTip: (tipId: string) => void;
  soundEnabled: boolean;
  warmupDoneToday: boolean;
  dailyProgressByDate: Record<string, DailyProgress>;
  onCompleteWarmup: (isStrength?: boolean) => void;
  initialSubTab?: 'tips' | 'warmup' | null;
  onClearInitialSubTab?: () => void;
}

const CATEGORIES: Array<'Все' | 'Сохранённые' | TipCategory> = [
  'Все',
  'Сохранённые',
  'Белок и мышцы',
  'Клетчатка и животик',
  'Вода и отёки',
  'Сладкое без срывов',
  'Режим и сон',
  'Движение',
];

export const TipsView: React.FC<TipsViewProps> = ({
  savedTipIds,
  onToggleSaveTip,
  soundEnabled,
  warmupDoneToday,
  dailyProgressByDate,
  onCompleteWarmup,
  initialSubTab,
  onClearInitialSubTab,
}) => {
  const [subTab, setSubTab] = useState<'tips' | 'warmup'>(initialSubTab || 'tips');
  const [selectedCategory, setSelectedCategory] = useState<'Все' | 'Сохранённые' | TipCategory>('Все');
  const [spotlightIndex, setSpotlightIndex] = useState(0);

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab);
      onClearInitialSubTab?.();
    }
  }, [initialSubTab, onClearInitialSubTab]);

  const spotlightTip = HEALTH_TIPS[spotlightIndex % HEALTH_TIPS.length];

  const filteredTips = useMemo(() => {
    if (selectedCategory === 'Все') return HEALTH_TIPS;
    if (selectedCategory === 'Сохранённые') {
      return HEALTH_TIPS.filter((t) => savedTipIds.includes(t.id));
    }
    return HEALTH_TIPS.filter((t) => t.category === selectedCategory);
  }, [selectedCategory, savedTipIds]);

  const handleNextTip = () => {
    setSpotlightIndex((prev) => (prev + 1) % HEALTH_TIPS.length);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
            {subTab === 'warmup' ? 'Движение и домашний тонус' : 'Короткие советы для здоровья'}
          </h1>
          <p className="text-[#5E584F] dark:text-[#B8B1A6] mt-1">
            {subTab === 'warmup'
              ? 'Бережные упражнения для удержания веса и плоского животика — понятно, без перегруза и с опорой.'
              : 'Простые привычки без жёстких ограничений — на основе современных исследований питания.'}
          </p>
        </div>

        <div className="inline-flex p-1 rounded-2xl bg-[#EFEAE0] dark:bg-[#24211D] border border-[#E6E0D4] dark:border-[#33302B] self-start shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('tips')}
            className={`min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'tips'
                ? 'bg-white dark:bg-[#322E28] text-[#1F1D1A] dark:text-[#F2EFE9] shadow-xs'
                : 'text-[#5E584F] dark:text-[#B8B1A6]'
            }`}
          >
            <Lightbulb className="w-4 h-4 text-[#B85D38] dark:text-[#E08A63]" />
            Советы ({HEALTH_TIPS.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('warmup')}
            className={`min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'warmup'
                ? 'bg-white dark:bg-[#322E28] text-[#1F1D1A] dark:text-[#F2EFE9] shadow-xs'
                : 'text-[#5E584F] dark:text-[#B8B1A6]'
            }`}
          >
            <Activity className="w-4 h-4 text-[#2F6B4B] dark:text-[#6BB68B]" />
            Движение и тонус
          </button>
        </div>
      </div>

      {subTab === 'warmup' ? (
        <WarmupPanel
          soundEnabled={soundEnabled}
          warmupDoneToday={warmupDoneToday}
          dailyProgressByDate={dailyProgressByDate}
          onCompleteWarmup={onCompleteWarmup}
        />
      ) : (
        <>
          {/* Режим карточки: Короткий совет с перелистыванием */}
          <section className="rounded-3xl bg-[#F4F1EA] dark:bg-[#221F1B] border border-[#E6E0D4] dark:border-[#33302B] p-5 sm:p-7 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#B85D38] dark:text-[#E08A63]">
                <Lightbulb className="w-4 h-4" />
                <span>Карточка · {spotlightTip.category}</span>
              </div>
              <span className="text-xs text-[#5E584F] dark:text-[#B8B1A6] tabular-nums">
                {(spotlightIndex % HEALTH_TIPS.length) + 1} из {HEALTH_TIPS.length}
              </span>
            </div>

            <div className="space-y-2.5">
              <h2 className="text-xl sm:text-2xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                {spotlightTip.title}
              </h2>
              <p className="text-base font-medium text-[#2F6B4B] dark:text-[#6BB68B]">
                {spotlightTip.summary}
              </p>
              <p className="text-sm sm:text-base text-[#4A453D] dark:text-[#D1CBBF] leading-relaxed">
                {spotlightTip.sciencePlain}
              </p>
              <div className="rounded-2xl bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] p-4 text-sm sm:text-base">
                <strong className="text-[#1F1D1A] dark:text-[#F2EFE9]">Простой шаг сегодня: </strong>
                <span className="text-[#4A453D] dark:text-[#D1CBBF]">{spotlightTip.dailyAction}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleNextTip}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#2F6B4B] hover:bg-[#25573C] text-white px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
              >
                <Shuffle className="w-4 h-4" />
                Следующий совет
              </button>

              <button
                type="button"
                onClick={() => onToggleSaveTip(spotlightTip.id)}
                className={`min-h-[44px] inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                  savedTipIds.includes(spotlightTip.id)
                    ? 'border-[#B85D38] bg-[#B85D38]/10 text-[#B85D38] dark:border-[#E08A63] dark:text-[#E08A63]'
                    : 'border-[#D9D1C3] dark:border-[#3A352E] bg-white dark:bg-[#201E1B] text-[#1F1D1A] dark:text-[#F2EFE9]'
                }`}
              >
                <Bookmark
                  className={`w-4 h-4 ${
                    savedTipIds.includes(spotlightTip.id) ? 'fill-current' : ''
                  }`}
                />
                {savedTipIds.includes(spotlightTip.id) ? 'В закладках' : 'Сохранить'}
              </button>
            </div>
          </section>

          {/* Фильтр по темам */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-[#2F6B4B] text-white'
                    : 'bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] text-[#4A453D] dark:text-[#D1CBBF] hover:border-[#2F6B4B]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Лента всех советов */}
          {filteredTips.length === 0 ? (
            <div className="rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#201E1B] p-8 text-center text-[#5E584F] dark:text-[#B8B1A6]">
              В закладках пока нет советов — нажимайте на флажок рядом с понравившейся карточкой.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredTips.map((tip) => {
                const saved = savedTipIds.includes(tip.id);
                return (
                  <div
                    key={tip.id}
                    className="rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#201E1B] p-5 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#2F6B4B] dark:text-[#6BB68B]">
                          {tip.category}
                        </span>
                        <button
                          type="button"
                          onClick={() => onToggleSaveTip(tip.id)}
                          aria-label={saved ? 'Убрать из закладок' : 'Сохранить совет'}
                          className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                            saved
                              ? 'text-[#B85D38] dark:text-[#E08A63]'
                              : 'text-[#8A8377] hover:text-[#1F1D1A] dark:hover:text-[#F2EFE9]'
                          }`}
                        >
                          <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                      <h3 className="text-lg font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                        {tip.title}
                      </h3>
                      <p className="text-sm font-medium text-[#4A453D] dark:text-[#D1CBBF]">
                        {tip.summary}
                      </p>
                      <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6] leading-relaxed">
                        {tip.sciencePlain}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#EFEAE0] dark:border-[#33302B] text-sm text-[#2F6B4B] dark:text-[#7AC89D] font-medium">
                      На практике: {tip.dailyAction}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Coffee,
  Cookie,
  HeartHandshake,
  Package,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import { RECIPES } from '../data/recipes';
import { CAFE_SWAPS, HEALTHY_HABIT_CARDS, SNACK_IDEAS } from '../data/snackIdeas';
import {
  CafeSwapItem,
  ExtraSnackEntry,
  Recipe,
  SashaCompatibility,
  SnackIdeaItem,
} from '../types/nutrition';

interface SnackIdeasPanelProps {
  sashaGoutMode: boolean;
  onToggleSashaGoutMode: () => void;
  onOpenGoutGuide: () => void;
  onOpenRecipe: (recipe: Recipe) => void;
  onAddExtraSnack: (snack: Omit<ExtraSnackEntry, 'id' | 'createdAt'>) => void;
}

type SnackSectionTab = 'home_nocook' | 'batch_prep' | 'sasha' | 'dessert' | 'cafe_habits';

const SECTION_TABS: {
  id: SnackSectionTab;
  label: string;
  countText?: string;
}[] = [
  { id: 'home_nocook', label: 'Дома без готовки', countText: '24' },
  { id: 'batch_prep', label: 'Заготовки 3–4 дня', countText: '24' },
  { id: 'sasha', label: 'Для Саши', countText: '24' },
  { id: 'dessert', label: 'Десерты 3–8 мин', countText: '24' },
  { id: 'cafe_habits', label: 'Кафе и привычки' },
];

const SASHA_STATUS_META: Record<
  SashaCompatibility,
  { label: string; textClass: string }
> = {
  safe: {
    label: 'Можно обоим',
    textClass: 'text-[#2F6B4B] dark:text-[#6BB68B]',
  },
  adapt: {
    label: 'Саше с оговоркой',
    textClass: 'text-[#7B5D19] dark:text-[#E5C97B]',
  },
  marina_only: {
    label: 'Только Марине',
    textClass: 'text-[#B85D38] dark:text-[#E08A63]',
  },
};

const CAFE_SECTIONS: ('Все' | CafeSwapItem['section'])[] = [
  'Все',
  'Супы',
  'Горячее и гарниры',
  'Салаты и закуски',
  'Десерты и напитки',
];

export const SnackIdeasPanel: React.FC<SnackIdeasPanelProps> = ({
  sashaGoutMode,
  onToggleSashaGoutMode,
  onOpenGoutGuide,
  onOpenRecipe,
  onAddExtraSnack,
}) => {
  const [section, setSection] = useState<SnackSectionTab>('home_nocook');
  const [sashaSubFilter, setSashaSubFilter] = useState<'all' | 'sasha_trip' | 'sasha_moment'>('all');
  const [onlySashaSafe, setOnlySashaSafe] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [addedToast, setAddedToast] = useState<string | null>(null);
  const [cafeAreaFilter, setCafeAreaFilter] = useState<'Все' | CafeSwapItem['section']>('Все');
  const [cafeOrHabits, setCafeOrHabits] = useState<'all' | 'cafe' | 'habits'>('all');

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleLogSnackToday = (item: SnackIdeaItem) => {
    onAddExtraSnack({
      title: item.title,
      portionLabel: item.portionLabel,
      macros: item.macros,
      comfortNote: item.whyItHelps,
    });
    setAddedToast(`«${item.title}» добавлено в сегодняшний день`);
    window.setTimeout(() => setAddedToast(null), 3500);
  };

  const filteredIdeas = useMemo(() => {
    if (section === 'cafe_habits') return [];

    let list = SNACK_IDEAS.filter((item) => {
      if (section === 'sasha') {
        if (sashaSubFilter === 'all') {
          return item.category === 'sasha_trip' || item.category === 'sasha_moment';
        }
        return item.category === sashaSubFilter;
      }
      return item.category === section;
    });

    if (onlySashaSafe) {
      list = list.filter((item) => item.sashaStatus !== 'marina_only');
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.ingredientsShort.toLowerCase().includes(q) ||
          item.whyItHelps.toLowerCase().includes(q)
      );
    }

    return list;
  }, [section, sashaSubFilter, onlySashaSafe, searchQuery]);

  const filteredCafeSwaps = useMemo(() => {
    let list = CAFE_SWAPS;
    if (cafeAreaFilter !== 'Все') {
      list = list.filter((c) => c.section === cafeAreaFilter);
    }
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (c) =>
          c.insteadOf.toLowerCase().includes(q) ||
          c.betterChoice.toLowerCase().includes(q) ||
          c.whyMarina.toLowerCase().includes(q) ||
          c.sashaRule.toLowerCase().includes(q)
      );
    }
    return list;
  }, [cafeAreaFilter, searchQuery]);

  const filteredHabits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return HEALTHY_HABIT_CARDS;
    return HEALTHY_HABIT_CARDS.filter(
      (h) =>
        h.situation.toLowerCase().includes(q) ||
        h.habit.toLowerCase().includes(q) ||
        h.whyItWorks.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const sectionDescription = (() => {
    switch (section) {
      case 'home_nocook':
        return 'Когда мама одна дома и не хочется мыть сковородки — 24 быстрые белковые сборки за 1–4 минуты.';
      case 'batch_prep':
        return '24 заготовки: один раз сделали за 15–20 минут — и 3–4 дня в холодильнике всегда ждёт готовый перекус.';
      case 'sasha':
        return 'Что удобно сложить Саше в дорогу и что предложить прямо сейчас вместо сыра или колбасы перед сном.';
      case 'dessert':
        return '24 полезных десерта за 3–8 минут без сахара и тяжёлого крема — можно спокойно пить с чаем.';
      case 'cafe_habits':
        return 'Простая шпаргалка, что заказать в кафе на двоих, и 8 бытовых привычек без лишней силы воли.';
    }
  })();

  return (
    <div className="space-y-5">
      {/* Верхний блок-пояснение + режим Саши */}
      <div className="rounded-3xl bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
              Перекусы, заготовки и выручалки
            </h2>
            <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6] mt-1">
              {sectionDescription}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleSashaGoutMode}
              className={`min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                sashaGoutMode
                  ? 'bg-[#2F6B4B] border-[#2F6B4B] text-white'
                  : 'bg-[#FAF8F4] dark:bg-[#26231F] border-[#E6E0D4] dark:border-[#33302B] text-[#4A453D] dark:text-[#D1CBBF]'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              {sashaGoutMode ? 'Подагра Саши: учтена' : 'Учитывать подагру Саши'}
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
        </div>

        {/* 5 основных вкладок раздела */}
        <div className="flex flex-wrap gap-2">
          {SECTION_TABS.map((tab) => {
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#2F6B4B] text-white'
                    : 'bg-[#FAF8F4] dark:bg-[#26231F] border border-[#E6E0D4] dark:border-[#33302B] text-[#4A453D] dark:text-[#D1CBBF] hover:border-[#2F6B4B]'
                }`}
              >
                {tab.id === 'home_nocook' && <Utensils className="w-4 h-4" />}
                {tab.id === 'batch_prep' && <Package className="w-4 h-4" />}
                {tab.id === 'sasha' && <Briefcase className="w-4 h-4" />}
                {tab.id === 'dessert' && <Cookie className="w-4 h-4" />}
                {tab.id === 'cafe_habits' && <Coffee className="w-4 h-4" />}
                <span>{tab.label}</span>
                {tab.countText && (
                  <span
                    className={`text-xs tabular-nums ${
                      active ? 'text-white/85' : 'text-[#8A8377] dark:text-[#9E978B]'
                    }`}
                  >
                    {tab.countText}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Строка поиска и доп-фильтры */}
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8A8377] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                section === 'cafe_habits'
                  ? 'Поиск по блюдам кафе или привычкам (например: суп, шашлык, салат)'
                  : 'Найти по продукту или названию (например: творог, яблоко, индейка)'
              }
              className="w-full min-h-[44px] pl-10 pr-9 rounded-xl border border-[#D9D1C3] dark:border-[#3A352E] bg-[#FAF8F4] dark:bg-[#26231F] text-sm text-[#1F1D1A] dark:text-[#F2EFE9] placeholder:text-[#8A8377] focus:outline-none focus:border-[#2F6B4B]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Очистить поиск"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center absolute right-1 top-1/2 -translate-y-1/2 text-[#8A8377] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {section !== 'cafe_habits' && (
            <button
              type="button"
              onClick={() => setOnlySashaSafe((v) => !v)}
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                onlySashaSafe
                  ? 'bg-[#F4F7F4] dark:bg-[#1E2922] border-[#2F6B4B] text-[#2F6B4B] dark:text-[#6BB68B]'
                  : 'bg-[#FAF8F4] dark:bg-[#26231F] border-[#E6E0D4] dark:border-[#33302B] text-[#4A453D] dark:text-[#D1CBBF]'
              }`}
            >
              {onlySashaSafe && <Check className="w-4 h-4" />}
              Подходит и Саше
            </button>
          )}
        </div>

        {/* Подфильтр внутри «Для Саши» */}
        {section === 'sasha' && (
          <div className="flex flex-wrap gap-2 pt-1 border-t border-[#EFEAE0] dark:border-[#33302B]">
            {[
              { id: 'all' as const, label: 'Все идеи (24)' },
              { id: 'sasha_trip' as const, label: 'Сложить с собой в дорогу (12)' },
              { id: 'sasha_moment' as const, label: 'Перекус в моменте дома (12)' },
            ].map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSashaSubFilter(sub.id)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  sashaSubFilter === sub.id
                    ? 'bg-[#B85D38] text-white'
                    : 'bg-[#FAF8F4] dark:bg-[#26231F] border border-[#E6E0D4] dark:border-[#33302B] text-[#4A453D] dark:text-[#D1CBBF]'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {addedToast && (
        <div className="rounded-2xl bg-[#2F6B4B] text-white px-4 py-3 text-sm font-semibold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{addedToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setAddedToast(null)}
            aria-label="Скрыть уведомление"
            className="p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Содержимое «Кафе и привычки» */}
      {section === 'cafe_habits' ? (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all' as const, label: 'Показать всё' },
              { id: 'cafe' as const, label: `Шпаргалка для кафе (${CAFE_SWAPS.length})` },
              { id: 'habits' as const, label: `Здоровые привычки (${HEALTHY_HABIT_CARDS.length})` },
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setCafeOrHabits(mode.id)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-sm font-semibold cursor-pointer ${
                  cafeOrHabits === mode.id
                    ? 'bg-[#2F6B4B] text-white'
                    : 'bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] text-[#4A453D] dark:text-[#D1CBBF]'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          {cafeOrHabits !== 'habits' && (
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h3 className="text-lg font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                  Шпаргалка заказа в кафе: вместо чего выбрать лучше
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {CAFE_SECTIONS.map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setCafeAreaFilter(sec)}
                      className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap ${
                        cafeAreaFilter === sec
                          ? 'bg-[#B85D38] text-white'
                          : 'bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] text-[#5E584F] dark:text-[#B8B1A6]'
                      }`}
                    >
                      {sec}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredCafeSwaps.map((swap) => (
                  <div
                    key={swap.id}
                    className="rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#201E1B] p-4 sm:p-5 space-y-3"
                  >
                    <div className="text-xs font-semibold text-[#2F6B4B] dark:text-[#6BB68B]">
                      {swap.section}
                    </div>

                    <div className="space-y-2">
                      <div className="rounded-xl bg-[#FDF5F1] dark:bg-[#2B201B] border border-[#ECD3C6] dark:border-[#4D3428] px-3.5 py-2.5 text-sm">
                        <span className="font-semibold text-[#7A3519] dark:text-[#F0B499]">
                          Вместо:{' '}
                        </span>
                        <span className="text-[#4A3B34] dark:text-[#E8CEC2]">{swap.insteadOf}</span>
                      </div>

                      <div className="rounded-xl bg-[#F4F7F4] dark:bg-[#1E2922] border border-[#DCE6DC] dark:border-[#2E3F34] px-3.5 py-2.5 text-sm">
                        <span className="font-semibold text-[#234E36] dark:text-[#96D1AE]">
                          Лучше выбрать:{' '}
                        </span>
                        <span className="text-[#1F1D1A] dark:text-[#F2EFE9] font-medium">
                          {swap.betterChoice}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-[#5E584F] dark:text-[#B8B1A6] leading-relaxed">
                      <strong className="text-[#1F1D1A] dark:text-[#F2EFE9]">Марине:</strong>{' '}
                      {swap.whyMarina}
                    </p>
                    <p className="text-xs sm:text-sm text-[#3A4A40] dark:text-[#CFE0D5] leading-relaxed">
                      <strong className="text-[#2F6B4B] dark:text-[#6BB68B]">Саше (стол №6):</strong>{' '}
                      {swap.sashaRule}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {cafeOrHabits !== 'cafe' && (
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <HeartHandshake className="w-5 h-5 text-[#2F6B4B] dark:text-[#6BB68B]" />
                <h3 className="text-lg font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                  8 спокойных бытовых привычек для мамы и Саши
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredHabits.map((habit) => (
                  <div
                    key={habit.id}
                    className="rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#201E1B] p-4 sm:p-5 space-y-2"
                  >
                    <div className="text-xs font-semibold text-[#B85D38] dark:text-[#E08A63]">
                      Ситуация: {habit.situation}
                    </div>
                    <h4 className="text-base font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] leading-snug">
                      {habit.habit}
                    </h4>
                    <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6] leading-relaxed">
                      {habit.whyItWorks}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        /* Список карточек с перекусами / заготовками / идеями для Саши / десертами */
        <>
          <div className="flex items-center justify-between text-xs sm:text-sm text-[#5E584F] dark:text-[#B8B1A6] px-1">
            <span>
              Найдено вариантов: <strong className="tabular-nums">{filteredIdeas.length}</strong>
            </span>
            <span>Нажмите «Как сделать», чтобы раскрыть пошаговую инструкцию</span>
          </div>

          {filteredIdeas.length === 0 ? (
            <div className="rounded-3xl border border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#201E1B] p-8 text-center space-y-2">
              <Sparkles className="w-7 h-7 mx-auto text-[#B85D38] dark:text-[#E08A63]" />
              <h3 className="text-lg font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                По этому запросу ничего не нашлось
              </h3>
              <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6]">
                Попробуйте очистить поиск или отключить фильтр «Подходит и Саше».
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredIdeas.map((item) => {
                const isExpanded = expandedIds.includes(item.id);
                const sashaMeta = SASHA_STATUS_META[item.sashaStatus];
                const linkedRecipe = item.linkedRecipeId
                  ? RECIPES.find((r) => r.id === item.linkedRecipeId)
                  : undefined;

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#201E1B] p-4 sm:p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs sm:text-sm">
                        <span className="text-[#5E584F] dark:text-[#B8B1A6] inline-flex flex-wrap items-center gap-1.5 tabular-nums">
                          <Clock className="w-3.5 h-3.5 text-[#2F6B4B] dark:text-[#6BB68B]" />
                          <span>{item.prepTimeLabel}</span>
                          {item.storageLabel && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-medium text-[#1F1D1A] dark:text-[#F2EFE9]">
                                {item.storageLabel}
                              </span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>{item.portionLabel}</span>
                        </span>

                        <span className={`font-semibold inline-flex items-center gap-1 ${sashaMeta.textClass}`}>
                          <ShieldCheck className="w-3.5 h-3.5" />
                          {sashaMeta.label}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-base sm:text-lg font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6] mt-0.5">
                          {item.subtitle}
                        </p>
                      </div>

                      <div className="text-xs text-[#4A453D] dark:text-[#D1CBBF] bg-[#FAF8F4] dark:bg-[#25221E] rounded-xl px-3 py-2 border border-[#EFEAE0] dark:border-[#33302B]">
                        <div className="font-medium">{item.ingredientsShort}</div>
                        <div className="text-[#5E584F] dark:text-[#B8B1A6] mt-1 tabular-nums">
                          {item.macros.kcal} ккал · Белок {item.macros.protein} г · Жиры{' '}
                          {item.macros.fat} г · Угл {item.macros.carbs} г · Клетчатка{' '}
                          {item.macros.fiber} г
                        </div>
                      </div>

                      <p className="text-xs sm:text-sm text-[#234E36] dark:text-[#96D1AE]">
                        {item.whyItHelps}
                      </p>

                      {item.sashaNote && (
                        <p
                          className={`text-xs leading-relaxed ${
                            item.sashaStatus === 'marina_only'
                              ? 'text-[#B85D38] dark:text-[#E08A63]'
                              : 'text-[#7B5D19] dark:text-[#E5C97B]'
                          }`}
                        >
                          Для Саши: {item.sashaNote}
                        </p>
                      )}

                      {isExpanded && (
                        <ol className="space-y-2 pt-2 border-t border-[#EFEAE0] dark:border-[#33302B]">
                          {item.steps.map((step, idx) => (
                            <li
                              key={idx}
                              className="flex items-start gap-2.5 text-sm text-[#1F1D1A] dark:text-[#F2EFE9] leading-relaxed"
                            >
                              <span className="w-5 h-5 rounded-full bg-[#2F6B4B]/15 dark:bg-[#2F6B4B]/35 text-[#2F6B4B] dark:text-[#96D1AE] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                                {idx + 1}
                              </span>
                              <span>{step}</span>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EFEAE0] dark:border-[#33302B]">
                      <button
                        type="button"
                        onClick={() => toggleExpand(item.id)}
                        className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold bg-[#FAF8F4] dark:bg-[#2A2723] border border-[#E6E0D4] dark:border-[#33302B] text-[#1F1D1A] dark:text-[#F2EFE9] hover:border-[#2F6B4B] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="w-4 h-4" />
                            Скрыть шаги
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-4 h-4" />
                            Как сделать ({item.steps.length})
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleLogSnackToday(item)}
                        title="Добавить в сегодняшний учёт вне меню"
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold bg-[#2F6B4B] hover:bg-[#25573C] text-white transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-4 h-4" />
                        В сегодня
                      </button>

                      {linkedRecipe && (
                        <button
                          type="button"
                          onClick={() => onOpenRecipe(linkedRecipe)}
                          title="Открыть похожий подробный рецепт"
                          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold border border-[#E6E0D4] dark:border-[#33302B] text-[#2F6B4B] dark:text-[#6BB68B] hover:bg-[#FAF8F4] dark:hover:bg-[#2A2723] cursor-pointer whitespace-nowrap"
                        >
                          <BookOpen className="w-4 h-4" />
                          Рецепт
                        </button>
                      )}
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

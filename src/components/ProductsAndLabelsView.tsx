import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  ChevronRight,
  HelpCircle,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { FOOD_PRODUCTS } from '../data/products';
import { LABEL_EXAMPLES, LABEL_THREE_STEPS } from '../data/labelsAndTips';
import {
  FoodProduct,
  MacroValues,
  NutrientKey,
  NutrientLevel,
} from '../types/nutrition';
import { formatNumRu } from '../utils/formatters';

interface ProductsAndLabelsViewProps {
  dailyTargets: MacroValues;
  excludedProductIds: string[];
  onToggleExcludeProduct: (productId: string) => void;
  onOpenNutrientInfo: (key: NutrientKey) => void;
  initialProductId?: string | null;
  onClearInitialProduct?: () => void;
}

const CATEGORIES: Array<'Все' | FoodProduct['category']> = [
  'Все',
  'Овощи и зелень',
  'Фрукты и ягоды',
  'Молочное и яйца',
  'Рыба и мясо',
  'Крупы и хлеб',
  'Масла, орехи и семена',
];

function levelHintColor(level: NutrientLevel): string {
  if (level === 'много') return 'text-[#2F6B4B] dark:text-[#6BB68B] font-semibold';
  if (level === 'средне') return 'text-[#B85D38] dark:text-[#E08A63] font-medium';
  return 'text-[#6D665C] dark:text-[#A39C90]';
}

export const ProductsAndLabelsView: React.FC<ProductsAndLabelsViewProps> = ({
  dailyTargets,
  excludedProductIds,
  onToggleExcludeProduct,
  onOpenNutrientInfo,
  initialProductId,
  onClearInitialProduct,
}) => {
  const [subTab, setSubTab] = useState<'encyclopedia' | 'labels'>('encyclopedia');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Все' | FoodProduct['category']>('Все');
  const [activeProduct, setActiveProduct] = useState<FoodProduct | null>(null);
  const [measureMode, setMeasureMode] = useState<'serving' | '100g'>('serving');
  const [labelSides, setLabelSides] = useState<Record<string, 'front' | 'back'>>({});

  useEffect(() => {
    if (initialProductId) {
      const found = FOOD_PRODUCTS.find((p) => p.id === initialProductId);
      if (found) {
        setSubTab('encyclopedia');
        setActiveProduct(found);
      }
      onClearInitialProduct?.();
    }
  }, [initialProductId, onClearInitialProduct]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FOOD_PRODUCTS.filter((p) => {
      const catOk = selectedCategory === 'Все' || p.category === selectedCategory;
      const textOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.waistTip.toLowerCase().includes(q) ||
        p.vitamins.some((v) => v.name.toLowerCase().includes(q));
      return catOk && textOk;
    });
  }, [search, selectedCategory]);

  const scaleFactor =
    activeProduct && measureMode === 'serving' ? activeProduct.typicalServingGrams / 100 : 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
            Продукты и этикетки
          </h1>
          <p className="text-[#5E584F] dark:text-[#B8B1A6] mt-1">
            {FOOD_PRODUCTS.length} популярных продуктов из любого магазина: масла, семена, фрукты, рыба, мясо, крупы и готовые блюда — с мерой и ограничениями.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-2xl bg-[#EFEAE0] dark:bg-[#24211D] border border-[#E6E0D4] dark:border-[#33302B] self-start shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('encyclopedia')}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'encyclopedia'
                ? 'bg-white dark:bg-[#322E28] text-[#1F1D1A] dark:text-[#F2EFE9] shadow-xs'
                : 'text-[#5E584F] dark:text-[#B8B1A6]'
            }`}
          >
            Энциклопедия
          </button>
          <button
            type="button"
            onClick={() => setSubTab('labels')}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'labels'
                ? 'bg-white dark:bg-[#322E28] text-[#1F1D1A] dark:text-[#F2EFE9] shadow-xs'
                : 'text-[#5E584F] dark:text-[#B8B1A6]'
            }`}
          >
            Шпаргалка по этикеткам
          </button>
        </div>
      </div>

      {subTab === 'encyclopedia' ? (
        <div className="space-y-5">
          {/* Поиск */}
          <div className="relative">
            <Search className="w-5 h-5 text-[#8A8377] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Найти продукт или витамин (например: финики, пельмени, кунжут, масло)"
              className="w-full min-h-[48px] pl-11 pr-10 rounded-2xl border border-[#D9D1C3] dark:border-[#3A352E] bg-white dark:bg-[#201E1B] text-[#1F1D1A] dark:text-[#F2EFE9] placeholder:text-[#8A8377] focus:outline-none focus:border-[#2F6B4B]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Очистить поиск"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center absolute right-1.5 top-1/2 -translate-y-1/2 text-[#8A8377] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Фильтры по категориям */}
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

          {/* Список продуктов */}
          {filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#201E1B] p-8 text-center text-[#5E584F] dark:text-[#B8B1A6]">
              По запросу «{search}» ничего не нашлось. Попробуйте другое слово.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProducts.map((product) => {
                const isExcluded = excludedProductIds.includes(product.id);
                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => setActiveProduct(product)}
                    className={`text-left rounded-2xl border p-4 sm:p-5 transition-colors flex flex-col justify-between gap-3 cursor-pointer group ${
                      isExcluded
                        ? 'border-[#B85D38]/40 bg-[#FDF8F6] dark:bg-[#261E1B]'
                        : 'border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#201E1B] hover:border-[#2F6B4B]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#5E584F] dark:text-[#B8B1A6]">
                        <span>
                          {product.category}
                          {product.cautionNote ? ' · Важна мера' : ''}
                          {isExcluded ? ' · Исключён' : ''}
                        </span>
                        <span className="tabular-nums shrink-0">{product.per100g.kcal} ккал / 100 г</span>
                      </div>
                      <h3 className="text-lg font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] mt-1 group-hover:text-[#2F6B4B] dark:group-hover:text-[#6BB68B] flex items-center justify-between gap-2">
                        <span>{product.name}</span>
                        <ChevronRight className="w-4 h-4 shrink-0 text-[#8A8377]" />
                      </h3>
                    </div>

                    <div className="grid grid-cols-2 gap-x-3 gap-y-1 pt-2 border-t border-[#EFEAE0] dark:border-[#33302B] text-xs sm:text-sm tabular-nums">
                      <div>
                        <span className="text-[#5E584F] dark:text-[#B8B1A6]">Белок: </span>
                        <span className={levelHintColor(product.levels.protein)}>
                          {formatNumRu(product.per100g.protein)} г ({product.levels.protein})
                        </span>
                      </div>
                      <div>
                        <span className="text-[#5E584F] dark:text-[#B8B1A6]">Клетчатка: </span>
                        <span className={levelHintColor(product.levels.fiber)}>
                          {formatNumRu(product.per100g.fiber)} г ({product.levels.fiber})
                        </span>
                      </div>
                      <div>
                        <span className="text-[#5E584F] dark:text-[#B8B1A6]">Жиры: </span>
                        <span className="text-[#1F1D1A] dark:text-[#E5E0D5]">
                          {formatNumRu(product.per100g.fat)} г
                        </span>
                      </div>
                      <div>
                        <span className="text-[#5E584F] dark:text-[#B8B1A6]">Углев.: </span>
                        <span className="text-[#1F1D1A] dark:text-[#E5E0D5]">
                          {formatNumRu(product.per100g.carbs)} г
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* ШПАРГАЛКА ПО ЭТИКЕТКАМ */
        <div className="space-y-6">
          <div className="rounded-3xl bg-[#F4F1EA] dark:bg-[#221F1B] border border-[#E6E0D4] dark:border-[#33302B] p-5 sm:p-6 space-y-4">
            <h2 className="text-xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
              Правило 3 шагов у полки в магазине
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {LABEL_THREE_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] p-4 space-y-1.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-full bg-[#2F6B4B] text-white text-sm font-semibold flex items-center justify-center shrink-0">
                      {item.step}
                    </span>
                    <h3 className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] text-base">
                      {item.title}
                    </h3>
                  </div>
                  <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6] leading-relaxed pt-1">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
              Примеры реальных продуктов: что спереди и что на обороте
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {LABEL_EXAMPLES.map((ex) => {
                const side = labelSides[ex.id] || 'back';
                const isGood = ex.verdict === 'хороший выбор';
                return (
                  <div
                    key={ex.id}
                    className="rounded-3xl border border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#201E1B] p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                        <span className="text-[#5E584F] dark:text-[#B8B1A6]">{ex.category}</span>
                        <span
                          className={`inline-flex items-center gap-1.5 font-semibold ${
                            isGood
                              ? 'text-[#2F6B4B] dark:text-[#6BB68B]'
                              : 'text-[#B85D38] dark:text-[#E08A63]'
                          }`}
                        >
                          {isGood ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <AlertTriangle className="w-4 h-4" />
                          )}
                          {isGood ? 'Хороший выбор' : 'Частый подвох'}
                        </span>
                      </div>

                      <h3 className="text-lg font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                        {ex.title}
                      </h3>

                      <div className="inline-flex p-1 rounded-xl bg-[#EFEAE0] dark:bg-[#2A2723]">
                        <button
                          type="button"
                          onClick={() =>
                            setLabelSides((prev) => ({ ...prev, [ex.id]: 'front' }))
                          }
                          className={`min-h-[38px] px-3 py-1 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
                            side === 'front'
                              ? 'bg-white dark:bg-[#3A352E] text-[#1F1D1A] dark:text-[#F2EFE9]'
                              : 'text-[#5E584F] dark:text-[#B8B1A6]'
                          }`}
                        >
                          Что обещает реклама
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setLabelSides((prev) => ({ ...prev, [ex.id]: 'back' }))
                          }
                          className={`min-h-[38px] px-3 py-1 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
                            side === 'back'
                              ? 'bg-white dark:bg-[#3A352E] text-[#1F1D1A] dark:text-[#F2EFE9]'
                              : 'text-[#5E584F] dark:text-[#B8B1A6]'
                          }`}
                        >
                          Что на обороте на самом деле
                        </button>
                      </div>

                      {side === 'front' ? (
                        <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#26231F] p-4 border border-[#EFEAE0] dark:border-[#33302B] space-y-1.5">
                          <div className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                            {ex.frontLabel}
                          </div>
                          <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6]">
                            {ex.marketingClaim}
                          </p>
                        </div>
                      ) : (
                        <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#26231F] p-4 border border-[#EFEAE0] dark:border-[#33302B] space-y-2.5 text-sm">
                          <div>
                            <span className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                              Состав:{' '}
                            </span>
                            <span className="text-[#4A453D] dark:text-[#D1CBBF]">
                              {ex.backComposition}
                            </span>
                          </div>
                          <div className="text-xs sm:text-sm font-medium text-[#2F6B4B] dark:text-[#6BB68B] tabular-nums">
                            {ex.per100gSummary}
                          </div>
                          <ul className="space-y-1.5 pt-1">
                            {ex.traps.map((t, i) => (
                              <li
                                key={i}
                                className="flex items-start gap-2 text-[#4A453D] dark:text-[#D1CBBF]"
                              >
                                <span className="text-[#B85D38] dark:text-[#E08A63] font-bold">•</span>
                                <span>{t}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    <div className="rounded-2xl bg-[#F1F6F2] dark:bg-[#1E2B22] border border-[#DCE6DC] dark:border-[#2E3F34] p-3.5 text-sm space-y-1">
                      <div className="font-semibold text-[#234E36] dark:text-[#96D1AE] flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                        Лучший выбор:
                      </div>
                      <p className="text-[#3A4A40] dark:text-[#CFE0D5]">{ex.betterAlternative}</p>
                      <p className="text-xs font-medium text-[#2F6B4B] dark:text-[#7AC89D] pt-1">
                        Правило: {ex.ruleOfThumb}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Карточка продукта с кликабельными нутриентами и кнопкой исключения */}
      {activeProduct && (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/55 backdrop-blur-xs p-0 md:p-6"
          onClick={() => setActiveProduct(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeProduct.name}
            className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-t-3xl md:rounded-3xl bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="md:hidden pt-3 pb-1 flex justify-center shrink-0">
              <div className="w-10 h-1.5 rounded-full bg-[#D9D1C3] dark:bg-[#44403A]" />
            </div>

            <div className="px-5 sm:px-6 pt-3 pb-4 border-b border-[#EFEAE0] dark:border-[#33302B] flex items-start justify-between gap-3 shrink-0">
              <div>
                <div className="text-xs sm:text-sm text-[#5E584F] dark:text-[#B8B1A6]">
                  {activeProduct.category}
                </div>
                <h2 className="text-xl sm:text-2xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] mt-0.5">
                  {activeProduct.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveProduct(null)}
                aria-label="Закрыть"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5E584F] dark:text-[#B8B1A6] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto px-5 sm:px-6 py-5 space-y-5 pb-safe">
              {/* Переключатель: на порцию / на 100 г */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="inline-flex p-1 rounded-xl bg-[#EFEAE0] dark:bg-[#2A2723] self-start">
                  <button
                    type="button"
                    onClick={() => setMeasureMode('serving')}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                      measureMode === 'serving'
                        ? 'bg-white dark:bg-[#3A352E] text-[#1F1D1A] dark:text-[#F2EFE9]'
                        : 'text-[#5E584F] dark:text-[#B8B1A6]'
                    }`}
                  >
                    В порции ({activeProduct.typicalServingGrams} г)
                  </button>
                  <button
                    type="button"
                    onClick={() => setMeasureMode('100g')}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                      measureMode === '100g'
                        ? 'bg-white dark:bg-[#3A352E] text-[#1F1D1A] dark:text-[#F2EFE9]'
                        : 'text-[#5E584F] dark:text-[#B8B1A6]'
                    }`}
                  >
                    На 100 г
                  </button>
                </div>
                <span className="text-xs sm:text-sm text-[#5E584F] dark:text-[#B8B1A6]">
                  {measureMode === 'serving'
                    ? activeProduct.typicalServingLabel
                    : 'Стандартная таблица на 100 г'}
                </span>
              </div>

              {/* Кликабельные шкалы нутриентов */}
              <div className="rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-[#FAF8F4] dark:bg-[#25221E] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs text-[#5E584F] dark:text-[#B8B1A6]">
                  <span>Нажмите на любую строку, чтобы узнать, зачем это организму</span>
                  <HelpCircle className="w-4 h-4 shrink-0 text-[#2F6B4B] dark:text-[#6BB68B]" />
                </div>

                <button
                  type="button"
                  onClick={() => onOpenNutrientInfo('kcal')}
                  className="w-full flex items-center justify-between border-b border-[#EFEAE0] dark:border-[#33302B] pb-2.5 text-left hover:text-[#2F6B4B] cursor-pointer"
                >
                  <span className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] underline decoration-dotted underline-offset-4">
                    Энергетическая ценность
                  </span>
                  <span className="font-bold text-lg tabular-nums text-[#1F1D1A] dark:text-[#F2EFE9]">
                    {Math.round(activeProduct.per100g.kcal * scaleFactor)} ккал{' '}
                    <span className="text-xs font-normal text-[#5E584F] dark:text-[#B8B1A6]">
                      ({Math.round((activeProduct.per100g.kcal * scaleFactor * 100) / dailyTargets.kcal)}% цели дня)
                    </span>
                  </span>
                </button>

                {[
                  {
                    key: 'protein' as NutrientKey,
                    label: 'Белки',
                    grams: activeProduct.per100g.protein * scaleFactor,
                    norm: dailyTargets.protein,
                    level: activeProduct.levels.protein,
                    barColor: 'bg-[#2F6B4B] dark:bg-[#5DA67E]',
                  },
                  {
                    key: 'fiber' as NutrientKey,
                    label: 'Клетчатка',
                    grams: activeProduct.per100g.fiber * scaleFactor,
                    norm: dailyTargets.fiber,
                    level: activeProduct.levels.fiber,
                    barColor: 'bg-[#B85D38] dark:bg-[#E08A63]',
                  },
                  {
                    key: 'fat' as NutrientKey,
                    label: 'Жиры',
                    grams: activeProduct.per100g.fat * scaleFactor,
                    norm: dailyTargets.fat,
                    level: activeProduct.levels.fat,
                    barColor: 'bg-[#C89B54]',
                  },
                  {
                    key: 'carbs' as NutrientKey,
                    label: 'Углеводы',
                    grams: activeProduct.per100g.carbs * scaleFactor,
                    norm: dailyTargets.carbs,
                    level: activeProduct.levels.carbs,
                    barColor: 'bg-[#498CA6]',
                  },
                ].map((row) => {
                  const pct = Math.min(100, Math.round((row.grams / row.norm) * 100));
                  return (
                    <button
                      key={row.key}
                      type="button"
                      onClick={() => onOpenNutrientInfo(row.key)}
                      className="w-full text-left space-y-1.5 rounded-xl p-1.5 -mx-1.5 hover:bg-white dark:hover:bg-[#201E1B] transition-colors cursor-pointer"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                        <span className="font-semibold text-[#2F6B4B] dark:text-[#6BB68B] underline decoration-dotted underline-offset-2">
                          {row.label}
                        </span>
                        <span className="tabular-nums text-[#1F1D1A] dark:text-[#F2EFE9]">
                          <strong>{formatNumRu(row.grams)} г</strong>{' '}
                          <span className="text-[#5E584F] dark:text-[#B8B1A6]">
                            · {pct}% нормы · {row.level}
                          </span>
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#E6E0D4] dark:bg-[#38342E] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${row.barColor}`}
                          style={{ width: `${Math.max(pct, row.grams > 0 ? 4 : 0)}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Витамины и минералы */}
              {activeProduct.vitamins.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#B85D38] dark:text-[#E08A63]" />
                    Главные витамины и минералы
                  </h3>
                  <div className="space-y-2">
                    {activeProduct.vitamins.map((v) => (
                      <div
                        key={v.name}
                        className="rounded-xl border border-[#EFEAE0] dark:border-[#33302B] bg-[#FAF8F4] dark:bg-[#25221E] p-3 text-sm"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                            {v.name}
                          </span>
                          <span className="text-xs font-medium text-[#2F6B4B] dark:text-[#6BB68B] tabular-nums">
                            {v.amountText} (≈{v.dailyPct}% дня)
                          </span>
                        </div>
                        <p className="text-[#5E584F] dark:text-[#B8B1A6] mt-0.5">
                          {v.whyItMatters}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Практические советы простым языком */}
              <div className="space-y-3 text-sm sm:text-base">
                <div className="rounded-2xl bg-[#F1F6F2] dark:bg-[#1E2B22] p-4 border border-[#DCE6DC] dark:border-[#2E3F34]">
                  <div className="font-semibold text-[#234E36] dark:text-[#96D1AE]">
                    Почему полезно для талии и самочувствия
                  </div>
                  <p className="text-[#3A4A40] dark:text-[#CFE0D5] mt-1">{activeProduct.waistTip}</p>
                </div>

                {activeProduct.cautionNote && (
                  <div className="rounded-2xl bg-[#FDF5F1] dark:bg-[#2B201B] p-4 border border-[#ECD3C6] dark:border-[#4D3428]">
                    <div className="font-semibold text-[#A34D2A] dark:text-[#EE9D78] flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>Мера и ограничения</span>
                    </div>
                    <p className="text-[#4A372E] dark:text-[#E8D5CC] mt-1 leading-relaxed">
                      {activeProduct.cautionNote}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#25221E] p-3.5 border border-[#EFEAE0] dark:border-[#33302B]">
                    <div className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] text-sm">
                      С чем сочетать
                    </div>
                    <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6] mt-1">
                      {activeProduct.pairWith}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#25221E] p-3.5 border border-[#EFEAE0] dark:border-[#33302B]">
                    <div className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] text-sm">
                      Как выбрать в магазине
                    </div>
                    <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6] mt-1">
                      {activeProduct.storeTip}
                    </p>
                  </div>
                </div>
              </div>

              {/* Кнопка исключения этого продукта из меню */}
              <div className="rounded-2xl border border-[#EFEAE0] dark:border-[#33302B] bg-[#FAF8F4] dark:bg-[#25221E] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-sm text-[#5E584F] dark:text-[#B8B1A6]">
                  {excludedProductIds.includes(activeProduct.id)
                    ? 'Продукт исключён — блюда с ним заменены в вашем меню.'
                    : 'Не едите этот продукт (вы или муж)? Можно убрать его из плана.'}
                </span>
                <button
                  type="button"
                  onClick={() => onToggleExcludeProduct(activeProduct.id)}
                  className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                    excludedProductIds.includes(activeProduct.id)
                      ? 'bg-[#2F6B4B] text-white'
                      : 'border border-[#B85D38]/50 text-[#B85D38] dark:text-[#E08A63] hover:bg-[#B85D38]/10'
                  }`}
                >
                  <Ban className="w-4 h-4" />
                  {excludedProductIds.includes(activeProduct.id)
                    ? 'Вернуть в меню'
                    : 'Не ем этот продукт'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

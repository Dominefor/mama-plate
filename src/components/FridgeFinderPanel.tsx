import React, { useMemo, useState } from 'react';
import {
  Check,
  ChefHat,
  Clock,
  Flame,
  Refrigerator,
  Search,
  X,
} from 'lucide-react';
import { FRIDGE_INGREDIENTS } from '../data/everydayHelpers';
import { MEAL_LABELS, RECIPES } from '../data/recipes';
import { ExcludeTag, Recipe } from '../types/nutrition';
import { isRecipeAllowed } from '../utils/menuPlanner';

interface FridgeFinderPanelProps {
  sashaGoutMode: boolean;
  excludedTags: ExcludeTag[];
  excludedProductIds: string[];
  excludedRecipeIds: string[];
  onOpenRecipe: (recipe: Recipe) => void;
  onAssignToMenu: (recipe: Recipe) => void;
}

export const FridgeFinderPanel: React.FC<FridgeFinderPanelProps> = ({
  sashaGoutMode,
  excludedTags,
  excludedProductIds,
  excludedRecipeIds,
  onOpenRecipe,
  onAssignToMenu,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [customQuery, setCustomQuery] = useState('');
  const [onlyAirFryer, setOnlyAirFryer] = useState(false);
  const [onlyQuick, setOnlyQuick] = useState(false);

  const toggleItem = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectedGroups = useMemo(() => {
    const allItems = FRIDGE_INGREDIENTS.flatMap((g) => g.items);
    return allItems.filter((item) => selectedIds.includes(item.id));
  }, [selectedIds]);

  const matchingRecipes = useMemo(() => {
    const queryWords = customQuery
      .trim()
      .toLowerCase()
      .split(/[\s,]+/)
      .filter((w) => w.length >= 2);

    const hasCriteria = selectedGroups.length > 0 || queryWords.length > 0;

    let pool = RECIPES.filter((r) =>
      isRecipeAllowed(r, excludedTags, excludedProductIds, excludedRecipeIds, sashaGoutMode)
    );

    if (onlyAirFryer) {
      pool = pool.filter((r) => r.airFryer);
    }
    if (onlyQuick) {
      pool = pool.filter((r) => r.quickPrep || r.prepMinutes <= 15);
    }

    if (!hasCriteria) {
      return pool.slice(0, 12).map((recipe) => ({
        recipe,
        matchedLabels: [] as string[],
        missingCount: recipe.ingredients.length,
        score: 0,
      }));
    }

    const scored = pool
      .map((recipe) => {
        const ingTextList = recipe.ingredients.map((i) => i.name.toLowerCase());
        const titleLower = recipe.title.toLowerCase();
        const matchedLabels: string[] = [];

        for (const group of selectedGroups) {
          const hit =
            ingTextList.some((ing) => group.keywords.some((kw) => ing.includes(kw))) ||
            group.keywords.some((kw) => titleLower.includes(kw));
          if (hit) {
            matchedLabels.push(group.label);
          }
        }

        for (const qw of queryWords) {
          const hit =
            ingTextList.some((ing) => ing.includes(qw)) || titleLower.includes(qw);
          if (hit && !matchedLabels.includes(qw)) {
            matchedLabels.push(qw);
          }
        }

        const totalRequired = Math.max(1, recipe.ingredients.length);
        const ratio = matchedLabels.length / totalRequired;
        const score = matchedLabels.length * 10 + ratio * 5 - recipe.prepMinutes * 0.05;

        return {
          recipe,
          matchedLabels,
          missingCount: Math.max(0, recipe.ingredients.length - matchedLabels.length),
          score,
        };
      })
      .filter((item) => item.matchedLabels.length > 0)
      .sort((a, b) => b.score - a.score);

    return scored.slice(0, 24);
  }, [
    selectedGroups,
    customQuery,
    onlyAirFryer,
    onlyQuick,
    sashaGoutMode,
    excludedTags,
    excludedProductIds,
    excludedRecipeIds,
  ]);

  const hasSelection = selectedIds.length > 0 || customQuery.trim().length > 0;

  return (
    <div className="space-y-6">
      {/* Блок выбора продуктов дома */}
      <section className="rounded-3xl bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#F1F6F2] dark:bg-[#1E2B22] flex items-center justify-center text-[#2F6B4B] dark:text-[#6BB68B] shrink-0">
              <Refrigerator className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                Что сейчас есть в холодильнике?
              </h2>
              <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6]">
                Отметьте 2–3 продукта — покажем простые блюда из них (с учётом ваших исключений).
              </p>
            </div>
          </div>

          {hasSelection && (
            <button
              type="button"
              onClick={() => {
                setSelectedIds([]);
                setCustomQuery('');
              }}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[#E6E0D4] dark:border-[#33302B] px-3.5 py-1.5 text-sm font-semibold text-[#5E584F] dark:text-[#B8B1A6] hover:text-[#1F1D1A] dark:hover:text-[#F2EFE9] self-start cursor-pointer whitespace-nowrap"
            >
              <X className="w-4 h-4" />
              Сбросить выбор
            </button>
          )}
        </div>

        {/* Поиск произвольного продукта */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8A8377] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={customQuery}
              onChange={(e) => setCustomQuery(e.target.value)}
              placeholder="Или впишите продукт: тунец, тыква, свёкла..."
              className="w-full min-h-[44px] pl-10 pr-9 rounded-xl border border-[#D9D1C3] dark:border-[#3A352E] bg-[#FAF8F4] dark:bg-[#25221E] text-sm sm:text-base text-[#1F1D1A] dark:text-[#F2EFE9] placeholder:text-[#8A8377] focus:outline-none focus:border-[#2F6B4B]"
            />
            {customQuery && (
              <button
                type="button"
                onClick={() => setCustomQuery('')}
                aria-label="Очистить строку"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center absolute right-1 top-1/2 -translate-y-1/2 text-[#8A8377] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setOnlyAirFryer((v) => !v)}
              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                onlyAirFryer
                  ? 'bg-[#2F6B4B] border-[#2F6B4B] text-white'
                  : 'bg-[#FAF8F4] dark:bg-[#26231F] border-[#E6E0D4] dark:border-[#33302B] text-[#4A453D] dark:text-[#D1CBBF]'
              }`}
            >
              <Flame className="w-4 h-4" />
              Аэрогриль
            </button>
            <button
              type="button"
              onClick={() => setOnlyQuick((v) => !v)}
              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                onlyQuick
                  ? 'bg-[#2F6B4B] border-[#2F6B4B] text-white'
                  : 'bg-[#FAF8F4] dark:bg-[#26231F] border-[#E6E0D4] dark:border-[#33302B] text-[#4A453D] dark:text-[#D1CBBF]'
              }`}
            >
              <Clock className="w-4 h-4" />
              До 15 мин
            </button>
          </div>
        </div>

        {/* Кнопки-продукты по группам */}
        <div className="space-y-4">
          {FRIDGE_INGREDIENTS.map((group) => (
            <div key={group.group} className="space-y-2">
              <div className="text-xs font-semibold text-[#5E584F] dark:text-[#B8B1A6]">
                {group.group}
              </div>
              <div className="flex flex-wrap gap-2">
                {group.items.map((item) => {
                  const selected = selectedIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleItem(item.id)}
                      className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#2F6B4B] text-white'
                          : 'bg-[#FAF8F4] dark:bg-[#26231F] border border-[#E6E0D4] dark:border-[#33302B] text-[#1F1D1A] dark:text-[#F2EFE9] hover:border-[#2F6B4B]'
                      }`}
                    >
                      {selected && <Check className="w-4 h-4" />}
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Найденные блюда */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-2 px-1">
          <h3 className="text-xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
            {hasSelection
              ? `Подобрано блюд: ${matchingRecipes.length}`
              : 'Быстрые идеи на любой день'}
          </h3>
          {!hasSelection && (
            <span className="text-xs sm:text-sm text-[#5E584F] dark:text-[#B8B1A6]">
              Выберите продукты выше для точного поиска
            </span>
          )}
        </div>

        {matchingRecipes.length === 0 ? (
          <div className="rounded-3xl border border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#201E1B] p-8 text-center space-y-2">
            <ChefHat className="w-8 h-8 mx-auto text-[#B85D38] dark:text-[#E08A63]" />
            <h4 className="text-lg font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
              Точного совпадения сразу по всем фильтрам не нашлось
            </h4>
            <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6] max-w-md mx-auto">
              Попробуйте снять фильтр «Аэрогриль» / «До 15 мин» или оставить меньше продуктов.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {matchingRecipes.map(({ recipe, matchedLabels }) => (
              <div
                key={recipe.id}
                className="rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#201E1B] p-4 sm:p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#5E584F] dark:text-[#B8B1A6]">
                    <span className="font-semibold text-[#2F6B4B] dark:text-[#6BB68B]">
                      {MEAL_LABELS[recipe.mealType]}
                      {recipe.airFryer ? ' · Аэрогриль' : ''}
                    </span>
                    <span className="tabular-nums">
                      {recipe.prepMinutes} мин · {recipe.macros.kcal} ккал · Белок {recipe.macros.protein} г
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenRecipe(recipe)}
                    className="text-left block w-full cursor-pointer group"
                  >
                    <h4 className="text-lg font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] group-hover:text-[#2F6B4B] dark:group-hover:text-[#6BB68B] transition-colors">
                      {recipe.title}
                    </h4>
                  </button>

                  {matchedLabels.length > 0 && (
                    <p className="text-xs sm:text-sm font-medium text-[#2F6B4B] dark:text-[#7AC89D]">
                      Совпало из вашего списка: {matchedLabels.join(', ')}
                    </p>
                  )}

                  <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6]">
                    {recipe.shortBenefit}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EFEAE0] dark:border-[#33302B]">
                  <button
                    type="button"
                    onClick={() => onOpenRecipe(recipe)}
                    className="min-h-[44px] flex-1 px-4 py-2 rounded-xl text-sm font-semibold bg-[#2F6B4B] hover:bg-[#25573C] text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Открыть рецепт
                  </button>
                  <button
                    type="button"
                    onClick={() => onAssignToMenu(recipe)}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold border border-[#E6E0D4] dark:border-[#33302B] text-[#1F1D1A] dark:text-[#F2EFE9] hover:bg-[#FAF8F4] dark:hover:bg-[#2A2723] cursor-pointer whitespace-nowrap"
                  >
                    Поставить в меню
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

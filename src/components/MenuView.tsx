import React, { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  Check,
  Cookie,
  Flame,
  Heart,
  Refrigerator,
  RefreshCw,
  RotateCcw,
  Search,
  Share,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { FOOD_PRODUCTS } from '../data/products';
import { DAYS_ORDER, MEAL_LABELS, RECIPES } from '../data/recipes';
import {
  DayOfWeekKey,
  ExcludeTag,
  ExtraSnackEntry,
  MacroValues,
  MealSlotType,
  Recipe,
  WeeklyPlan,
} from '../types/nutrition';
import { getCurrentDayKey } from '../utils/formatters';
import { exportToAppleNotes, formatFavoritesForNotes } from '../utils/exportNotes';
import { assessRecipeForGout } from '../utils/goutRules';
import { isRecipeAllowed } from '../utils/menuPlanner';
import { FridgeFinderPanel } from './FridgeFinderPanel';
import { SnackIdeasPanel } from './SnackIdeasPanel';

interface MenuViewProps {
  portions: 1 | 2;
  sashaGoutMode: boolean;
  onToggleSashaGoutMode: () => void;
  onOpenGoutGuide: () => void;
  dailyTargets: MacroValues;
  weeklyPlan: WeeklyPlan;
  favoriteRecipeIds: string[];
  excludedTags: ExcludeTag[];
  excludedProductIds: string[];
  excludedRecipeIds: string[];
  onOpenRecipe: (recipe: Recipe) => void;
  onReplaceMeal: (day: DayOfWeekKey, slot: MealSlotType, recipeId: string) => void;
  onResetPlan: () => void;
  onToggleFavorite: (recipeId: string) => void;
  onToggleExcludeTag: (tag: ExcludeTag) => void;
  onToggleExcludeProduct: (productId: string) => void;
  onToggleExcludeRecipe: (recipeId: string) => void;
  onOpenTargetsModal: () => void;
  externalReplaceTarget: { day: DayOfWeekKey; slot: MealSlotType } | null;
  onClearExternalReplace: () => void;
  initialSubTab?: 'week' | 'fridge' | 'snacks' | 'favorites' | null;
  onClearInitialSubTab?: () => void;
  onAddExtraSnack: (snack: Omit<ExtraSnackEntry, 'id' | 'createdAt'>) => void;
}

const SLOTS_ORDER: MealSlotType[] = ['breakfast', 'lunch', 'snack', 'dinner'];

const EXCLUDE_OPTIONS: { tag: ExcludeTag; label: string }[] = [
  { tag: 'рыба', label: 'Без рыбы' },
  { tag: 'морепродукты', label: 'Без морепродуктов' },
  { tag: 'молочное', label: 'Без молочного' },
  { tag: 'курица', label: 'Без курицы' },
  { tag: 'индейка', label: 'Без индейки' },
  { tag: 'говядина', label: 'Без говядины' },
  { tag: 'свинина', label: 'Без свинины' },
  { tag: 'субпродукты', label: 'Без печени' },
  { tag: 'яйца', label: 'Без яиц' },
  { tag: 'грибы', label: 'Без грибов' },
  { tag: 'орехи', label: 'Без орехов' },
];

export const MenuView: React.FC<MenuViewProps> = ({
  portions,
  sashaGoutMode,
  onToggleSashaGoutMode,
  onOpenGoutGuide,
  dailyTargets,
  weeklyPlan,
  favoriteRecipeIds,
  excludedTags,
  excludedProductIds,
  excludedRecipeIds,
  onOpenRecipe,
  onReplaceMeal,
  onResetPlan,
  onToggleFavorite,
  onToggleExcludeTag,
  onToggleExcludeProduct,
  onToggleExcludeRecipe,
  onOpenTargetsModal,
  externalReplaceTarget,
  onClearExternalReplace,
  initialSubTab,
  onClearInitialSubTab,
  onAddExtraSnack,
}) => {
  const [subTab, setSubTab] = useState<'week' | 'fridge' | 'snacks' | 'favorites'>(
    initialSubTab || 'week'
  );
  const [selectedDay, setSelectedDay] = useState<DayOfWeekKey>(getCurrentDayKey());
  const [replaceTarget, setReplaceTarget] = useState<{
    day: DayOfWeekKey;
    slot: MealSlotType;
  } | null>(null);
  const [replaceFilter, setReplaceFilter] = useState<'all' | 'air' | 'quick'>('all');
  const [replaceSearch, setReplaceSearch] = useState('');
  const [assignFavRecipe, setAssignFavRecipe] = useState<Recipe | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [notesMsg, setNotesMsg] = useState<string | null>(null);

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab);
      onClearInitialSubTab?.();
    }
  }, [initialSubTab, onClearInitialSubTab]);

  const activeReplace = externalReplaceTarget || replaceTarget;

  const closeReplaceModal = () => {
    setReplaceTarget(null);
    setReplaceFilter('all');
    setReplaceSearch('');
    onClearExternalReplace();
  };

  const dayPlan = weeklyPlan[selectedDay];

  const dayTotals = useMemo(() => {
    return SLOTS_ORDER.reduce(
      (acc, slot) => {
        const r = RECIPES.find((item) => item.id === dayPlan[slot]);
        if (!r) return acc;
        return {
          kcal: acc.kcal + r.macros.kcal,
          protein: acc.protein + r.macros.protein,
          fiber: acc.fiber + r.macros.fiber,
        };
      },
      { kcal: 0, protein: 0, fiber: 0 }
    );
  }, [dayPlan]);

  const favoriteRecipes = useMemo(
    () => RECIPES.filter((r) => favoriteRecipeIds.includes(r.id)),
    [favoriteRecipeIds]
  );

  const totalExclusionsCount =
    excludedTags.length + excludedProductIds.length + excludedRecipeIds.length;

  const replacementCandidates = useMemo(() => {
    if (!activeReplace) return [];
    let candidates = RECIPES.filter((r) => r.mealType === activeReplace.slot);
    if (replaceFilter === 'air') {
      candidates = candidates.filter((r) => r.airFryer);
    } else if (replaceFilter === 'quick') {
      candidates = candidates.filter((r) => r.quickPrep || r.prepMinutes <= 15);
    }
    const q = replaceSearch.trim().toLowerCase();
    if (q) {
      candidates = candidates.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.shortBenefit.toLowerCase().includes(q) ||
          r.ingredients.some((ing) => ing.name.toLowerCase().includes(q))
      );
    }
    return candidates.sort((a, b) => {
      const aBlocked = isRecipeAllowed(
        a,
        excludedTags,
        excludedProductIds,
        excludedRecipeIds,
        sashaGoutMode
      )
        ? 0
        : 1;
      const bBlocked = isRecipeAllowed(
        b,
        excludedTags,
        excludedProductIds,
        excludedRecipeIds,
        sashaGoutMode
      )
        ? 0
        : 1;
      return aBlocked - bBlocked;
    });
  }, [
    activeReplace,
    replaceFilter,
    replaceSearch,
    sashaGoutMode,
    excludedTags,
    excludedProductIds,
    excludedRecipeIds,
  ]);

  const handleExportFavorites = async () => {
    const text = formatFavoritesForNotes(favoriteRecipes, portions);
    const res = await exportToAppleNotes('Любимые рецепты Марины', text);
    if (res === 'copied') {
      setNotesMsg('Подборка скопирована — вставьте в «Заметки»');
      setTimeout(() => setNotesMsg(null), 4000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Заголовок и подвкладки */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
            Меню и любимые рецепты
          </h1>
          <p className="text-[#5E584F] dark:text-[#B8B1A6] mt-1">
            {RECIPES.length} простых рецептов (включая аэрогриль с двумя чашами). Любое блюдо можно заменить или скрыть.
          </p>
        </div>

        <div className="inline-flex flex-wrap p-1 rounded-2xl bg-[#EFEAE0] dark:bg-[#24211D] border border-[#E6E0D4] dark:border-[#33302B] self-start shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('week')}
            className={`min-h-[44px] px-3.5 sm:px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'week'
                ? 'bg-white dark:bg-[#322E28] text-[#1F1D1A] dark:text-[#F2EFE9] shadow-xs'
                : 'text-[#5E584F] dark:text-[#B8B1A6]'
            }`}
          >
            План на неделю
          </button>
          <button
            type="button"
            onClick={() => setSubTab('fridge')}
            className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'fridge'
                ? 'bg-white dark:bg-[#322E28] text-[#1F1D1A] dark:text-[#F2EFE9] shadow-xs'
                : 'text-[#5E584F] dark:text-[#B8B1A6]'
            }`}
          >
            <Refrigerator className="w-4 h-4 text-[#2F6B4B] dark:text-[#6BB68B]" />
            Из холодильника
          </button>
          <button
            type="button"
            onClick={() => setSubTab('snacks')}
            className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'snacks'
                ? 'bg-white dark:bg-[#322E28] text-[#1F1D1A] dark:text-[#F2EFE9] shadow-xs'
                : 'text-[#5E584F] dark:text-[#B8B1A6]'
            }`}
          >
            <Cookie className="w-4 h-4 text-[#B85D38] dark:text-[#E08A63]" />
            Перекусы и кафе
          </button>
          <button
            type="button"
            onClick={() => setSubTab('favorites')}
            className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'favorites'
                ? 'bg-white dark:bg-[#322E28] text-[#1F1D1A] dark:text-[#F2EFE9] shadow-xs'
                : 'text-[#5E584F] dark:text-[#B8B1A6]'
            }`}
          >
            <Heart className="w-4 h-4 text-[#B85D38] dark:text-[#E08A63]" />
            Любимое ({favoriteRecipes.length})
          </button>
        </div>
      </div>

      {subTab === 'snacks' ? (
        <SnackIdeasPanel
          sashaGoutMode={sashaGoutMode}
          onToggleSashaGoutMode={onToggleSashaGoutMode}
          onOpenGoutGuide={onOpenGoutGuide}
          onOpenRecipe={onOpenRecipe}
          onAddExtraSnack={onAddExtraSnack}
        />
      ) : subTab === 'fridge' ? (
        <FridgeFinderPanel
          sashaGoutMode={sashaGoutMode}
          excludedTags={excludedTags}
          excludedProductIds={excludedProductIds}
          excludedRecipeIds={excludedRecipeIds}
          onOpenRecipe={onOpenRecipe}
          onAssignToMenu={(recipe) => setAssignFavRecipe(recipe)}
        />
      ) : subTab === 'week' ? (
        <div className="space-y-5">
          {/* Дни недели + кнопки настройки цели и вкусов */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {DAYS_ORDER.map((d) => {
                const isActive = d.key === selectedDay;
                const isToday = d.key === getCurrentDayKey();
                return (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => setSelectedDay(d.key)}
                    className={`min-h-[44px] min-w-[52px] px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#2F6B4B] text-white'
                        : 'bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] text-[#1F1D1A] dark:text-[#F2EFE9] hover:border-[#2F6B4B]'
                    }`}
                  >
                    {d.short}
                    {isToday && !isActive ? ' •' : ''}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onToggleSashaGoutMode}
                className={`min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  sashaGoutMode
                    ? 'bg-[#2F6B4B] border-[#2F6B4B] text-white'
                    : 'border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#201E1B] text-[#4A453D] dark:text-[#D1CBBF]'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                {sashaGoutMode ? 'Подагра Саши: учтена' : 'Учитывать подагру Саши'}
              </button>

              {sashaGoutMode && (
                <button
                  type="button"
                  onClick={onOpenGoutGuide}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold border border-[#DCE6DC] dark:border-[#2E3F34] bg-[#F4F7F4] dark:bg-[#1E2922] text-[#2F6B4B] dark:text-[#6BB68B] cursor-pointer whitespace-nowrap"
                >
                  Памятка №6
                </button>
              )}

              <button
                type="button"
                onClick={onOpenTargetsModal}
                className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold border border-[#2F6B4B] text-[#2F6B4B] dark:border-[#6BB68B] dark:text-[#6BB68B] bg-[#F1F6F2] dark:bg-[#1E2B22] cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                Цель: {dailyTargets.kcal} ккал
              </button>

              <button
                type="button"
                onClick={() => setShowFilters((v) => !v)}
                className={`min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  totalExclusionsCount > 0 || showFilters
                    ? 'border-[#B85D38] text-[#B85D38] dark:border-[#E08A63] dark:text-[#E08A63] bg-[#FDF5F1] dark:bg-[#2B211D]'
                    : 'border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#201E1B] text-[#4A453D] dark:text-[#D1CBBF]'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                Исключения{totalExclusionsCount > 0 ? ` (${totalExclusionsCount})` : ''}
              </button>

              <button
                type="button"
                onClick={onResetPlan}
                title="Пересобрать меню заново под цель и вкусы"
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium border border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#201E1B] text-[#5E584F] dark:text-[#B8B1A6] hover:text-[#1F1D1A] dark:hover:text-[#F2EFE9] cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                Подобрать заново
              </button>
            </div>
          </div>

          {/* Панель исключений (категории + конкретные продукты + скрытые рецепты) */}
          {showFilters && (
            <div className="rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-[#FAF8F4] dark:bg-[#221F1B] p-4 sm:p-5 space-y-4">
              <div className="space-y-2">
                <p className="text-sm font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                  Что исключить из меню (при нажатии блюда в плане сразу заменятся):
                </p>
                <div className="flex flex-wrap gap-2">
                  {EXCLUDE_OPTIONS.map((opt) => {
                    const active = excludedTags.includes(opt.tag);
                    return (
                      <button
                        key={opt.tag}
                        type="button"
                        onClick={() => onToggleExcludeTag(opt.tag)}
                        className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#B85D38] text-white'
                            : 'bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] text-[#4A453D] dark:text-[#D1CBBF]'
                        }`}
                      >
                        {active && <Check className="w-4 h-4" />}
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {excludedProductIds.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-[#E6E0D4] dark:border-[#33302B]">
                  <p className="text-xs font-semibold text-[#5E584F] dark:text-[#B8B1A6]">
                    Исключённые отдельные продукты (нажмите, чтобы вернуть):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {excludedProductIds.map((pid) => {
                      const prod = FOOD_PRODUCTS.find((p) => p.id === pid);
                      return (
                        <button
                          key={pid}
                          type="button"
                          onClick={() => onToggleExcludeProduct(pid)}
                          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold bg-[#B85D38] text-white cursor-pointer"
                        >
                          <span>{prod?.name || pid}</span>
                          <X className="w-3.5 h-3.5" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {excludedRecipeIds.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-[#E6E0D4] dark:border-[#33302B]">
                  <p className="text-xs font-semibold text-[#5E584F] dark:text-[#B8B1A6]">
                    Скрытые рецепты (нажмите, чтобы вернуть):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {excludedRecipeIds.map((rid) => {
                      const rec = RECIPES.find((r) => r.id === rid);
                      return (
                        <button
                          key={rid}
                          type="button"
                          onClick={() => onToggleExcludeRecipe(rid)}
                          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold bg-[#3A352E] text-white cursor-pointer"
                        >
                          <span>{rec?.title || rid}</span>
                          <X className="w-3.5 h-3.5" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Итог выбранного дня */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-sm text-[#5E584F] dark:text-[#B8B1A6]">
            <span className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] text-base">
              {DAYS_ORDER.find((d) => d.key === selectedDay)?.full}
            </span>
            <span className="tabular-nums">
              За день: {dayTotals.kcal} ккал (цель {dailyTargets.kcal}) · Белок {dayTotals.protein} г · Клетчатка{' '}
              {dayTotals.fiber} г
            </span>
          </div>

          {/* Карточки блюд выбранного дня */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SLOTS_ORDER.map((slot) => {
              const recipe = RECIPES.find((r) => r.id === dayPlan[slot]) || RECIPES[0];
              const isFav = favoriteRecipeIds.includes(recipe.id);
              const blocked = !isRecipeAllowed(
                recipe,
                excludedTags,
                excludedProductIds,
                excludedRecipeIds,
                sashaGoutMode
              );
              const goutInfo = sashaGoutMode ? assessRecipeForGout(recipe) : null;

              return (
                <div
                  key={slot}
                  className="rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#201E1B] p-4 sm:p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#5E584F] dark:text-[#B8B1A6]">
                      <span className="font-semibold text-[#2F6B4B] dark:text-[#6BB68B]">
                        {MEAL_LABELS[slot]}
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
                      <h3 className="text-lg font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] group-hover:text-[#2F6B4B] dark:group-hover:text-[#6BB68B] transition-colors">
                        {recipe.title}
                      </h3>
                    </button>

                    <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6]">
                      {recipe.shortBenefit}
                    </p>

                    {goutInfo && goutInfo.status === 'adapt' && (
                      <p className="text-xs font-medium text-[#7B5D19] dark:text-[#E5C97B]">
                        Для Саши: {goutInfo.tip}
                      </p>
                    )}

                    {blocked && (
                      <p className="text-xs font-medium text-[#B85D38] dark:text-[#E08A63]">
                        Не подходит по вашим исключениям или диете Саши — нажмите «Заменить».
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EFEAE0] dark:border-[#33302B]">
                    <button
                      type="button"
                      onClick={() => onOpenRecipe(recipe)}
                      className="min-h-[44px] flex-1 px-4 py-2 rounded-xl text-sm font-semibold bg-[#FAF8F4] dark:bg-[#2A2723] border border-[#E6E0D4] dark:border-[#33302B] text-[#1F1D1A] dark:text-[#F2EFE9] hover:border-[#2F6B4B] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Открыть рецепт
                    </button>
                    <button
                      type="button"
                      onClick={() => setReplaceTarget({ day: selectedDay, slot })}
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold border border-[#E6E0D4] dark:border-[#33302B] text-[#4A453D] dark:text-[#D1CBBF] hover:bg-[#FAF8F4] dark:hover:bg-[#2A2723] cursor-pointer whitespace-nowrap"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Заменить
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleExcludeRecipe(recipe.id)}
                      aria-label="Скрыть рецепт"
                      title="Не предлагать этот рецепт"
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E6E0D4] dark:border-[#33302B] text-[#5E584F] dark:text-[#B8B1A6] hover:text-[#B85D38] cursor-pointer"
                    >
                      <Ban className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(recipe.id)}
                      aria-label={isFav ? 'Убрать из любимых' : 'В любимые'}
                      className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                        isFav
                          ? 'border-[#B85D38] text-[#B85D38] bg-[#B85D38]/10 dark:border-[#E08A63] dark:text-[#E08A63]'
                          : 'border-[#E6E0D4] dark:border-[#33302B] text-[#5E584F] dark:text-[#B8B1A6]'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Папка «Любимые рецепты» */
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6]">
              Ваша личная папка: можно открыть рецепт или сразу поставить его в меню на нужный день.
            </p>
            {favoriteRecipes.length > 0 && (
              <button
                type="button"
                onClick={handleExportFavorites}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#2F6B4B] text-[#2F6B4B] dark:border-[#6BB68B] dark:text-[#6BB68B] px-4 py-2 text-sm font-semibold hover:bg-[#2F6B4B]/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Share className="w-4 h-4" />
                В Заметки iPhone
              </button>
            )}
          </div>

          {notesMsg && (
            <div className="rounded-xl bg-[#2F6B4B] text-white px-4 py-3 text-sm font-medium">
              {notesMsg}
            </div>
          )}

          {favoriteRecipes.length === 0 ? (
            <div className="rounded-3xl border border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#201E1B] p-8 text-center space-y-2">
              <Heart className="w-8 h-8 mx-auto text-[#B85D38] dark:text-[#E08A63]" />
              <h3 className="text-lg font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                Папка «Любимое» пока пустая
              </h3>
              <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6] max-w-md mx-auto">
                Нажимайте на сердечко рядом с любым понравившимся блюдом в меню недели, и оно сохранится здесь.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {favoriteRecipes.map((recipe) => (
                <div
                  key={recipe.id}
                  className="rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#201E1B] p-4 sm:p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="text-xs sm:text-sm text-[#5E584F] dark:text-[#B8B1A6] flex items-center justify-between">
                      <span className="font-semibold text-[#2F6B4B] dark:text-[#6BB68B]">
                        {MEAL_LABELS[recipe.mealType]}
                        {recipe.airFryer ? ' · Аэрогриль' : ''}
                      </span>
                      <span className="tabular-nums">
                        {recipe.prepMinutes} мин · Белок {recipe.macros.protein} г
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                      {recipe.title}
                    </h3>
                    <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6]">
                      {recipe.shortBenefit}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EFEAE0] dark:border-[#33302B]">
                    <button
                      type="button"
                      onClick={() => onOpenRecipe(recipe)}
                      className="min-h-[44px] flex-1 px-4 py-2 rounded-xl text-sm font-semibold bg-[#2F6B4B] text-white hover:bg-[#25573C] cursor-pointer whitespace-nowrap"
                    >
                      Рецепт
                    </button>
                    <button
                      type="button"
                      onClick={() => setAssignFavRecipe(recipe)}
                      className="min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold border border-[#E6E0D4] dark:border-[#33302B] text-[#1F1D1A] dark:text-[#F2EFE9] hover:bg-[#FAF8F4] dark:hover:bg-[#2A2723] cursor-pointer whitespace-nowrap"
                    >
                      Поставить в меню
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(recipe.id)}
                      aria-label="Удалить из любимых"
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#B85D38]/40 text-[#B85D38] dark:text-[#E08A63] cursor-pointer"
                    >
                      <Heart className="w-4 h-4 fill-current" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Модальное окно замены блюда с фильтром Аэрогриль / Быстро */}
      {activeReplace && (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/55 backdrop-blur-xs p-0 md:p-6"
          onClick={closeReplaceModal}
        >
          <div
            className="w-full max-w-xl max-h-[85vh] flex flex-col rounded-t-3xl md:rounded-3xl bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#EFEAE0] dark:border-[#33302B] space-y-3 shrink-0">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#2F6B4B] dark:text-[#6BB68B]">
                    {DAYS_ORDER.find((d) => d.key === activeReplace.day)?.full} ·{' '}
                    {MEAL_LABELS[activeReplace.slot]}
                  </div>
                  <h3 className="text-lg font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                    Выберите другое блюдо
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={closeReplaceModal}
                  aria-label="Закрыть выбор"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5E584F] dark:text-[#B8B1A6] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-[#8A8377] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={replaceSearch}
                  onChange={(e) => setReplaceSearch(e.target.value)}
                  placeholder="Найти блюдо или продукт (например: пельмени, сырники, тунец)"
                  className="w-full min-h-[42px] pl-10 pr-8 rounded-xl border border-[#D9D1C3] dark:border-[#3A352E] bg-[#FAF8F4] dark:bg-[#26231F] text-sm text-[#1F1D1A] dark:text-[#F2EFE9] placeholder:text-[#8A8377] focus:outline-none focus:border-[#2F6B4B]"
                />
                {replaceSearch && (
                  <button
                    type="button"
                    onClick={() => setReplaceSearch('')}
                    aria-label="Очистить поиск"
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center absolute right-1 top-1/2 -translate-y-1/2 text-[#8A8377] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'all' as const, label: 'Все подходящие' },
                  { id: 'air' as const, label: 'Для аэрогриля' },
                  { id: 'quick' as const, label: 'Быстро (до 15 мин)' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setReplaceFilter(f.id)}
                    className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer ${
                      replaceFilter === f.id
                        ? 'bg-[#2F6B4B] text-white'
                        : 'bg-[#FAF8F4] dark:bg-[#26231F] border border-[#E6E0D4] dark:border-[#33302B] text-[#4A453D] dark:text-[#D1CBBF]'
                    }`}
                  >
                    {f.id === 'air' && <Flame className="w-3.5 h-3.5" />}
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-y-auto p-5 space-y-3 pb-safe">
              {replacementCandidates.length === 0 ? (
                <div className="text-center py-6 text-sm text-[#5E584F] dark:text-[#B8B1A6]">
                  По этому фильтру блюд нет — переключитесь на «Все подходящие».
                </div>
              ) : (
                replacementCandidates.map((cand) => {
                  const isCurrent = weeklyPlan[activeReplace.day][activeReplace.slot] === cand.id;
                  const blocked = !isRecipeAllowed(
                    cand,
                    excludedTags,
                    excludedProductIds,
                    excludedRecipeIds,
                    sashaGoutMode
                  );
                  const candGout = sashaGoutMode ? assessRecipeForGout(cand) : null;
                  return (
                    <button
                      key={cand.id}
                      type="button"
                      onClick={() => {
                        onReplaceMeal(activeReplace.day, activeReplace.slot, cand.id);
                        closeReplaceModal();
                      }}
                      className={`w-full text-left rounded-2xl p-4 border transition-colors cursor-pointer ${
                        isCurrent
                          ? 'border-[#2F6B4B] bg-[#F1F6F2] dark:bg-[#1E2B22]'
                          : 'border-[#E6E0D4] dark:border-[#33302B] hover:border-[#2F6B4B] bg-[#FAF8F4] dark:bg-[#25221E]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5E584F] dark:text-[#B8B1A6] tabular-nums">
                        <span>
                          {cand.airFryer ? 'Аэрогриль · ' : ''}
                          {cand.prepMinutes} мин · {cand.macros.kcal} ккал · Белок{' '}
                          {cand.macros.protein} г · Клетчатка {cand.macros.fiber} г
                        </span>
                        {isCurrent && (
                          <span className="font-semibold text-[#2F6B4B] dark:text-[#6BB68B]">
                            Сейчас в меню
                          </span>
                        )}
                      </div>
                      <div className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] mt-1">
                        {cand.title}
                      </div>
                      <div className="text-sm text-[#5E584F] dark:text-[#B8B1A6] mt-0.5">
                        {cand.shortBenefit}
                      </div>
                      {blocked && (
                        <div className="text-xs text-[#B85D38] dark:text-[#E08A63] mt-1">
                          {candGout?.status === 'avoid'
                            ? `Саше не подходит: ${candGout.reasons.join(', ')}`
                            : 'Содержит исключённый продукт или скрыт вами ранее'}
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно постановки любимого рецепта в день недели */}
      {assignFavRecipe && (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/55 backdrop-blur-xs p-0 md:p-6"
          onClick={() => setAssignFavRecipe(null)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl md:rounded-3xl bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] p-6 space-y-4 pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[#2F6B4B] dark:text-[#6BB68B]">
                  {MEAL_LABELS[assignFavRecipe.mealType]}
                </div>
                <h3 className="text-lg font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] mt-0.5">
                  На какой день поставить «{assignFavRecipe.title}»?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAssignFavRecipe(null)}
                aria-label="Закрыть"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5E584F] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {DAYS_ORDER.map((day) => (
                <button
                  key={day.key}
                  type="button"
                  onClick={() => {
                    onReplaceMeal(day.key, assignFavRecipe.mealType, assignFavRecipe.id);
                    setSelectedDay(day.key);
                    setSubTab('week');
                    setAssignFavRecipe(null);
                  }}
                  className="min-h-[48px] rounded-xl border border-[#E6E0D4] dark:border-[#33302B] bg-[#FAF8F4] dark:bg-[#26231F] hover:border-[#2F6B4B] font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] cursor-pointer"
                >
                  {day.full}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

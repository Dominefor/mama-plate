import { DAYS_ORDER, RECIPES } from '../data/recipes';
import {
  DayOfWeekKey,
  ExcludeTag,
  MacroValues,
  MealSlotType,
  Recipe,
  WeeklyPlan,
} from '../types/nutrition';
import { assessRecipeForGout } from './goutRules';

export function isRecipeAllowed(
  recipe: Recipe,
  excludedTags: ExcludeTag[],
  excludedProductIds: string[],
  excludedRecipeIds: string[],
  sashaGoutMode = false
): boolean {
  if (excludedRecipeIds.includes(recipe.id)) return false;
  if (recipe.tags.some((t) => excludedTags.includes(t))) return false;
  if (
    recipe.ingredients.some(
      (ing) => ing.productId && excludedProductIds.includes(ing.productId)
    )
  ) {
    return false;
  }
  if (sashaGoutMode && assessRecipeForGout(recipe).status === 'avoid') {
    return false;
  }
  return true;
}

export function getAllowedRecipesForSlot(
  slot: MealSlotType,
  excludedTags: ExcludeTag[],
  excludedProductIds: string[],
  excludedRecipeIds: string[],
  sashaGoutMode = false
): Recipe[] {
  const exact = RECIPES.filter(
    (r) =>
      r.mealType === slot &&
      isRecipeAllowed(r, excludedTags, excludedProductIds, excludedRecipeIds, sashaGoutMode)
  );
  if (exact.length > 0) return exact;

  const withoutManualRecipeBlock = RECIPES.filter(
    (r) =>
      r.mealType === slot &&
      !r.tags.some((t) => excludedTags.includes(t)) &&
      !r.ingredients.some((i) => i.productId && excludedProductIds.includes(i.productId)) &&
      (!sashaGoutMode || assessRecipeForGout(r).status !== 'avoid')
  );
  if (withoutManualRecipeBlock.length > 0) return withoutManualRecipeBlock;

  return RECIPES.filter((r) => r.mealType === slot);
}

const SLOT_SHARE: Record<MealSlotType, number> = {
  breakfast: 0.25,
  lunch: 0.35,
  snack: 0.14,
  dinner: 0.26,
};

function hasMeatOrFish(r: Recipe): boolean {
  return (
    r.tags.includes('курица') ||
    r.tags.includes('индейка') ||
    r.tags.includes('говядина') ||
    r.tags.includes('рыба')
  );
}

function pickTopSlotCandidates(
  recipes: Recipe[],
  slot: MealSlotType,
  targets: MacroValues,
  usageCount: Record<string, number>,
  limit: number,
  sashaGoutMode: boolean
): Recipe[] {
  const targetSlotKcal = targets.kcal * SLOT_SHARE[slot];
  return [...recipes]
    .sort((a, b) => {
      const aGoutBonus =
        sashaGoutMode && assessRecipeForGout(a).status === 'safe' ? 0.08 : 0;
      const bGoutBonus =
        sashaGoutMode && assessRecipeForGout(b).status === 'safe' ? 0.08 : 0;
      const aPenalty =
        (usageCount[a.id] || 0) * 1.1 +
        Math.abs(a.macros.kcal - targetSlotKcal) / Math.max(targetSlotKcal, 1) -
        (a.airFryer ? 0.05 : 0) -
        (a.quickPrep ? 0.03 : 0) -
        aGoutBonus;
      const bPenalty =
        (usageCount[b.id] || 0) * 1.1 +
        Math.abs(b.macros.kcal - targetSlotKcal) / Math.max(targetSlotKcal, 1) -
        (b.airFryer ? 0.05 : 0) -
        (b.quickPrep ? 0.03 : 0) -
        bGoutBonus;
      return aPenalty - bPenalty;
    })
    .slice(0, limit);
}

function scoreCombo(
  meals: Recipe[],
  targets: MacroValues,
  usageCount: Record<string, number>,
  sashaGoutMode: boolean
): number {
  const sum = meals.reduce(
    (acc, m) => ({
      kcal: acc.kcal + m.macros.kcal,
      protein: acc.protein + m.macros.protein,
      fat: acc.fat + m.macros.fat,
      carbs: acc.carbs + m.macros.carbs,
      fiber: acc.fiber + m.macros.fiber,
    }),
    { kcal: 0, protein: 0, fat: 0, carbs: 0, fiber: 0 }
  );

  const kcalErr = Math.abs(sum.kcal - targets.kcal) / Math.max(targets.kcal, 1);
  const proteinErr = Math.abs(sum.protein - targets.protein) / Math.max(targets.protein, 1);
  const fiberErr = Math.abs(sum.fiber - targets.fiber) / Math.max(targets.fiber, 1);
  const fatErr = Math.abs(sum.fat - targets.fat) / Math.max(targets.fat, 1);
  const carbsErr = Math.abs(sum.carbs - targets.carbs) / Math.max(targets.carbs, 1);

  const repeatPenalty = meals.reduce((p, m) => p + (usageCount[m.id] || 0) * 0.5, 0);
  const simplicityBonus = meals.reduce(
    (b, m) => b + (m.airFryer ? 0.03 : 0) + (m.quickPrep ? 0.02 : 0),
    0
  );

  // В режиме стола №6 для Саши мягко ограничиваем мясо/рыбу до 1 раза в день, чтобы не перегружать пуринами
  let goutDayPenalty = 0;
  if (sashaGoutMode) {
    const meatFishCount = meals.filter(hasMeatOrFish).length;
    if (meatFishCount > 1) {
      goutDayPenalty += (meatFishCount - 1) * 0.65;
    }
  }

  return (
    kcalErr * 2.4 +
    proteinErr * 1.8 +
    fiberErr * 1.4 +
    fatErr * 0.7 +
    carbsErr * 0.7 +
    repeatPenalty +
    goutDayPenalty -
    simplicityBonus
  );
}

/**
 * Автоматически подбирает 7-дневное меню под цель по калориям/БЖУ/клетчатке, исключения и диету №6 при подагре.
 */
export function buildSmartWeeklyPlan(
  targets: MacroValues,
  excludedTags: ExcludeTag[],
  excludedProductIds: string[],
  excludedRecipeIds: string[],
  sashaGoutMode = false
): WeeklyPlan {
  const allBreakfasts = getAllowedRecipesForSlot(
    'breakfast',
    excludedTags,
    excludedProductIds,
    excludedRecipeIds,
    sashaGoutMode
  );
  const allLunches = getAllowedRecipesForSlot(
    'lunch',
    excludedTags,
    excludedProductIds,
    excludedRecipeIds,
    sashaGoutMode
  );
  const allSnacks = getAllowedRecipesForSlot(
    'snack',
    excludedTags,
    excludedProductIds,
    excludedRecipeIds,
    sashaGoutMode
  );
  const allDinners = getAllowedRecipesForSlot(
    'dinner',
    excludedTags,
    excludedProductIds,
    excludedRecipeIds,
    sashaGoutMode
  );

  const usageCount: Record<string, number> = {};
  const plan = {} as WeeklyPlan;

  DAYS_ORDER.forEach((day) => {
    const breakfasts = pickTopSlotCandidates(allBreakfasts, 'breakfast', targets, usageCount, 7, sashaGoutMode);
    const lunches = pickTopSlotCandidates(allLunches, 'lunch', targets, usageCount, 7, sashaGoutMode);
    const snacks = pickTopSlotCandidates(allSnacks, 'snack', targets, usageCount, 7, sashaGoutMode);
    const dinners = pickTopSlotCandidates(allDinners, 'dinner', targets, usageCount, 7, sashaGoutMode);

    let bestMeals: [Recipe, Recipe, Recipe, Recipe] = [
      breakfasts[0],
      lunches[0],
      snacks[0],
      dinners[0],
    ];
    let bestScore = Number.POSITIVE_INFINITY;

    for (const b of breakfasts) {
      for (const l of lunches) {
        for (const s of snacks) {
          for (const d of dinners) {
            const combo: [Recipe, Recipe, Recipe, Recipe] = [b, l, s, d];
            const score = scoreCombo(combo, targets, usageCount, sashaGoutMode);
            if (score < bestScore) {
              bestScore = score;
              bestMeals = combo;
            }
          }
        }
      }
    }

    bestMeals.forEach((m) => {
      usageCount[m.id] = (usageCount[m.id] || 0) + 1;
    });

    plan[day.key] = {
      breakfast: bestMeals[0].id,
      lunch: bestMeals[1].id,
      snack: bestMeals[2].id,
      dinner: bestMeals[3].id,
    };
  });

  return plan;
}

/**
 * Заменяет в текущем недельном плане только те блюда, которые попали под исключения или режим подагры Саши.
 */
export function sanitizeWeeklyPlan(
  currentPlan: WeeklyPlan,
  targets: MacroValues,
  excludedTags: ExcludeTag[],
  excludedProductIds: string[],
  excludedRecipeIds: string[],
  sashaGoutMode = false
): { plan: WeeklyPlan; replacedCount: number } {
  const nextPlan = { ...currentPlan } as WeeklyPlan;
  let replacedCount = 0;

  const slots: MealSlotType[] = ['breakfast', 'lunch', 'snack', 'dinner'];

  (Object.keys(currentPlan) as DayOfWeekKey[]).forEach((dayKey) => {
    const dayObj = { ...currentPlan[dayKey] };
    slots.forEach((slot) => {
      const currentRecipe = RECIPES.find((r) => r.id === dayObj[slot]);
      const allowed = getAllowedRecipesForSlot(
        slot,
        excludedTags,
        excludedProductIds,
        excludedRecipeIds,
        sashaGoutMode
      );
      if (
        !currentRecipe ||
        !isRecipeAllowed(
          currentRecipe,
          excludedTags,
          excludedProductIds,
          excludedRecipeIds,
          sashaGoutMode
        )
      ) {
        const targetKcal = targets.kcal * SLOT_SHARE[slot];
        const sorted = [...allowed].sort(
          (a, b) => Math.abs(a.macros.kcal - targetKcal) - Math.abs(b.macros.kcal - targetKcal)
        );
        if (sorted[0]) {
          dayObj[slot] = sorted[0].id;
          replacedCount++;
        }
      }
    });
    nextPlan[dayKey] = dayObj;
  });

  return { plan: nextPlan, replacedCount };
}

/**
 * Подбирает на один день самые быстрые и простые блюда (до 10–12 мин / без сложной готовки),
 * не меняя остальные дни недели и учитывая исключения + режим подагры Саши.
 */
export function pickLazyDayMeals(
  currentDayMeals: Record<MealSlotType, string>,
  excludedTags: ExcludeTag[],
  excludedProductIds: string[],
  excludedRecipeIds: string[],
  sashaGoutMode = false
): Record<MealSlotType, string> {
  const slots: MealSlotType[] = ['breakfast', 'lunch', 'snack', 'dinner'];
  const next = { ...currentDayMeals };
  let meatFishPicked = 0;

  slots.forEach((slot) => {
    const allowed = getAllowedRecipesForSlot(
      slot,
      excludedTags,
      excludedProductIds,
      excludedRecipeIds,
      sashaGoutMode
    );
    if (allowed.length === 0) return;

    const sorted = [...allowed].sort((a, b) => {
      const aSpeed = (a.quickPrep ? 0 : 12) + a.prepMinutes + (a.airFryer ? 3 : 0);
      const bSpeed = (b.quickPrep ? 0 : 12) + b.prepMinutes + (b.airFryer ? 3 : 0);

      const aGoutMeatPenalty = sashaGoutMode && meatFishPicked >= 1 && hasMeatOrFish(a) ? 25 : 0;
      const bGoutMeatPenalty = sashaGoutMode && meatFishPicked >= 1 && hasMeatOrFish(b) ? 25 : 0;

      const aSamePenalty = a.id === currentDayMeals[slot] ? 4 : 0;
      const bSamePenalty = b.id === currentDayMeals[slot] ? 4 : 0;

      return aSpeed + aGoutMeatPenalty + aSamePenalty - (bSpeed + bGoutMeatPenalty + bSamePenalty);
    });

    const chosen = sorted[0];
    if (chosen) {
      next[slot] = chosen.id;
      if (hasMeatOrFish(chosen)) {
        meatFishPicked++;
      }
    }
  });

  return next;
}


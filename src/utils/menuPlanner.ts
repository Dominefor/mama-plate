import { DAYS_ORDER, RECIPES } from '../data/recipes';
import {
  DayOfWeekKey,
  ExcludeTag,
  MacroValues,
  MealSlotType,
  Recipe,
  WeeklyPlan,
} from '../types/nutrition';

export function isRecipeAllowed(
  recipe: Recipe,
  excludedTags: ExcludeTag[],
  excludedProductIds: string[],
  excludedRecipeIds: string[]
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
  return true;
}

export function getAllowedRecipesForSlot(
  slot: MealSlotType,
  excludedTags: ExcludeTag[],
  excludedProductIds: string[],
  excludedRecipeIds: string[]
): Recipe[] {
  const exact = RECIPES.filter(
    (r) =>
      r.mealType === slot &&
      isRecipeAllowed(r, excludedTags, excludedProductIds, excludedRecipeIds)
  );
  if (exact.length > 0) return exact;

  // Запасной вариант, если пользователь скрыл слишком много блюд конкретного приёма пищи
  const withoutManualRecipeBlock = RECIPES.filter(
    (r) =>
      r.mealType === slot &&
      !r.tags.some((t) => excludedTags.includes(t)) &&
      !r.ingredients.some((i) => i.productId && excludedProductIds.includes(i.productId))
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

function pickTopSlotCandidates(
  recipes: Recipe[],
  slot: MealSlotType,
  targets: MacroValues,
  usageCount: Record<string, number>,
  limit: number
): Recipe[] {
  const targetSlotKcal = targets.kcal * SLOT_SHARE[slot];
  return [...recipes]
    .sort((a, b) => {
      const aPenalty =
        (usageCount[a.id] || 0) * 1.1 +
        Math.abs(a.macros.kcal - targetSlotKcal) / Math.max(targetSlotKcal, 1) -
        (a.airFryer ? 0.05 : 0) -
        (a.quickPrep ? 0.03 : 0);
      const bPenalty =
        (usageCount[b.id] || 0) * 1.1 +
        Math.abs(b.macros.kcal - targetSlotKcal) / Math.max(targetSlotKcal, 1) -
        (b.airFryer ? 0.05 : 0) -
        (b.quickPrep ? 0.03 : 0);
      return aPenalty - bPenalty;
    })
    .slice(0, limit);
}

function scoreCombo(
  meals: Recipe[],
  targets: MacroValues,
  usageCount: Record<string, number>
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

  // Нормированное отклонение от дневной цели (приоритет: калории, белок и клетчатка)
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

  return (
    kcalErr * 2.4 +
    proteinErr * 1.8 +
    fiberErr * 1.4 +
    fatErr * 0.7 +
    carbsErr * 0.7 +
    repeatPenalty -
    simplicityBonus
  );
}

/**
 * Автоматически подбирает 7-дневное меню под цель по калориям/БЖУ/клетчатке и все исключения.
 * Предварительный отбор топ-кандидатов на каждый приём делает расчёт мгновенным даже при 100+ рецептах.
 */
export function buildSmartWeeklyPlan(
  targets: MacroValues,
  excludedTags: ExcludeTag[],
  excludedProductIds: string[],
  excludedRecipeIds: string[]
): WeeklyPlan {
  const allBreakfasts = getAllowedRecipesForSlot(
    'breakfast',
    excludedTags,
    excludedProductIds,
    excludedRecipeIds
  );
  const allLunches = getAllowedRecipesForSlot(
    'lunch',
    excludedTags,
    excludedProductIds,
    excludedRecipeIds
  );
  const allSnacks = getAllowedRecipesForSlot(
    'snack',
    excludedTags,
    excludedProductIds,
    excludedRecipeIds
  );
  const allDinners = getAllowedRecipesForSlot(
    'dinner',
    excludedTags,
    excludedProductIds,
    excludedRecipeIds
  );

  const usageCount: Record<string, number> = {};
  const plan = {} as WeeklyPlan;

  DAYS_ORDER.forEach((day) => {
    const breakfasts = pickTopSlotCandidates(allBreakfasts, 'breakfast', targets, usageCount, 7);
    const lunches = pickTopSlotCandidates(allLunches, 'lunch', targets, usageCount, 7);
    const snacks = pickTopSlotCandidates(allSnacks, 'snack', targets, usageCount, 7);
    const dinners = pickTopSlotCandidates(allDinners, 'dinner', targets, usageCount, 7);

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
            const score = scoreCombo(combo, targets, usageCount);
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
 * Заменяет в текущем недельном плане только те блюда, которые попали под новые исключения.
 */
export function sanitizeWeeklyPlan(
  currentPlan: WeeklyPlan,
  targets: MacroValues,
  excludedTags: ExcludeTag[],
  excludedProductIds: string[],
  excludedRecipeIds: string[]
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
        excludedRecipeIds
      );
      if (
        !currentRecipe ||
        !isRecipeAllowed(currentRecipe, excludedTags, excludedProductIds, excludedRecipeIds)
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

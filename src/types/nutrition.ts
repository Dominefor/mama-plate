export type MealSlotType = 'breakfast' | 'lunch' | 'snack' | 'dinner';

export type GroceryCategory =
  | 'Овощи и зелень'
  | 'Фрукты и ягоды'
  | 'Молочное и яйца'
  | 'Мясо и рыба'
  | 'Крупы и хлеб'
  | 'Масла, орехи и прочее';

export type ExcludeTag =
  | 'рыба'
  | 'морепродукты'
  | 'молочное'
  | 'курица'
  | 'индейка'
  | 'говядина'
  | 'свинина'
  | 'субпродукты'
  | 'яйца'
  | 'грибы'
  | 'орехи';

export type NutrientKey = 'kcal' | 'protein' | 'fat' | 'carbs' | 'fiber';

export interface HouseholdMeasure {
  amount: number;
  forms: [string, string, string];
  note?: string;
}

export interface IngredientItem {
  name: string;
  category: GroceryCategory;
  amount: number;
  unit: 'г' | 'мл' | 'шт';
  household?: HouseholdMeasure;
  productId?: string;
}

export interface MacroValues {
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  fiber: number;
}

export interface Recipe {
  id: string;
  title: string;
  mealType: MealSlotType;
  prepMinutes: number;
  servingGrams: number;
  shortBenefit: string;
  nutritionNote: string;
  tags: ExcludeTag[];
  quickPrep?: boolean;
  airFryer?: boolean;
  macros: MacroValues;
  plateFocus: string[];
  ingredients: IngredientItem[];
  steps: string[];
  imageKey?: 'plate' | 'tvorog' | 'cod' | 'soup';
}

export type DayOfWeekKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export type WeeklyPlan = Record<DayOfWeekKey, Record<MealSlotType, string>>;

export type NutrientLevel = 'много' | 'средне' | 'мало';

export interface VitaminInfo {
  name: string;
  amountText: string;
  dailyPct: number;
  whyItMatters: string;
}

export interface FoodProduct {
  id: string;
  name: string;
  category:
    | 'Овощи и зелень'
    | 'Фрукты и ягоды'
    | 'Молочное и яйца'
    | 'Рыба и мясо'
    | 'Крупы и хлеб'
    | 'Масла, орехи и семена';
  per100g: MacroValues;
  typicalServingGrams: number;
  typicalServingLabel: string;
  levels: {
    protein: NutrientLevel;
    fiber: NutrientLevel;
    fat: NutrientLevel;
    carbs: NutrientLevel;
  };
  vitamins: VitaminInfo[];
  waistTip: string;
  cautionNote?: string;
  pairWith: string;
  storeTip: string;
}

export interface LabelExample {
  id: string;
  title: string;
  category: string;
  marketingClaim: string;
  frontLabel: string;
  backComposition: string;
  per100gSummary: string;
  verdict: 'хороший выбор' | 'подвох на полке';
  traps: string[];
  betterAlternative: string;
  ruleOfThumb: string;
}

export type TipCategory =
  | 'Белок и мышцы'
  | 'Клетчатка и животик'
  | 'Вода и отёки'
  | 'Сладкое без срывов'
  | 'Режим и сон'
  | 'Движение';

export interface HealthTip {
  id: string;
  category: TipCategory;
  title: string;
  summary: string;
  sciencePlain: string;
  dailyAction: string;
}

export interface CustomShoppingItem {
  id: string;
  name: string;
  checked: boolean;
}

export interface ExtraSnackEntry {
  id: string;
  title: string;
  portionLabel: string;
  macros: MacroValues;
  createdAt: string;
  comfortNote?: string;
}

export type WaistFeeling = 'looser' | 'same' | 'tighter';

export interface WaistEntry {
  id: string;
  date: string;
  cm: number;
  feeling: WaistFeeling;
  note?: string;
}

export interface QuickSnackPreset {
  id: string;
  title: string;
  category: 'home' | 'sweet' | 'light';
  portionLabel: string;
  macros: MacroValues;
  gentleNote: string;
}

export type CravingMood = 'sweet' | 'crunch' | 'hungry';

export interface CravingOption {
  id: string;
  mood: CravingMood;
  title: string;
  portionText: string;
  whyItHelps: string;
  macros: MacroValues;
  linkedRecipeId?: string;
}

export interface WarmupExercise {
  id: string;
  title: string;
  seconds: number;
  instruction: string;
  gentleTip: string;
}

export interface WarmupRoutine {
  id: string;
  title: string;
  subtitle: string;
  totalMinutes: number;
  whenToDo: string;
  isStrength?: boolean;
  levelNote?: string;
  exercises: WarmupExercise[];
}

export interface ExerciseGuideline {
  id: string;
  title: string;
  rule: string;
  detail: string;
}

export interface DailyProgress {
  date: string;
  waterMl: number;
  eatenMeals: MealSlotType[];
  extraSnacks?: ExtraSnackEntry[];
  warmupDone?: boolean;
  strengthDone?: boolean;
  plateChecks: {
    veggiesTwice: boolean;
    proteinEnough: boolean;
    gentleWalk: boolean;
  };
}

export type GoutStatus = 'safe' | 'adapt' | 'avoid';

export interface GoutAssessment {
  status: GoutStatus;
  summary: string;
  tip: string;
  reasons: string[];
}

export interface UserState {
  portions: 1 | 2;
  sashaGoutMode: boolean;
  theme: 'light' | 'dark';
  fontScale: 'normal' | 'large';
  soundEnabled: boolean;
  waterGoalMl: number;
  dailyTargets: MacroValues;
  excludedTags: ExcludeTag[];
  excludedProductIds: string[];
  excludedRecipeIds: string[];
  favoriteRecipeIds: string[];
  weeklyPlan: WeeklyPlan;
  dailyProgressByDate: Record<string, DailyProgress>;
  waistHistory: WaistEntry[];
  checkedShoppingKeys: string[];
  customShoppingItems: CustomShoppingItem[];
  shoppingDaysScope: 4 | 7;
  savedTipIds: string[];
  backupReminderDays?: 0 | 14 | 30;
  lastBackupDate?: string;
  lastBackupReminderDismissed?: string;
}

export type SnackIdeaCategory =
  | 'home_nocook'
  | 'batch_prep'
  | 'sasha_trip'
  | 'sasha_moment'
  | 'dessert';

export type SashaCompatibility = 'safe' | 'adapt' | 'marina_only';

export interface SnackIdeaItem {
  id: string;
  category: SnackIdeaCategory;
  title: string;
  subtitle: string;
  prepTimeLabel: string;
  storageLabel?: string;
  portionLabel: string;
  macros: MacroValues;
  ingredientsShort: string;
  steps: string[];
  whyItHelps: string;
  sashaStatus: SashaCompatibility;
  sashaNote?: string;
  linkedRecipeId?: string;
}

export interface CafeSwapItem {
  id: string;
  section: 'Супы' | 'Горячее и гарниры' | 'Салаты и закуски' | 'Десерты и напитки';
  insteadOf: string;
  betterChoice: string;
  whyMarina: string;
  sashaRule: string;
}

export interface HealthyHabitCard {
  id: string;
  situation: string;
  habit: string;
  whyItWorks: string;
}

export const MARINA_DAILY_NORMS: MacroValues & { waterMl: number } = {
  kcal: 1600,
  protein: 78,
  fat: 55,
  carbs: 175,
  fiber: 28,
  waterMl: 1750,
};

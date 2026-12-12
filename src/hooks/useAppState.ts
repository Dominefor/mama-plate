import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_WEEKLY_PLAN } from '../data/recipes';
import {
  CustomShoppingItem,
  DailyProgress,
  DayOfWeekKey,
  ExcludeTag,
  ExtraSnackEntry,
  MARINA_DAILY_NORMS,
  MacroValues,
  MealSlotType,
  UserState,
  WaistEntry,
  WaistFeeling,
} from '../types/nutrition';
import { getCurrentDayKey, getTodayKey } from '../utils/formatters';
import { extractBackupJsonFromText } from '../utils/exportNotes';
import {
  buildSmartWeeklyPlan,
  pickLazyDayMeals,
  sanitizeWeeklyPlan,
} from '../utils/menuPlanner';
import { playWaterGoalChime } from '../utils/sound';

const STORAGE_KEY = 'tarelka_mariny_v1';

const createEmptyDay = (date: string): DailyProgress => ({
  date,
  waterMl: 0,
  eatenMeals: [],
  extraSnacks: [],
  warmupDone: false,
  strengthDone: false,
  plateChecks: {
    veggiesTwice: false,
    proteinEnough: false,
    gentleWalk: false,
  },
});

const DEFAULT_STATE: UserState = {
  portions: 1,
  sashaGoutMode: false,
  theme: 'light',
  fontScale: 'normal',
  soundEnabled: true,
  waterGoalMl: MARINA_DAILY_NORMS.waterMl,
  dailyTargets: {
    kcal: MARINA_DAILY_NORMS.kcal,
    protein: MARINA_DAILY_NORMS.protein,
    fat: MARINA_DAILY_NORMS.fat,
    carbs: MARINA_DAILY_NORMS.carbs,
    fiber: MARINA_DAILY_NORMS.fiber,
  },
  excludedTags: [],
  excludedProductIds: [],
  excludedRecipeIds: [],
  favoriteRecipeIds: ['b_tvorog_berries', 'l_air_chicken_broccoli', 'd_turkey_soup'],
  weeklyPlan: DEFAULT_WEEKLY_PLAN,
  dailyProgressByDate: {},
  waistHistory: [],
  checkedShoppingKeys: [],
  customShoppingItems: [],
  shoppingDaysScope: 7,
  savedTipIds: ['tip_protein_age', 'tip_fiber_belly', 'tip_airfryer_oil'],
  backupReminderDays: 30,
};

function loadInitialState(): UserState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<UserState>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      dailyTargets: {
        ...DEFAULT_STATE.dailyTargets,
        ...(parsed.dailyTargets || {}),
      },
      weeklyPlan: {
        ...DEFAULT_WEEKLY_PLAN,
        ...(parsed.weeklyPlan || {}),
      },
      dailyProgressByDate: parsed.dailyProgressByDate || {},
      waistHistory: Array.isArray(parsed.waistHistory) ? parsed.waistHistory : [],
      favoriteRecipeIds: Array.isArray(parsed.favoriteRecipeIds)
        ? parsed.favoriteRecipeIds
        : DEFAULT_STATE.favoriteRecipeIds,
      excludedTags: Array.isArray(parsed.excludedTags) ? parsed.excludedTags : [],
      excludedProductIds: Array.isArray(parsed.excludedProductIds)
        ? parsed.excludedProductIds
        : [],
      excludedRecipeIds: Array.isArray(parsed.excludedRecipeIds)
        ? parsed.excludedRecipeIds
        : [],
      checkedShoppingKeys: Array.isArray(parsed.checkedShoppingKeys)
        ? parsed.checkedShoppingKeys
        : [],
      customShoppingItems: Array.isArray(parsed.customShoppingItems)
        ? parsed.customShoppingItems
        : [],
      savedTipIds: Array.isArray(parsed.savedTipIds)
        ? parsed.savedTipIds
        : DEFAULT_STATE.savedTipIds,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function useAppState() {
  const [state, setState] = useState<UserState>(loadInitialState);
  const [waterGoalJustReached, setWaterGoalJustReached] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Игнорируем переполнение квоты
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    if (state.fontScale === 'large') {
      root.classList.add('font-large');
    } else {
      root.classList.remove('font-large');
    }

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', state.theme === 'dark' ? '#151412' : '#FAF8F4');
    }
  }, [state.theme, state.fontScale]);

  const todayKey = getTodayKey();
  const todayProgress: DailyProgress = state.dailyProgressByDate[todayKey] || createEmptyDay(todayKey);

  const setPortions = useCallback((portions: 1 | 2) => {
    setState((prev) => ({ ...prev, portions }));
  }, []);

  const toggleSashaGoutMode = useCallback(() => {
    setState((prev) => {
      const nextMode = !prev.sashaGoutMode;
      const { plan } = sanitizeWeeklyPlan(
        prev.weeklyPlan,
        prev.dailyTargets,
        prev.excludedTags,
        prev.excludedProductIds,
        prev.excludedRecipeIds,
        nextMode
      );
      return {
        ...prev,
        sashaGoutMode: nextMode,
        weeklyPlan: plan,
      };
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }));
  }, []);

  const toggleFontScale = useCallback(() => {
    setState((prev) => ({
      ...prev,
      fontScale: prev.fontScale === 'normal' ? 'large' : 'normal',
    }));
  }, []);

  const toggleSound = useCallback(() => {
    setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  const setWaterGoalMl = useCallback((waterGoalMl: number) => {
    setState((prev) => ({ ...prev, waterGoalMl }));
  }, []);

  const updateDailyTargets = useCallback((dailyTargets: MacroValues, rebuildMenu = true) => {
    setState((prev) => {
      const weeklyPlan = rebuildMenu
        ? buildSmartWeeklyPlan(
            dailyTargets,
            prev.excludedTags,
            prev.excludedProductIds,
            prev.excludedRecipeIds,
            prev.sashaGoutMode
          )
        : prev.weeklyPlan;
      return {
        ...prev,
        dailyTargets,
        weeklyPlan,
      };
    });
  }, []);

  const rebuildMenuForTargets = useCallback(() => {
    setState((prev) => ({
      ...prev,
      weeklyPlan: buildSmartWeeklyPlan(
        prev.dailyTargets,
        prev.excludedTags,
        prev.excludedProductIds,
        prev.excludedRecipeIds,
        prev.sashaGoutMode
      ),
    }));
  }, []);

  const addWater = useCallback(
    (deltaMl: number) => {
      setState((prev) => {
        const current = prev.dailyProgressByDate[todayKey] || createEmptyDay(todayKey);
        const nextWater = Math.max(0, Math.min(4000, current.waterMl + deltaMl));
        const crossedGoal = current.waterMl < prev.waterGoalMl && nextWater >= prev.waterGoalMl;

        if (crossedGoal) {
          if (prev.soundEnabled) {
            playWaterGoalChime();
          }
          setWaterGoalJustReached(true);
        }

        return {
          ...prev,
          dailyProgressByDate: {
            ...prev.dailyProgressByDate,
            [todayKey]: {
              ...current,
              waterMl: nextWater,
            },
          },
        };
      });
    },
    [todayKey]
  );

  const dismissWaterCelebration = useCallback(() => {
    setWaterGoalJustReached(false);
  }, []);

  const toggleMealEaten = useCallback(
    (slot: MealSlotType) => {
      setState((prev) => {
        const current = prev.dailyProgressByDate[todayKey] || createEmptyDay(todayKey);
        const exists = current.eatenMeals.includes(slot);
        const nextMeals = exists
          ? current.eatenMeals.filter((m) => m !== slot)
          : [...current.eatenMeals, slot];
        return {
          ...prev,
          dailyProgressByDate: {
            ...prev.dailyProgressByDate,
            [todayKey]: {
              ...current,
              eatenMeals: nextMeals,
            },
          },
        };
      });
    },
    [todayKey]
  );

  const togglePlateCheck = useCallback(
    (key: keyof DailyProgress['plateChecks']) => {
      setState((prev) => {
        const current = prev.dailyProgressByDate[todayKey] || createEmptyDay(todayKey);
        return {
          ...prev,
          dailyProgressByDate: {
            ...prev.dailyProgressByDate,
            [todayKey]: {
              ...current,
              plateChecks: {
                ...current.plateChecks,
                [key]: !current.plateChecks[key],
              },
            },
          },
        };
      });
    },
    [todayKey]
  );

  const addExtraSnack = useCallback(
    (snack: Omit<ExtraSnackEntry, 'id' | 'createdAt'>) => {
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      const newEntry: ExtraSnackEntry = {
        ...snack,
        id: `snack_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        createdAt: timeStr,
      };
      setState((prev) => {
        const current = prev.dailyProgressByDate[todayKey] || createEmptyDay(todayKey);
        return {
          ...prev,
          dailyProgressByDate: {
            ...prev.dailyProgressByDate,
            [todayKey]: {
              ...current,
              extraSnacks: [...(current.extraSnacks || []), newEntry],
            },
          },
        };
      });
    },
    [todayKey]
  );

  const removeExtraSnack = useCallback(
    (snackId: string) => {
      setState((prev) => {
        const current = prev.dailyProgressByDate[todayKey] || createEmptyDay(todayKey);
        return {
          ...prev,
          dailyProgressByDate: {
            ...prev.dailyProgressByDate,
            [todayKey]: {
              ...current,
              extraSnacks: (current.extraSnacks || []).filter((s) => s.id !== snackId),
            },
          },
        };
      });
    },
    [todayKey]
  );

  const markWarmupDone = useCallback(
    (isStrength = false) => {
      setState((prev) => {
        const current = prev.dailyProgressByDate[todayKey] || createEmptyDay(todayKey);
        return {
          ...prev,
          dailyProgressByDate: {
            ...prev.dailyProgressByDate,
            [todayKey]: {
              ...current,
              warmupDone: true,
              strengthDone: Boolean(current.strengthDone || isStrength),
              plateChecks: {
                ...current.plateChecks,
                gentleWalk: true,
              },
            },
          },
        };
      });
    },
    [todayKey]
  );

  const addWaistEntry = useCallback(
    (cm: number, feeling: WaistFeeling, note?: string) => {
      const clampedCm = Math.round(Math.max(50, Math.min(160, cm)) * 2) / 2;
      const date = getTodayKey();
      const entry: WaistEntry = {
        id: `waist_${date}_${Date.now()}`,
        date,
        cm: clampedCm,
        feeling,
        note: note?.trim() || undefined,
      };
      setState((prev) => {
        const withoutSameDay = prev.waistHistory.filter((item) => item.date !== date);
        const nextHistory = [...withoutSameDay, entry].sort((a, b) =>
          a.date.localeCompare(b.date)
        );
        return {
          ...prev,
          waistHistory: nextHistory,
        };
      });
    },
    []
  );

  const removeWaistEntry = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      waistHistory: prev.waistHistory.filter((w) => w.id !== id),
    }));
  }, []);

  const replaceMealInPlan = useCallback(
    (day: DayOfWeekKey, slot: MealSlotType, recipeId: string) => {
      setState((prev) => ({
        ...prev,
        weeklyPlan: {
          ...prev.weeklyPlan,
          [day]: {
            ...prev.weeklyPlan[day],
            [slot]: recipeId,
          },
        },
      }));
    },
    []
  );

  const resetWeeklyPlan = useCallback(() => {
    setState((prev) => ({
      ...prev,
      weeklyPlan: buildSmartWeeklyPlan(
        prev.dailyTargets,
        prev.excludedTags,
        prev.excludedProductIds,
        prev.excludedRecipeIds,
        prev.sashaGoutMode
      ),
    }));
  }, []);

  const applyLazyDayToday = useCallback(() => {
    const dayKey = getCurrentDayKey();
    setState((prev) => ({
      ...prev,
      weeklyPlan: {
        ...prev.weeklyPlan,
        [dayKey]: pickLazyDayMeals(
          prev.weeklyPlan[dayKey],
          prev.excludedTags,
          prev.excludedProductIds,
          prev.excludedRecipeIds,
          prev.sashaGoutMode
        ),
      },
    }));
  }, []);

  const toggleFavorite = useCallback((recipeId: string) => {
    setState((prev) => {
      const exists = prev.favoriteRecipeIds.includes(recipeId);
      return {
        ...prev,
        favoriteRecipeIds: exists
          ? prev.favoriteRecipeIds.filter((id) => id !== recipeId)
          : [...prev.favoriteRecipeIds, recipeId],
      };
    });
  }, []);

  const toggleExcludeTag = useCallback((tag: ExcludeTag) => {
    setState((prev) => {
      const exists = prev.excludedTags.includes(tag);
      const nextTags = exists
        ? prev.excludedTags.filter((t) => t !== tag)
        : [...prev.excludedTags, tag];
      const { plan } = sanitizeWeeklyPlan(
        prev.weeklyPlan,
        prev.dailyTargets,
        nextTags,
        prev.excludedProductIds,
        prev.excludedRecipeIds,
        prev.sashaGoutMode
      );
      return {
        ...prev,
        excludedTags: nextTags,
        weeklyPlan: plan,
      };
    });
  }, []);

  const toggleExcludeProduct = useCallback((productId: string) => {
    setState((prev) => {
      const exists = prev.excludedProductIds.includes(productId);
      const nextIds = exists
        ? prev.excludedProductIds.filter((id) => id !== productId)
        : [...prev.excludedProductIds, productId];
      const { plan } = sanitizeWeeklyPlan(
        prev.weeklyPlan,
        prev.dailyTargets,
        prev.excludedTags,
        nextIds,
        prev.excludedRecipeIds,
        prev.sashaGoutMode
      );
      return {
        ...prev,
        excludedProductIds: nextIds,
        weeklyPlan: plan,
      };
    });
  }, []);

  const toggleExcludeRecipe = useCallback((recipeId: string) => {
    setState((prev) => {
      const exists = prev.excludedRecipeIds.includes(recipeId);
      const nextIds = exists
        ? prev.excludedRecipeIds.filter((id) => id !== recipeId)
        : [...prev.excludedRecipeIds, recipeId];
      const { plan } = sanitizeWeeklyPlan(
        prev.weeklyPlan,
        prev.dailyTargets,
        prev.excludedTags,
        prev.excludedProductIds,
        nextIds,
        prev.sashaGoutMode
      );
      return {
        ...prev,
        excludedRecipeIds: nextIds,
        weeklyPlan: plan,
      };
    });
  }, []);

  const toggleShoppingCheck = useCallback((key: string) => {
    setState((prev) => {
      const exists = prev.checkedShoppingKeys.includes(key);
      return {
        ...prev,
        checkedShoppingKeys: exists
          ? prev.checkedShoppingKeys.filter((k) => k !== key)
          : [...prev.checkedShoppingKeys, key],
      };
    });
  }, []);

  const addCustomShoppingItem = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const item: CustomShoppingItem = {
      id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      checked: false,
    };
    setState((prev) => ({
      ...prev,
      customShoppingItems: [...prev.customShoppingItems, item],
    }));
  }, []);

  const toggleCustomShoppingItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      customShoppingItems: prev.customShoppingItems.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      ),
    }));
  }, []);

  const removeCustomShoppingItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      customShoppingItems: prev.customShoppingItems.filter((item) => item.id !== id),
    }));
  }, []);

  const clearCheckedShopping = useCallback(() => {
    setState((prev) => ({
      ...prev,
      checkedShoppingKeys: [],
      customShoppingItems: prev.customShoppingItems.filter((item) => !item.checked),
    }));
  }, []);

  const setShoppingDaysScope = useCallback((shoppingDaysScope: 4 | 7) => {
    setState((prev) => ({ ...prev, shoppingDaysScope }));
  }, []);

  const toggleSaveTip = useCallback((tipId: string) => {
    setState((prev) => {
      const exists = prev.savedTipIds.includes(tipId);
      return {
        ...prev,
        savedTipIds: exists
          ? prev.savedTipIds.filter((id) => id !== tipId)
          : [...prev.savedTipIds, tipId],
      };
    });
  }, []);

  const exportBackupJson = useCallback(() => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  const importBackupJson = useCallback((rawInput: string): boolean => {
    try {
      const cleaned = extractBackupJsonFromText(rawInput);
      const parsed = JSON.parse(cleaned) as Partial<UserState>;
      if (!parsed || typeof parsed !== 'object') return false;
      setState((prev) => ({
        ...prev,
        ...parsed,
        dailyTargets: {
          ...prev.dailyTargets,
          ...(parsed.dailyTargets || {}),
        },
        weeklyPlan: {
          ...DEFAULT_WEEKLY_PLAN,
          ...(parsed.weeklyPlan || {}),
        },
        waistHistory: Array.isArray(parsed.waistHistory)
          ? parsed.waistHistory
          : prev.waistHistory,
      }));
      return true;
    } catch {
      return false;
    }
  }, []);

  const setBackupReminderDays = useCallback((backupReminderDays: 0 | 14 | 30) => {
    setState((prev) => ({ ...prev, backupReminderDays }));
  }, []);

  const markBackupCompleted = useCallback(() => {
    setState((prev) => ({
      ...prev,
      lastBackupDate: todayKey,
      lastBackupReminderDismissed: undefined,
    }));
  }, [todayKey]);

  const dismissBackupReminder = useCallback(() => {
    setState((prev) => ({
      ...prev,
      lastBackupReminderDismissed: todayKey,
    }));
  }, [todayKey]);

  const isBackupDue = (() => {
    const reminderDays = state.backupReminderDays ?? 30;
    if (reminderDays === 0) return false;

    const daysBetween = (a: string, b: string) => {
      const t1 = new Date(`${a}T00:00:00`).getTime();
      const t2 = new Date(`${b}T00:00:00`).getTime();
      if (Number.isNaN(t1) || Number.isNaN(t2)) return 0;
      return Math.floor((t2 - t1) / (1000 * 60 * 60 * 24));
    };

    if (
      state.lastBackupReminderDismissed &&
      daysBetween(state.lastBackupReminderDismissed, todayKey) < 7
    ) {
      return false;
    }

    if (state.lastBackupDate) {
      return daysBetween(state.lastBackupDate, todayKey) >= reminderDays;
    }

    const trackedCount = Object.keys(state.dailyProgressByDate).length;
    return trackedCount >= 3 || state.waistHistory.length >= 1;
  })();

  return {
    state,
    todayProgress,
    waterGoalJustReached,
    dismissWaterCelebration,
    setPortions,
    toggleSashaGoutMode,
    toggleTheme,
    toggleFontScale,
    toggleSound,
    setWaterGoalMl,
    updateDailyTargets,
    rebuildMenuForTargets,
    addWater,
    toggleMealEaten,
    togglePlateCheck,
    addExtraSnack,
    removeExtraSnack,
    markWarmupDone,
    addWaistEntry,
    removeWaistEntry,
    replaceMealInPlan,
    resetWeeklyPlan,
    applyLazyDayToday,
    toggleFavorite,
    toggleExcludeTag,
    toggleExcludeProduct,
    toggleExcludeRecipe,
    toggleShoppingCheck,
    addCustomShoppingItem,
    toggleCustomShoppingItem,
    removeCustomShoppingItem,
    clearCheckedShopping,
    setShoppingDaysScope,
    toggleSaveTip,
    exportBackupJson,
    importBackupJson,
    setBackupReminderDays,
    markBackupCompleted,
    dismissBackupReminder,
    isBackupDue,
  };
}

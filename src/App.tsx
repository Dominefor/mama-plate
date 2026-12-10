import React, { useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  Home,
  Lightbulb,
  Moon,
  Settings,
  ShoppingBasket,
  Sun,
} from 'lucide-react';
import { useAppState } from './hooks/useAppState';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { DayOfWeekKey, MealSlotType, NutrientKey, Recipe } from './types/nutrition';
import { TodayView } from './components/TodayView';
import { MenuView } from './components/MenuView';
import { ShoppingView } from './components/ShoppingView';
import { ProductsAndLabelsView } from './components/ProductsAndLabelsView';
import { TipsView } from './components/TipsView';
import { RecipeSheet } from './components/RecipeSheet';
import { SettingsModal } from './components/SettingsModal';
import { TargetsModal } from './components/TargetsModal';
import { NutrientInfoSheet } from './components/NutrientInfoSheet';
import { GoutGuideSheet } from './components/GoutGuideSheet';

type AppTab = 'today' | 'menu' | 'shopping' | 'products' | 'tips';

const NAV_ITEMS: { id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'today', label: 'Сегодня', icon: Home },
  { id: 'menu', label: 'Меню', icon: CalendarDays },
  { id: 'shopping', label: 'Покупки', icon: ShoppingBasket },
  { id: 'products', label: 'Продукты', icon: BookOpen },
  { id: 'tips', label: 'Советы', icon: Lightbulb },
];

export default function App() {
  const {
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
  } = useAppState();

  const isOnline = useOnlineStatus();
  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [openedRecipe, setOpenedRecipe] = useState<Recipe | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [targetsOpen, setTargetsOpen] = useState(false);
  const [activeNutrientKey, setActiveNutrientKey] = useState<NutrientKey | null>(null);
  const [goutGuideOpen, setGoutGuideOpen] = useState(false);
  const [linkedProductId, setLinkedProductId] = useState<string | null>(null);
  const [tipsInitialSubTab, setTipsInitialSubTab] = useState<'tips' | 'warmup' | null>(null);
  const [externalReplaceTarget, setExternalReplaceTarget] = useState<{
    day: DayOfWeekKey;
    slot: MealSlotType;
  } | null>(null);

  const handleOpenProductFromRecipe = (productId: string) => {
    setOpenedRecipe(null);
    setLinkedProductId(productId);
    setActiveTab('products');
  };

  const handleRequestReplaceFromToday = (day: DayOfWeekKey, slot: MealSlotType) => {
    setExternalReplaceTarget({ day, slot });
    setActiveTab('menu');
  };

  const handleOpenWarmupFromToday = () => {
    setTipsInitialSubTab('warmup');
    setActiveTab('tips');
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4] dark:bg-[#151412] text-[#1F1D1A] dark:text-[#F2EFE9] flex flex-col">
      {/* Верхняя панель (строго 3 зоны) */}
      <header className="sticky top-0 z-30 bg-[#FAF8F4]/92 dark:bg-[#151412]/92 backdrop-blur-md border-b border-[#E6E0D4] dark:border-[#2C2924]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#1F1D1A] dark:text-[#F2EFE9] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Тарелка Марины
          </button>

          <nav className="hidden md:flex items-center gap-7" aria-label="Основная навигация">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1.5 text-sm font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-[#2F6B4B] text-[#2F6B4B] dark:border-[#6BB68B] dark:text-[#6BB68B]'
                      : 'border-transparent text-[#5E584F] dark:text-[#B8B1A6] hover:text-[#1F1D1A] dark:hover:text-[#F2EFE9]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={state.theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
              className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#5E584F] dark:text-[#B8B1A6] hover:bg-[#EFEAE0] dark:hover:bg-[#26231F] cursor-pointer"
            >
              {state.theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="min-h-[40px] inline-flex items-center gap-2 rounded-xl bg-white dark:bg-[#221F1B] border border-[#E6E0D4] dark:border-[#33302B] hover:border-[#2F6B4B] px-3.5 py-2 text-sm font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Settings className="w-4 h-4 text-[#2F6B4B] dark:text-[#6BB68B]" />
              <span className="hidden sm:inline">Настройки</span>
            </button>
          </div>
        </div>
      </header>

      {/* Основное содержимое */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-24 md:py-8">
        {activeTab === 'today' && (
          <TodayView
            portions={state.portions}
            onSetPortions={setPortions}
            sashaGoutMode={state.sashaGoutMode}
            onToggleSashaGoutMode={toggleSashaGoutMode}
            onOpenGoutGuide={() => setGoutGuideOpen(true)}
            waterGoalMl={state.waterGoalMl}
            dailyTargets={state.dailyTargets}
            soundEnabled={state.soundEnabled}
            onToggleSound={toggleSound}
            todayProgress={todayProgress}
            dailyProgressByDate={state.dailyProgressByDate}
            waistHistory={state.waistHistory}
            weeklyPlan={state.weeklyPlan}
            waterGoalJustReached={waterGoalJustReached}
            onDismissWaterCelebration={dismissWaterCelebration}
            onAddWater={addWater}
            onToggleMealEaten={toggleMealEaten}
            onTogglePlateCheck={togglePlateCheck}
            onAddExtraSnack={addExtraSnack}
            onRemoveExtraSnack={removeExtraSnack}
            onAddWaistEntry={addWaistEntry}
            onRemoveWaistEntry={removeWaistEntry}
            onOpenRecipe={setOpenedRecipe}
            onRequestReplaceMeal={handleRequestReplaceFromToday}
            onOpenTipsTab={() => {
              setTipsInitialSubTab('tips');
              setActiveTab('tips');
            }}
            onOpenWarmupTab={handleOpenWarmupFromToday}
            onOpenTargetsModal={() => setTargetsOpen(true)}
            onOpenNutrientInfo={(key) => setActiveNutrientKey(key)}
          />
        )}

        {activeTab === 'menu' && (
          <MenuView
            portions={state.portions}
            sashaGoutMode={state.sashaGoutMode}
            onToggleSashaGoutMode={toggleSashaGoutMode}
            onOpenGoutGuide={() => setGoutGuideOpen(true)}
            dailyTargets={state.dailyTargets}
            weeklyPlan={state.weeklyPlan}
            favoriteRecipeIds={state.favoriteRecipeIds}
            excludedTags={state.excludedTags}
            excludedProductIds={state.excludedProductIds}
            excludedRecipeIds={state.excludedRecipeIds}
            onOpenRecipe={setOpenedRecipe}
            onReplaceMeal={replaceMealInPlan}
            onResetPlan={resetWeeklyPlan}
            onToggleFavorite={toggleFavorite}
            onToggleExcludeTag={toggleExcludeTag}
            onToggleExcludeProduct={toggleExcludeProduct}
            onToggleExcludeRecipe={toggleExcludeRecipe}
            onOpenTargetsModal={() => setTargetsOpen(true)}
            externalReplaceTarget={externalReplaceTarget}
            onClearExternalReplace={() => setExternalReplaceTarget(null)}
          />
        )}

        {activeTab === 'shopping' && (
          <ShoppingView
            portions={state.portions}
            onSetPortions={setPortions}
            weeklyPlan={state.weeklyPlan}
            daysScope={state.shoppingDaysScope}
            onSetDaysScope={setShoppingDaysScope}
            checkedKeys={state.checkedShoppingKeys}
            onToggleKey={toggleShoppingCheck}
            customItems={state.customShoppingItems}
            onAddCustomItem={addCustomShoppingItem}
            onToggleCustomItem={toggleCustomShoppingItem}
            onRemoveCustomItem={removeCustomShoppingItem}
            onClearChecked={clearCheckedShopping}
          />
        )}

        {activeTab === 'products' && (
          <ProductsAndLabelsView
            dailyTargets={state.dailyTargets}
            excludedProductIds={state.excludedProductIds}
            onToggleExcludeProduct={toggleExcludeProduct}
            onOpenNutrientInfo={(key) => setActiveNutrientKey(key)}
            initialProductId={linkedProductId}
            onClearInitialProduct={() => setLinkedProductId(null)}
          />
        )}

        {activeTab === 'tips' && (
          <TipsView
            savedTipIds={state.savedTipIds}
            onToggleSaveTip={toggleSaveTip}
            soundEnabled={state.soundEnabled}
            warmupDoneToday={Boolean(todayProgress.warmupDone)}
            dailyProgressByDate={state.dailyProgressByDate}
            onCompleteWarmup={markWarmupDone}
            initialSubTab={tipsInitialSubTab}
            onClearInitialSubTab={() => setTipsInitialSubTab(null)}
          />
        )}
      </main>

      {/* Нижняя панель навигации для iPhone / смартфона */}
      <nav
        aria-label="Нижняя навигация"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFFFF]/95 dark:bg-[#1B1916]/95 backdrop-blur-md border-t border-[#E6E0D4] dark:border-[#2E2A24] pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-15">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#2F6B4B] dark:text-[#6BB68B]'
                    : 'text-[#6D665C] dark:text-[#A39C90]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Индикатор офлайн-режима */}
      {!isOnline && (
        <div className="fixed bottom-20 md:bottom-5 left-4 z-40 rounded-xl bg-[#B85D38] text-white px-3.5 py-2 text-xs font-semibold shadow-lg">
          Нет интернета — всё работает с телефона
        </div>
      )}

      {/* Модальные окна и листы */}
      <RecipeSheet
        recipe={openedRecipe}
        defaultPortions={state.portions}
        sashaGoutMode={state.sashaGoutMode}
        soundEnabled={state.soundEnabled}
        isFavorite={openedRecipe ? state.favoriteRecipeIds.includes(openedRecipe.id) : false}
        isExcluded={openedRecipe ? state.excludedRecipeIds.includes(openedRecipe.id) : false}
        onToggleFavorite={toggleFavorite}
        onToggleExcludeRecipe={toggleExcludeRecipe}
        onOpenProduct={handleOpenProductFromRecipe}
        onOpenNutrientInfo={(key) => setActiveNutrientKey(key)}
        onClose={() => setOpenedRecipe(null)}
      />

      <TargetsModal
        isOpen={targetsOpen}
        currentTargets={state.dailyTargets}
        onSave={updateDailyTargets}
        onClose={() => setTargetsOpen(false)}
      />

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        state={state}
        onToggleTheme={toggleTheme}
        onToggleFontScale={toggleFontScale}
        onToggleSound={toggleSound}
        onSetWaterGoal={setWaterGoalMl}
        onOpenTargetsModal={() => setTargetsOpen(true)}
        onExportBackupJson={exportBackupJson}
        onImportBackupJson={importBackupJson}
      />

      <NutrientInfoSheet
        nutrientKey={activeNutrientKey}
        dailyTargets={state.dailyTargets}
        onClose={() => setActiveNutrientKey(null)}
      />

      <GoutGuideSheet
        isOpen={goutGuideOpen}
        sashaGoutMode={state.sashaGoutMode}
        onToggleSashaGoutMode={toggleSashaGoutMode}
        onClose={() => setGoutGuideOpen(false)}
      />
    </div>
  );
}

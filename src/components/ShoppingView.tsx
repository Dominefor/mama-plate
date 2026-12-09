import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Plus,
  Share,
  ShoppingBasket,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import { DAYS_ORDER, RECIPES } from '../data/recipes';
import {
  CustomShoppingItem,
  GroceryCategory,
  MealSlotType,
  WeeklyPlan,
} from '../types/nutrition';
import { getCurrentDayKey, roundNeat } from '../utils/formatters';
import {
  AggregatedGroceryItem,
  copyTextToClipboard,
  exportToAppleNotes,
  formatShoppingListForNotes,
} from '../utils/exportNotes';

interface ShoppingViewProps {
  portions: 1 | 2;
  onSetPortions: (p: 1 | 2) => void;
  weeklyPlan: WeeklyPlan;
  daysScope: 4 | 7;
  onSetDaysScope: (scope: 4 | 7) => void;
  checkedKeys: string[];
  onToggleKey: (key: string) => void;
  customItems: CustomShoppingItem[];
  onAddCustomItem: (name: string) => void;
  onToggleCustomItem: (id: string) => void;
  onRemoveCustomItem: (id: string) => void;
  onClearChecked: () => void;
}

const CATEGORY_ORDER: GroceryCategory[] = [
  'Овощи и зелень',
  'Фрукты и ягоды',
  'Молочное и яйца',
  'Мясо и рыба',
  'Крупы и хлеб',
  'Масла, орехи и прочее',
];

const SLOTS: MealSlotType[] = ['breakfast', 'lunch', 'snack', 'dinner'];

export const ShoppingView: React.FC<ShoppingViewProps> = ({
  portions,
  onSetPortions,
  weeklyPlan,
  daysScope,
  onSetDaysScope,
  checkedKeys,
  onToggleKey,
  customItems,
  onAddCustomItem,
  onToggleCustomItem,
  onRemoveCustomItem,
  onClearChecked,
}) => {
  const [newItemText, setNewItemText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Выбираем дни начиная с сегодняшнего (на 4 или на 7 дней)
  const scopedDays = useMemo(() => {
    const startIdx = DAYS_ORDER.findIndex((d) => d.key === getCurrentDayKey());
    const idx = startIdx >= 0 ? startIdx : 0;
    const list = [];
    for (let i = 0; i < daysScope; i++) {
      list.push(DAYS_ORDER[(idx + i) % DAYS_ORDER.length]);
    }
    return list;
  }, [daysScope]);

  // Агрегируем ингредиенты из меню
  const groupedItems = useMemo(() => {
    const map = new Map<string, AggregatedGroceryItem>();

    scopedDays.forEach((day) => {
      const daySlots = weeklyPlan[day.key];
      SLOTS.forEach((slot) => {
        const recipe = RECIPES.find((r) => r.id === daySlots[slot]);
        if (!recipe) return;
        recipe.ingredients.forEach((ing) => {
          const cleanName = ing.name.split('(')[0].trim();
          const key = `${ing.category}__${cleanName}__${ing.unit}`;
          const existing = map.get(key);
          const addedAmount = ing.amount * portions;
          if (existing) {
            existing.amount += addedAmount;
          } else {
            map.set(key, {
              key,
              name: cleanName,
              category: ing.category,
              amount: addedAmount,
              unit: ing.unit,
            });
          }
        });
      });
    });

    const grouped: Partial<Record<GroceryCategory, AggregatedGroceryItem[]>> = {};
    CATEGORY_ORDER.forEach((cat) => {
      const items = Array.from(map.values())
        .filter((i) => i.category === cat)
        .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
      if (items.length > 0) {
        grouped[cat] = items;
      }
    });
    return grouped;
  }, [scopedDays, weeklyPlan, portions]);

  const totalCount =
    Object.values(groupedItems).reduce((sum, arr) => sum + (arr ? arr.length : 0), 0) +
    customItems.length;

  const doneCount =
    Object.values(groupedItems).reduce(
      (sum, arr) => sum + (arr ? arr.filter((i) => checkedKeys.includes(i.key)).length : 0),
      0
    ) + customItems.filter((c) => c.checked).length;

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemText.trim()) return;
    onAddCustomItem(newItemText);
    setNewItemText('');
  };

  const handleExportNotes = async () => {
    const text = formatShoppingListForNotes(
      groupedItems,
      customItems,
      checkedKeys,
      portions,
      daysScope
    );
    const res = await exportToAppleNotes('Список покупок — Тарелка Марины', text);
    if (res === 'copied') {
      setFeedback('Список скопирован — откройте «Заметки» на iPhone и вставьте');
      setTimeout(() => setFeedback(null), 4000);
    }
  };

  const handleCopyOnly = async () => {
    const text = formatShoppingListForNotes(
      groupedItems,
      customItems,
      checkedKeys,
      portions,
      daysScope
    );
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setFeedback('Список покупок скопирован в буфер обмена');
      setTimeout(() => setFeedback(null), 3500);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
            Список покупок
          </h1>
          <p className="text-[#5E584F] dark:text-[#B8B1A6] mt-1">
            Собран автоматически по вашему меню. Купленное можно вычёркивать одним нажатием.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportNotes}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#2F6B4B] hover:bg-[#25573C] text-white px-4 py-2 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Share className="w-4 h-4" />
            В Заметки iPhone
          </button>
          <button
            type="button"
            onClick={handleCopyOnly}
            aria-label="Скопировать список"
            title="Скопировать текстом"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#201E1B] text-[#1F1D1A] dark:text-[#F2EFE9] hover:border-[#2F6B4B] px-3 cursor-pointer"
          >
            <Copy className="w-4 h-4" />
          </button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-2xl bg-[#2F6B4B] text-white px-4 py-3 text-sm font-medium flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Настройки горизонта (4 дня рейса или вся неделя) и порций */}
      <div className="rounded-3xl bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex p-1 rounded-xl bg-[#EFEAE0] dark:bg-[#2A2723]">
            <button
              type="button"
              onClick={() => onSetDaysScope(4)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                daysScope === 4
                  ? 'bg-white dark:bg-[#3A352E] text-[#1F1D1A] dark:text-[#F2EFE9] shadow-xs'
                  : 'text-[#5E584F] dark:text-[#B8B1A6]'
              }`}
            >
              На 4 дня
            </button>
            <button
              type="button"
              onClick={() => onSetDaysScope(7)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                daysScope === 7
                  ? 'bg-white dark:bg-[#3A352E] text-[#1F1D1A] dark:text-[#F2EFE9] shadow-xs'
                  : 'text-[#5E584F] dark:text-[#B8B1A6]'
              }`}
            >
              На всю неделю (7 дн.)
            </button>
          </div>

          <div className="inline-flex p-1 rounded-xl bg-[#EFEAE0] dark:bg-[#2A2723]">
            <button
              type="button"
              onClick={() => onSetPortions(1)}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                portions === 1
                  ? 'bg-white dark:bg-[#3A352E] text-[#1F1D1A] dark:text-[#F2EFE9] shadow-xs'
                  : 'text-[#5E584F] dark:text-[#B8B1A6]'
              }`}
            >
              <User className="w-3.5 h-3.5 text-[#2F6B4B] dark:text-[#6BB68B]" />
              На себя (×1)
            </button>
            <button
              type="button"
              onClick={() => onSetPortions(2)}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                portions === 2
                  ? 'bg-white dark:bg-[#3A352E] text-[#1F1D1A] dark:text-[#F2EFE9] shadow-xs'
                  : 'text-[#5E584F] dark:text-[#B8B1A6]'
              }`}
            >
              <Users className="w-3.5 h-3.5 text-[#B85D38] dark:text-[#E08A63]" />
              На двоих (×2)
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between md:justify-end gap-4 text-sm">
          <span className="text-[#5E584F] dark:text-[#B8B1A6] tabular-nums">
            В корзине: <strong>{doneCount}</strong> из {totalCount}
          </span>
          {doneCount > 0 && (
            <button
              type="button"
              onClick={onClearChecked}
              className="text-sm font-semibold text-[#B85D38] dark:text-[#E08A63] hover:underline cursor-pointer py-1"
            >
              Сбросить отметки
            </button>
          )}
        </div>
      </div>

      {/* Форма добавления своих бытовых мелочей */}
      <form onSubmit={handleAddCustom} className="flex gap-2.5">
        <input
          type="text"
          value={newItemText}
          onChange={(e) => setNewItemText(e.target.value)}
          placeholder="Добавить своё (например: зелёный чай, салфетки)"
          className="flex-1 min-h-[48px] rounded-xl border border-[#D9D1C3] dark:border-[#3A352E] bg-white dark:bg-[#201E1B] px-4 text-[#1F1D1A] dark:text-[#F2EFE9] placeholder:text-[#8A8377] focus:outline-none focus:border-[#2F6B4B]"
        />
        <button
          type="submit"
          className="min-h-[48px] inline-flex items-center gap-1.5 rounded-xl bg-[#1F1D1A] dark:bg-[#3A352E] hover:opacity-90 text-white px-4 font-semibold cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Добавить
        </button>
      </form>

      {/* Свои пункты */}
      {customItems.length > 0 && (
        <div className="rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#201E1B] overflow-hidden">
          <div className="px-4 py-3 bg-[#FAF8F4] dark:bg-[#25221E] border-b border-[#EFEAE0] dark:border-[#33302B] text-sm font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
            Мои дополнительные покупки
          </div>
          <ul className="divide-y divide-[#EFEAE0] dark:divide-[#33302B]">
            {customItems.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-2 px-4 py-2.5">
                <button
                  type="button"
                  onClick={() => onToggleCustomItem(item.id)}
                  className="flex-1 min-h-[44px] flex items-center gap-3 text-left cursor-pointer"
                >
                  <span
                    className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${
                      item.checked
                        ? 'bg-[#2F6B4B] border-[#2F6B4B] text-white'
                        : 'border-[#C9C1B2] dark:border-[#524D45]'
                    }`}
                  >
                    {item.checked && <Check className="w-4 h-4" />}
                  </span>
                  <span
                    className={`font-medium ${
                      item.checked
                        ? 'line-through text-[#8A8377]'
                        : 'text-[#1F1D1A] dark:text-[#F2EFE9]'
                    }`}
                  >
                    {item.name}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveCustomItem(item.id)}
                  aria-label="Удалить пункт"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#8A8377] hover:text-[#B85D38] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Сгруппированные отделы магазина */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
        {CATEGORY_ORDER.map((cat) => {
          const items = groupedItems[cat];
          if (!items || items.length === 0) return null;
          return (
            <div
              key={cat}
              className="rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-white dark:bg-[#201E1B] overflow-hidden"
            >
              <div className="px-4 py-3 bg-[#FAF8F4] dark:bg-[#25221E] border-b border-[#EFEAE0] dark:border-[#33302B] flex items-center justify-between">
                <span className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] flex items-center gap-2">
                  <ShoppingBasket className="w-4 h-4 text-[#2F6B4B] dark:text-[#6BB68B]" />
                  {cat}
                </span>
                <span className="text-xs text-[#5E584F] dark:text-[#B8B1A6] tabular-nums">
                  {items.length} поз.
                </span>
              </div>

              <ul className="divide-y divide-[#EFEAE0] dark:divide-[#33302B]">
                {items.map((item) => {
                  const checked = checkedKeys.includes(item.key);
                  return (
                    <li key={item.key}>
                      <button
                        type="button"
                        onClick={() => onToggleKey(item.key)}
                        className="w-full min-h-[52px] px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#FAF8F4] dark:hover:bg-[#26231F] transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                              checked
                                ? 'bg-[#2F6B4B] border-[#2F6B4B] text-white'
                                : 'border-[#C9C1B2] dark:border-[#524D45] bg-white dark:bg-[#201E1B]'
                            }`}
                          >
                            {checked && <Check className="w-4 h-4" />}
                          </span>
                          <span
                            className={`font-medium truncate ${
                              checked
                                ? 'line-through text-[#8A8377]'
                                : 'text-[#1F1D1A] dark:text-[#F2EFE9]'
                            }`}
                          >
                            {item.name}
                          </span>
                        </div>

                        <span
                          className={`text-sm font-semibold tabular-nums shrink-0 ${
                            checked
                              ? 'text-[#8A8377]'
                              : 'text-[#2F6B4B] dark:text-[#6BB68B]'
                          }`}
                        >
                          {String(roundNeat(item.amount)).replace('.', ',')} {item.unit}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
};

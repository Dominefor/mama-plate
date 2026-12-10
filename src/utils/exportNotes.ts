import { CustomShoppingItem, GroceryCategory, Recipe } from '../types/nutrition';
import { formatIngredientDisplay, formatPortionWord, roundNeat } from './formatters';

export interface AggregatedGroceryItem {
  key: string;
  name: string;
  category: GroceryCategory;
  amount: number;
  unit: 'г' | 'мл' | 'шт';
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

/**
 * На iPhone открывает системное меню «Поделиться», где можно в одно касание выбрать «Заметки».
 * Если на устройстве Share API недоступен — копирует готовый текст в буфер обмена.
 */
export async function exportToAppleNotes(
  title: string,
  text: string
): Promise<'shared' | 'copied' | 'failed'> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text });
      return 'shared';
    } catch (err) {
      // Если пользователь закрыл окно Share вручную — не считаем это ошибкой копирования
      if (err instanceof Error && err.name === 'AbortError') {
        return 'shared';
      }
    }
  }

  const copied = await copyTextToClipboard(text);
  return copied ? 'copied' : 'failed';
}

export function formatShoppingListForNotes(
  grouped: Partial<Record<GroceryCategory, AggregatedGroceryItem[]>>,
  customItems: CustomShoppingItem[],
  checkedKeys: string[],
  portions: 1 | 2,
  daysScope: 4 | 7
): string {
  const lines: string[] = [
    `Список покупок (${daysScope} дн., на ${portions === 1 ? '1 человека' : 'двоих'})`,
    '',
  ];

  const categories = Object.keys(grouped) as GroceryCategory[];
  categories.forEach((cat) => {
    const items = grouped[cat] || [];
    if (items.length === 0) return;
    lines.push(`${cat}:`);
    items.forEach((item) => {
      const done = checkedKeys.includes(item.key) ? '✓' : '○';
      const qty = `${String(roundNeat(item.amount)).replace('.', ',')} ${item.unit}`;
      lines.push(`${done} ${item.name} — ${qty}`);
    });
    lines.push('');
  });

  if (customItems.length > 0) {
    lines.push('Свои пункты:');
    customItems.forEach((c) => {
      const done = c.checked ? '✓' : '○';
      lines.push(`${done} ${c.name}`);
    });
    lines.push('');
  }

  return lines.join('\n').trim();
}

export function formatRecipeForNotes(recipe: Recipe, portions: number): string {
  const totalGrams = Math.round(recipe.servingGrams * portions);
  const lines: string[] = [
    recipe.title,
    `На ${portions} ${formatPortionWord(portions)} (примерно по ${recipe.servingGrams} г, всего ~${totalGrams} г)`,
    `Время: ${recipe.prepMinutes} мин · Белок: ${Math.round(recipe.macros.protein * portions)} г · Клетчатка: ${Math.round(recipe.macros.fiber * portions)} г`,
    '',
    'Ингредиенты:',
  ];

  recipe.ingredients.forEach((ing) => {
    const { exact, household } = formatIngredientDisplay(ing, portions);
    lines.push(`• ${ing.name} — ${exact}${household ? ` (${household})` : ''}`);
  });

  lines.push('');
  lines.push('Приготовление:');
  recipe.steps.forEach((step, idx) => {
    lines.push(`${idx + 1}. ${step}`);
  });

  lines.push('');
  lines.push(`Совет: ${recipe.nutritionNote}`);
  return lines.join('\n');
}

export function formatFavoritesForNotes(recipes: Recipe[], portions: number): string {
  if (recipes.length === 0) {
    return 'Папка «Любимые рецепты» пока пуста.';
  }
  const lines: string[] = [
    `Любимые рецепты Марины (расчёт на ${portions} ${formatPortionWord(portions)})`,
    '====================================',
    '',
  ];
  recipes.forEach((r, idx) => {
    lines.push(`${idx + 1}. ${r.title} (${r.prepMinutes} мин, ~${r.servingGrams} г/порция)`);
    lines.push(`   ${r.shortBenefit}`);
    r.ingredients.forEach((ing) => {
      const { exact, household } = formatIngredientDisplay(ing, portions);
      lines.push(`   - ${ing.name}: ${exact}${household ? ` (${household})` : ''}`);
    });
    lines.push('');
  });
  return lines.join('\n').trim();
}

const BACKUP_START_MARKER = '---TARELKA_BACKUP_START---';
const BACKUP_END_MARKER = '---TARELKA_BACKUP_END---';

export async function exportBackupToFiles(
  json: string,
  filename: string
): Promise<'shared' | 'downloaded'> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const file = new File([json], filename, { type: 'application/json' });
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'Резервная копия — Тарелка Марины',
          files: [file],
        });
        return 'shared';
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'shared';
      }
    }
  }

  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  return 'downloaded';
}

export function formatBackupForAppleNotes(
  json: string,
  summary: {
    dateLabel: string;
    favoritesCount: number;
    waistCount: number;
    daysTracked: number;
  }
): string {
  return [
    `Резервная копия «Тарелка Марины» от ${summary.dateLabel}`,
    `Сохранено: ${summary.daysTracked} дн. записей, ${summary.waistCount} замеров талии, ${summary.favoritesCount} любимых рецептов.`,
    'Чтобы восстановить данные на новом телефоне, скопируйте всю эту заметку и вставьте в «Настройки → Восстановить из Заметок».',
    '',
    BACKUP_START_MARKER,
    json,
    BACKUP_END_MARKER,
  ].join('\n');
}

export function extractBackupJsonFromText(rawText: string): string {
  const trimmed = rawText.trim();
  const startIdx = trimmed.indexOf(BACKUP_START_MARKER);
  const endIdx = trimmed.indexOf(BACKUP_END_MARKER);
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    return trimmed.slice(startIdx + BACKUP_START_MARKER.length, endIdx).trim();
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

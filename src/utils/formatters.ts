import { DayOfWeekKey, HouseholdMeasure, IngredientItem, Recipe } from '../types/nutrition';

export function pluralizeRu(n: number, forms: [string, string, string]): string {
  // Для дробных чисел в русском языке обычно используется форма родительного падежа ед. ч. (forms[1]), например: "1,5 ст. ложки"
  if (!Number.isInteger(n)) {
    return forms[1];
  }
  const abs = Math.abs(n) % 100;
  const n1 = abs % 10;
  if (abs > 10 && abs < 20) return forms[2];
  if (n1 > 1 && n1 < 5) return forms[1];
  if (n1 === 1) return forms[0];
  return forms[2];
}

export function roundNeat(value: number): number {
  if (value >= 20) return Math.round(value);
  if (value >= 5) return Math.round(value * 2) / 2;
  return Math.round(value * 4) / 4;
}

export function formatNumRu(value: number): string {
  const rounded = roundNeat(value);
  return String(rounded).replace('.', ',');
}

export function formatHousehold(measure: HouseholdMeasure, portions: number): string {
  const scaled = roundNeat(measure.amount * portions);
  const numStr = String(scaled).replace('.', ',');
  const word = pluralizeRu(scaled, measure.forms);
  const suffix = measure.note ? ` (${measure.note})` : '';
  return `≈ ${numStr} ${word}${suffix}`;
}

export function formatIngredientDisplay(item: IngredientItem, portions: number): {
  exact: string;
  household: string | null;
} {
  const scaledAmount = roundNeat(item.amount * portions);
  const exact = `${String(scaledAmount).replace('.', ',')} ${item.unit}`;
  const household = item.household ? formatHousehold(item.household, portions) : null;
  return { exact, household };
}

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentDayKey(): DayOfWeekKey {
  const map: DayOfWeekKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  return map[new Date().getDay()];
}

export function getTimeGreeting(date: Date = new Date()): string {
  const h = date.getHours();
  if (h >= 5 && h < 12) return 'Доброе утро, мама!';
  if (h >= 12 && h < 17) return 'Добрый день, мама!';
  if (h >= 17 && h < 23) return 'Добрый вечер, мама!';
  return 'Доброй ночи, мама!';
}

export function formatPortionWord(n: number): string {
  return pluralizeRu(n, ['порция', 'порции', 'порций']);
}

export function sumRecipeWeight(recipe: Recipe, portions: number): number {
  return Math.round(recipe.servingGrams * portions);
}

export function getDateKeyDaysAgo(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatDateRuShort(dateKey: string): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateKey;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  const months = [
    'янв',
    'фев',
    'мар',
    'апр',
    'мая',
    'июн',
    'июл',
    'авг',
    'сен',
    'окт',
    'ноя',
    'дек',
  ];
  return `${d.getDate()} ${months[d.getMonth()]}`;
}

export function getShortWeekdayRu(dateKey: string): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return '';
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  const map = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  return map[d.getDay()];
}

export function formatSecondsClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Извлекает длительность в минутах из текста шага рецепта (например: "12–15 минут" -> 14, "8 мин" -> 8).
 */
export function extractStepTimerMinutes(stepText: string): number | null {
  const rangeMatch = stepText.match(/(\d{1,2})\s*[–—-]\s*(\d{1,2})\s*(?:мин|минут)/i);
  if (rangeMatch) {
    const a = Number(rangeMatch[1]);
    const b = Number(rangeMatch[2]);
    if (a > 0 && b >= a && b <= 90) {
      return Math.round((a + b) / 2);
    }
  }
  const singleMatch = stepText.match(/(\d{1,2})\s*(?:мин|минут)/i);
  if (singleMatch) {
    const mins = Number(singleMatch[1]);
    if (mins >= 1 && mins <= 90) {
      return mins;
    }
  }
  return null;
}

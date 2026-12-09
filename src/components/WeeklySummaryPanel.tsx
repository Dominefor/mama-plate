import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Heart,
  Minus,
  Plus,
  Ruler,
  Trash2,
} from 'lucide-react';
import {
  DailyProgress,
  WaistEntry,
  WaistFeeling,
} from '../types/nutrition';
import {
  formatDateRuShort,
  getDateKeyDaysAgo,
  getShortWeekdayRu,
} from '../utils/formatters';

interface WeeklySummaryPanelProps {
  dailyProgressByDate: Record<string, DailyProgress>;
  waterGoalMl: number;
  waistHistory: WaistEntry[];
  onAddWaistEntry: (cm: number, feeling: WaistFeeling, note?: string) => void;
  onRemoveWaistEntry: (id: string) => void;
}

const FEELING_OPTIONS: { id: WaistFeeling; label: string }[] = [
  { id: 'looser', label: 'Одежда свободнее' },
  { id: 'same', label: 'Как обычно' },
  { id: 'tighter', label: 'Плотнее (может, вода)' },
];

const FEELING_LABELS: Record<WaistFeeling, string> = {
  looser: 'Свободнее в поясе',
  same: 'Спокойно, как обычно',
  tighter: 'Чуть плотнее',
};

export const WeeklySummaryPanel: React.FC<WeeklySummaryPanelProps> = ({
  dailyProgressByDate,
  waterGoalMl,
  waistHistory,
  onAddWaistEntry,
  onRemoveWaistEntry,
}) => {
  const latestWaist = waistHistory.length > 0 ? waistHistory[waistHistory.length - 1] : null;
  const previousWaist = waistHistory.length > 1 ? waistHistory[waistHistory.length - 2] : null;

  const [cmInput, setCmInput] = useState<number>(latestWaist ? latestWaist.cm : 86);
  const [feeling, setFeeling] = useState<WaistFeeling>('same');
  const [note, setNote] = useState('');
  const [guideOpen, setGuideOpen] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const last7Days = useMemo(() => {
    const keys: string[] = [];
    for (let i = 6; i >= 0; i--) {
      keys.push(getDateKeyDaysAgo(i));
    }
    return keys.map((dateKey) => {
      const day = dailyProgressByDate[dateKey];
      const waterDone = (day?.waterMl || 0) >= waterGoalMl;
      const veggiesDone = Boolean(day?.plateChecks.veggiesTwice);
      const proteinDone = Boolean(day?.plateChecks.proteinEnough);
      const moveDone = Boolean(day?.plateChecks.gentleWalk || day?.warmupDone);
      return {
        dateKey,
        shortDay: getShortWeekdayRu(dateKey),
        shortDate: formatDateRuShort(dateKey),
        waterDone,
        veggiesDone,
        proteinDone,
        moveDone,
      };
    });
  }, [dailyProgressByDate, waterGoalMl]);

  const weeklyTotals = useMemo(() => {
    return last7Days.reduce(
      (acc, d) => ({
        water: acc.water + (d.waterDone ? 1 : 0),
        veggies: acc.veggies + (d.veggiesDone ? 1 : 0),
        protein: acc.protein + (d.proteinDone ? 1 : 0),
        move: acc.move + (d.moveDone ? 1 : 0),
      }),
      { water: 0, veggies: 0, protein: 0, move: 0 }
    );
  }, [last7Days]);

  const deltaCm =
    latestWaist && previousWaist
      ? Math.round((latestWaist.cm - previousWaist.cm) * 10) / 10
      : null;

  const handleSaveWaist = (e: React.FormEvent) => {
    e.preventDefault();
    onAddWaistEntry(cmInput, feeling, note);
    setNote('');
    setSavedToast(
      feeling === 'looser'
        ? 'Записано! Так радостно, когда одежда сидит свободнее.'
        : 'Замер сохранён. Спокойное наблюдение раз в неделю работает лучше любых диет.'
    );
    setTimeout(() => setSavedToast(null), 4500);
  };

  return (
    <div className="space-y-6">
      {/* Карточка замера талии раз в неделю */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 rounded-3xl bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#F1F6F2] dark:bg-[#1E2B22] flex items-center justify-center text-[#2F6B4B] dark:text-[#6BB68B] shrink-0">
                <Ruler className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                  Обхват талии раз в неделю
                </h2>
                <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6]">
                  Самый точный и спокойный ориентир для животика
                </p>
              </div>
            </div>
          </div>

          {latestWaist ? (
            <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#25221E] border border-[#EFEAE0] dark:border-[#33302B] p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs text-[#5E584F] dark:text-[#B8B1A6]">
                  Последний замер · {formatDateRuShort(latestWaist.date)} · {FEELING_LABELS[latestWaist.feeling]}
                </div>
                <div className="text-3xl font-bold text-[#1F1D1A] dark:text-[#F2EFE9] tabular-nums mt-0.5">
                  {String(latestWaist.cm).replace('.', ',')} см
                </div>
              </div>
              {deltaCm !== null && (
                <div className="text-sm font-semibold text-[#2F6B4B] dark:text-[#6BB68B] tabular-nums">
                  {deltaCm < 0
                    ? `${String(deltaCm).replace('.', ',')} см с прошлого раза`
                    : deltaCm === 0
                    ? 'Ровно, без прибавки'
                    : `+${String(deltaCm).replace('.', ',')} см (бывает от воды)`}
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#25221E] border border-[#EFEAE0] dark:border-[#33302B] p-4 text-sm text-[#5E584F] dark:text-[#B8B1A6]">
              Пока нет ни одного замера. Запишите первую цифру утром натощак — без спешки и строгих оценок.
            </div>
          )}

          {/* Форма добавления замера */}
          <form onSubmit={handleSaveWaist} className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                Новый замер (см):
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCmInput((v) => Math.max(50, Math.round((v - 0.5) * 10) / 10))}
                  aria-label="Уменьшить на 0.5 см"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#D9D1C3] dark:border-[#3A352E] bg-[#FAF8F4] dark:bg-[#26231F] cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  step="0.5"
                  min={50}
                  max={160}
                  value={cmInput}
                  onChange={(e) => setCmInput(Number(e.target.value) || 85)}
                  className="w-24 min-h-[44px] text-center rounded-xl border border-[#D9D1C3] dark:border-[#3A352E] bg-white dark:bg-[#1D1B18] text-lg font-bold tabular-nums text-[#1F1D1A] dark:text-[#F2EFE9] focus:outline-none focus:border-[#2F6B4B]"
                />
                <button
                  type="button"
                  onClick={() => setCmInput((v) => Math.min(160, Math.round((v + 0.5) * 10) / 10))}
                  aria-label="Увеличить на 0.5 см"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#D9D1C3] dark:border-[#3A352E] bg-[#FAF8F4] dark:bg-[#26231F] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold text-[#5E584F] dark:text-[#B8B1A6]">
                Как ощущается одежда сегодня:
              </span>
              <div className="flex flex-wrap gap-2">
                {FEELING_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFeeling(opt.id)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      feeling === opt.id
                        ? 'bg-[#2F6B4B] text-white'
                        : 'bg-[#FAF8F4] dark:bg-[#26231F] border border-[#E6E0D4] dark:border-[#33302B] text-[#4A453D] dark:text-[#D1CBBF]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Короткая заметка (необязательно, например: после отъезда мужа)"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D9D1C3] dark:border-[#3A352E] bg-[#FAF8F4] dark:bg-[#1D1B18] text-sm text-[#1F1D1A] dark:text-[#F2EFE9] placeholder:text-[#8A8377] focus:outline-none focus:border-[#2F6B4B]"
            />

            <button
              type="submit"
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#2F6B4B] hover:bg-[#25573C] text-white font-semibold px-4 py-2.5 transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Записать замер талии
            </button>

            {savedToast && (
              <div className="rounded-xl bg-[#EBF5EE] dark:bg-[#1E2E23] border border-[#2F6B4B]/40 px-4 py-3 text-sm font-medium text-[#234E36] dark:text-[#9CE0B8]">
                {savedToast}
              </div>
            )}
          </form>

          {/* Как правильно измерять */}
          <div className="pt-2 border-t border-[#EFEAE0] dark:border-[#33302B]">
            <button
              type="button"
              onClick={() => setGuideOpen((v) => !v)}
              className="w-full min-h-[40px] flex items-center justify-between text-sm font-semibold text-[#2F6B4B] dark:text-[#6BB68B] cursor-pointer"
            >
              <span>Как правильно измерять талию (1 раз в неделю)</span>
              {guideOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {guideOpen && (
              <ul className="mt-2 space-y-1.5 text-sm text-[#5E584F] dark:text-[#B8B1A6] leading-relaxed">
                <li>1. Измеряйте утром натощак в один и тот же день недели (например, в воскресенье).</li>
                <li>2. Проведите ленту горизонтально на уровне пупка или на 1–2 см выше, не затягивая кожу.</li>
                <li>3. Сделайте спокойный выдох и не втягивайте живот — так цифра будет честной от недели к неделе.</li>
              </ul>
            )}
          </div>
        </div>

        {/* Правая колонка: Привычки за 7 дней + история замеров */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-3xl bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                Спокойные привычки за 7 дней
              </h2>
              <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6] mt-0.5">
                Даже 3–4 хороших дня в неделю уже не дают животику расти.
              </p>
            </div>

            {/* Компактные итоги */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
              {[
                { label: 'Вода', val: weeklyTotals.water },
                { label: 'Овощи ×2', val: weeklyTotals.veggies },
                { label: 'Белок', val: weeklyTotals.protein },
                { label: 'Движение', val: weeklyTotals.move },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl bg-[#FAF8F4] dark:bg-[#25221E] border border-[#EFEAE0] dark:border-[#33302B] p-3"
                >
                  <div className="text-xs text-[#5E584F] dark:text-[#B8B1A6]">{stat.label}</div>
                  <div className="text-lg font-bold text-[#2F6B4B] dark:text-[#6BB68B] tabular-nums mt-0.5">
                    {stat.val} / 7
                  </div>
                </div>
              ))}
            </div>

            {/* Таблица по дням */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[#EFEAE0] dark:border-[#33302B] text-xs text-[#5E584F] dark:text-[#B8B1A6]">
                    <th className="py-2 text-left font-medium">Привычка</th>
                    {last7Days.map((d) => (
                      <th key={d.dateKey} className="py-2 text-center font-medium px-1">
                        <div>{d.shortDay}</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAE0] dark:divide-[#33302B]">
                  {[
                    { key: 'waterDone' as const, label: 'Норма воды' },
                    { key: 'veggiesDone' as const, label: 'Овощи 2 раза' },
                    { key: 'proteinDone' as const, label: 'Белок утром/днём' },
                    { key: 'moveDone' as const, label: 'Прогулка / разминка' },
                  ].map((row) => (
                    <tr key={row.key}>
                      <td className="py-3 pr-2 font-medium text-[#1F1D1A] dark:text-[#F2EFE9]">
                        {row.label}
                      </td>
                      {last7Days.map((d) => {
                        const done = d[row.key];
                        return (
                          <td key={d.dateKey} className="py-3 text-center px-1">
                            <span
                              className={`inline-flex w-7 h-7 rounded-lg items-center justify-center ${
                                done
                                  ? 'bg-[#2F6B4B] text-white'
                                  : 'bg-[#FAF8F4] dark:bg-[#26231F] border border-[#E6E0D4] dark:border-[#33302B] text-transparent'
                              }`}
                              aria-label={done ? 'Выполнено' : 'Не отмечено'}
                            >
                              <Check className="w-4 h-4" />
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-2xl bg-[#FDF5F1] dark:bg-[#2B201B] border border-[#ECD3C6] dark:border-[#4D3428] px-4 py-3 flex items-center gap-2.5 text-sm text-[#7A3519] dark:text-[#F0B499]">
              <Heart className="w-4 h-4 text-[#B85D38] dark:text-[#E08A63] fill-current shrink-0" />
              <span>
                Мама, здесь нет «двоек» и красных крестиков — важен спокойный ритм на месяцы вперёд.
              </span>
            </div>
          </div>

          {/* История замеров талии */}
          {waistHistory.length > 0 && (
            <div className="rounded-3xl bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] p-5 sm:p-6 space-y-3">
              <h3 className="text-lg font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                Дневник замеров
              </h3>
              <ul className="divide-y divide-[#EFEAE0] dark:divide-[#33302B]">
                {[...waistHistory].reverse().map((item) => (
                  <li
                    key={item.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] tabular-nums">
                        {formatDateRuShort(item.date)} — {String(item.cm).replace('.', ',')} см
                      </div>
                      <div className="text-xs sm:text-sm text-[#5E584F] dark:text-[#B8B1A6]">
                        {FEELING_LABELS[item.feeling]}
                        {item.note ? ` · ${item.note}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveWaistEntry(item.id)}
                      aria-label="Удалить замер"
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#8A8377] hover:text-[#B85D38] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

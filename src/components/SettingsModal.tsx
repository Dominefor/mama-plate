import React, { useRef, useState } from 'react';
import {
  Bell,
  Check,
  Download,
  FileText,
  FolderDown,
  Moon,
  RefreshCw,
  Share,
  SlidersHorizontal,
  Sun,
  Type,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { RECIPES } from '../data/recipes';
import { UpdateCheckStatus } from '../hooks/usePWAUpdate';
import { UserState } from '../types/nutrition';
import {
  exportBackupToFiles,
  exportToAppleNotes,
  formatBackupForAppleNotes,
  formatFavoritesForNotes,
} from '../utils/exportNotes';
import { playWaterGoalChime } from '../utils/sound';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: UserState;
  pwaUpdate: {
    needRefresh: boolean;
    isChecking: boolean;
    isApplying: boolean;
    checkStatus: UpdateCheckStatus;
    buildDateFormatted: string;
    checkForUpdate: () => Promise<void>;
    applyUpdate: () => Promise<void>;
  };
  onToggleTheme: () => void;
  onToggleFontScale: () => void;
  onToggleSound: () => void;
  onSetWaterGoal: (ml: number) => void;
  onOpenTargetsModal: () => void;
  onExportBackupJson: () => string;
  onImportBackupJson: (json: string) => boolean;
  isBackupDue: boolean;
  onSetBackupReminderDays: (days: 0 | 14 | 30) => void;
  onMarkBackupCompleted: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  state,
  pwaUpdate,
  onToggleTheme,
  onToggleFontScale,
  onToggleSound,
  onSetWaterGoal,
  onOpenTargetsModal,
  onExportBackupJson,
  onImportBackupJson,
  isBackupDue,
  onSetBackupReminderDays,
  onMarkBackupCompleted,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [showPasteRestore, setShowPasteRestore] = useState(false);
  const [pasteText, setPasteText] = useState('');

  if (!isOpen) return null;

  const showTempStatus = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => setStatusMessage(null), 4000);
  };

  const handleSaveBackupToFiles = async () => {
    const json = onExportBackupJson();
    const filename = `tarelka-mariny-${new Date().toISOString().slice(0, 10)}.json`;
    const res = await exportBackupToFiles(json, filename);
    onMarkBackupCompleted();
    showTempStatus(
      res === 'shared'
        ? 'Окно iPhone открыто — выберите «Сохранить в Файлы»'
        : 'Файл резервной копии сохранён'
    );
  };

  const handleExportBackupToNotes = async () => {
    const json = onExportBackupJson();
    const dateLabel = new Date().toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const text = formatBackupForAppleNotes(json, {
      dateLabel,
      favoritesCount: state.favoriteRecipeIds.length,
      waistCount: state.waistHistory.length,
      daysTracked: Object.keys(state.dailyProgressByDate).length,
    });
    const res = await exportToAppleNotes(`Резервная копия — Тарелка Марины (${dateLabel})`, text);
    onMarkBackupCompleted();
    if (res === 'copied') {
      showTempStatus('Копия скопирована — вставьте в новую заметку в «Заметках»');
    } else if (res === 'shared') {
      showTempStatus('Выберите «Заметки», чтобы сохранить резервную копию');
    }
  };

  const handleExportFavoritesToNotes = async () => {
    const favRecipes = RECIPES.filter((r) => state.favoriteRecipeIds.includes(r.id));
    const text = formatFavoritesForNotes(favRecipes, state.portions);
    const res = await exportToAppleNotes('Любимые рецепты — Тарелка Марины', text);
    if (res === 'copied') {
      showTempStatus('Любимые рецепты скопированы — вставьте в «Заметки» на iPhone');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportBackupJson(String(reader.result || ''));
      showTempStatus(
        ok ? 'Настройки, меню и записи восстановлены' : 'Не удалось прочитать файл копии'
      );
    };
    reader.readAsText(file);
  };

  const handleRestoreFromNotesText = () => {
    if (!pasteText.trim()) return;
    const ok = onImportBackupJson(pasteText);
    if (ok) {
      setPasteText('');
      setShowPasteRestore(false);
      showTempStatus('Данные успешно восстановлены из текста заметки');
    } else {
      showTempStatus('Не получилось распознать копию — проверьте, что вставили весь текст заметки');
    }
  };

  const reminderDays = state.backupReminderDays ?? 30;
  const lastBackupLabel = state.lastBackupDate
    ? new Date(`${state.lastBackupDate}T00:00:00`).toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/55 backdrop-blur-xs p-0 md:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Профиль и настройки приложения"
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl md:rounded-3xl bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 sm:px-6 py-4 border-b border-[#EFEAE0] dark:border-[#33302B] flex items-center justify-between">
          <h2 className="text-xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
            Профиль и настройки
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть настройки"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5E584F] dark:text-[#B8B1A6] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 sm:px-6 py-5 space-y-5 pb-safe">
          {statusMessage && (
            <div className="rounded-xl bg-[#2F6B4B] text-white px-4 py-3 text-sm font-medium flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {/* Цель по калориям и КБЖУ */}
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#DCE6DC] dark:border-[#2E3F34] bg-[#F1F6F2] dark:bg-[#1E2B22] p-4">
            <div className="flex items-center gap-3">
              <SlidersHorizontal className="w-5 h-5 text-[#2F6B4B] dark:text-[#6BB68B] shrink-0" />
              <div>
                <div className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                  Цель дня: {state.dailyTargets.kcal} ккал
                </div>
                <div className="text-xs sm:text-sm text-[#3A4A40] dark:text-[#CFE0D5] tabular-nums">
                  Белок {state.dailyTargets.protein} г · Клетчатка {state.dailyTargets.fiber} г
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenTargetsModal();
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#2F6B4B] text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              Изменить
            </button>
          </div>

          {/* Тема и размер шрифта */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-[#FAF8F4] dark:bg-[#25221E] p-4">
              <div className="flex items-center gap-3">
                {state.theme === 'dark' ? (
                  <Moon className="w-5 h-5 text-[#E08A63]" />
                ) : (
                  <Sun className="w-5 h-5 text-[#B85D38]" />
                )}
                <div>
                  <div className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                    Оформление экрана
                  </div>
                  <div className="text-xs sm:text-sm text-[#5E584F] dark:text-[#B8B1A6]">
                    {state.theme === 'dark' ? 'Тёмная тема для вечера' : 'Светлая дневная тема'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleTheme}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-[#322E28] border border-[#D9D1C3] dark:border-[#44403A] text-sm font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] cursor-pointer whitespace-nowrap"
              >
                {state.theme === 'dark' ? 'Включить светлую' : 'Включить тёмную'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-[#FAF8F4] dark:bg-[#25221E] p-4">
              <div className="flex items-center gap-3">
                <Type className="w-5 h-5 text-[#2F6B4B] dark:text-[#6BB68B]" />
                <div>
                  <div className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                    Размер букв
                  </div>
                  <div className="text-xs sm:text-sm text-[#5E584F] dark:text-[#B8B1A6]">
                    {state.fontScale === 'large' ? 'Очень крупный шрифт' : 'Обычный комфортный'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleFontScale}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-[#322E28] border border-[#D9D1C3] dark:border-[#44403A] text-sm font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] cursor-pointer whitespace-nowrap"
              >
                {state.fontScale === 'large' ? 'Сделать обычным' : 'Увеличить'}
              </button>
            </div>
          </div>

          {/* Вода и звук */}
          <div className="rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-[#FAF8F4] dark:bg-[#25221E] p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Volume2 className="w-5 h-5 text-[#2B6B84] dark:text-[#7AC2DE]" />
                <div>
                  <div className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                    Цель по воде и звук
                  </div>
                  <div className="text-xs sm:text-sm text-[#5E584F] dark:text-[#B8B1A6]">
                    Приятный перезвон при достижении дневной нормы
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleSound}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-sm font-semibold cursor-pointer ${
                  state.soundEnabled
                    ? 'bg-[#2F6B4B] text-white'
                    : 'bg-white dark:bg-[#322E28] border border-[#D9D1C3] dark:border-[#44403A] text-[#5E584F]'
                }`}
              >
                {state.soundEnabled ? 'Звук вкл' : 'Выкл'}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex gap-1.5">
                {[1500, 1750, 2000].map((ml) => (
                  <button
                    key={ml}
                    type="button"
                    onClick={() => onSetWaterGoal(ml)}
                    className={`min-h-[40px] px-3 rounded-xl text-sm font-semibold tabular-nums cursor-pointer ${
                      state.waterGoalMl === ml
                        ? 'bg-[#2B6B84] text-white'
                        : 'bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] text-[#4A453D] dark:text-[#D1CBBF]'
                    }`}
                  >
                    {ml} мл
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => playWaterGoalChime()}
                className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-[#2B6B84] dark:text-[#7AC2DE] hover:underline cursor-pointer"
              >
                Проверить звук
              </button>
            </div>
          </div>

          <PWAInstallButton />

          {/* Версия и проверка обновлений */}
          <div
            className={`rounded-2xl border p-4 space-y-3 ${
              pwaUpdate.needRefresh
                ? 'border-[#2F6B4B] bg-[#EBF5EE] dark:bg-[#1E2E23] dark:border-[#5DA67E]'
                : 'border-[#E6E0D4] dark:border-[#33302B] bg-[#FAF8F4] dark:bg-[#25221E]'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                  {pwaUpdate.needRefresh
                    ? 'Доступно обновление приложения'
                    : 'Обновление приложения'}
                </div>
                <div className="text-xs sm:text-sm text-[#5E584F] dark:text-[#B8B1A6] tabular-nums mt-0.5">
                  Текущая версия от {pwaUpdate.buildDateFormatted}
                </div>
              </div>

              {pwaUpdate.needRefresh ? (
                <button
                  type="button"
                  onClick={pwaUpdate.applyUpdate}
                  disabled={pwaUpdate.isApplying}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#2F6B4B] hover:bg-[#25573C] disabled:opacity-60 text-white px-4 py-2 text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RefreshCw className={`w-4 h-4 ${pwaUpdate.isApplying ? 'animate-spin' : ''}`} />
                  {pwaUpdate.isApplying ? 'Обновляем…' : 'Обновить сейчас'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={pwaUpdate.checkForUpdate}
                  disabled={pwaUpdate.isChecking}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#D9D1C3] dark:border-[#44403A] bg-white dark:bg-[#201E1B] hover:border-[#2F6B4B] disabled:opacity-60 px-4 py-2 text-sm font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RefreshCw className={`w-4 h-4 ${pwaUpdate.isChecking ? 'animate-spin' : ''}`} />
                  {pwaUpdate.isChecking ? 'Проверяем…' : 'Проверить обновление'}
                </button>
              )}
            </div>

            {pwaUpdate.checkStatus === 'latest' && !pwaUpdate.needRefresh && (
              <p className="text-xs sm:text-sm font-medium text-[#2F6B4B] dark:text-[#7AC89D] flex items-center gap-1.5">
                <Check className="w-4 h-4 shrink-0" />
                Установлена самая свежая версия.
              </p>
            )}
            {pwaUpdate.checkStatus === 'offline' && (
              <p className="text-xs sm:text-sm font-medium text-[#B85D38] dark:text-[#E08A63]">
                Сейчас нет интернета — проверить обновление можно при подключении к сети.
              </p>
            )}
            {pwaUpdate.checkStatus === 'unsupported' && (
              <p className="text-xs sm:text-sm text-[#5E584F] dark:text-[#B8B1A6]">
                В этом окне обновления подтягиваются при обычном обновлении страницы.
              </p>
            )}

            <p className="text-xs text-[#5E584F] dark:text-[#B8B1A6]">
              Удалять иконку с экрана телефона не нужно — при обновлении все записи, меню и любимые рецепты сохраняются.
            </p>
          </div>

          {/* Резервная копия в Файлы, в Заметки iPhone и напоминания */}
          <div
            className={`rounded-2xl border p-4 space-y-4 ${
              isBackupDue
                ? 'border-[#B85D38] bg-[#FDF5F1] dark:bg-[#2B201B] dark:border-[#E08A63]'
                : 'border-[#E6E0D4] dark:border-[#33302B] bg-[#FAF8F4] dark:bg-[#25221E]'
            }`}
          >
            <div>
              <div className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                Резервная копия данных (Файлы или Заметки)
              </div>
              <p className="text-xs sm:text-sm text-[#5E584F] dark:text-[#B8B1A6] mt-0.5">
                {lastBackupLabel
                  ? `Последняя копия сохранена: ${lastBackupLabel}.`
                  : 'Копия ещё не сохранялась.'}{' '}
                Удобнее всего выбрать «В Файлы» (iCloud), либо сохранить текстом в «Заметки iPhone».
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleSaveBackupToFiles}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#2F6B4B] hover:bg-[#25573C] text-white px-4 py-2 text-sm font-semibold cursor-pointer"
              >
                <FolderDown className="w-4 h-4" />
                Копия в Файлы
              </button>
              <button
                type="button"
                onClick={handleExportBackupToNotes}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#2F6B4B] text-[#2F6B4B] dark:border-[#6BB68B] dark:text-[#6BB68B] bg-white dark:bg-[#201E1B] hover:bg-[#F1F6F2] dark:hover:bg-[#1E2B22] px-4 py-2 text-sm font-semibold cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                Копия в Заметки
              </button>
            </div>

            {/* Напоминание о резервной копии */}
            <div className="pt-2 border-t border-[#E6E0D4]/80 dark:border-[#3A352E] space-y-2">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                <Bell className="w-4 h-4 text-[#B85D38] dark:text-[#E08A63]" />
                Напоминать о резервной копии
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { value: 14 as const, label: 'Раз в 2 недели' },
                    { value: 30 as const, label: 'Раз в месяц' },
                    { value: 0 as const, label: 'Не напоминать' },
                  ]
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onSetBackupReminderDays(opt.value)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
                      reminderDays === opt.value
                        ? 'bg-[#2F6B4B] text-white'
                        : 'bg-white dark:bg-[#201E1B] border border-[#D9D1C3] dark:border-[#44403A] text-[#4A453D] dark:text-[#D1CBBF]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Восстановление и любимые рецепты */}
            <div className="pt-2 border-t border-[#E6E0D4]/80 dark:border-[#3A352E] space-y-2.5">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D9D1C3] dark:border-[#44403A] bg-white dark:bg-[#201E1B] px-3 py-2 text-xs sm:text-sm font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  Восстановить из Файлов
                </button>
                <button
                  type="button"
                  onClick={() => setShowPasteRestore((v) => !v)}
                  className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D9D1C3] dark:border-[#44403A] bg-white dark:bg-[#201E1B] px-3 py-2 text-xs sm:text-sm font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Из текста Заметок
                </button>
                <button
                  type="button"
                  onClick={handleExportFavoritesToNotes}
                  className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D9D1C3] dark:border-[#44403A] bg-white dark:bg-[#201E1B] px-3 py-2 text-xs sm:text-sm font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] cursor-pointer"
                >
                  <Share className="w-4 h-4 text-[#2F6B4B] dark:text-[#6BB68B]" />
                  Любимые рецепты в Заметки
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              {showPasteRestore && (
                <div className="space-y-2 pt-1">
                  <textarea
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                    rows={3}
                    placeholder="Вставьте сюда скопированную заметку с резервной копией..."
                    className="w-full rounded-xl border border-[#D9D1C3] dark:border-[#44403A] bg-white dark:bg-[#201E1B] px-3 py-2 text-xs sm:text-sm text-[#1F1D1A] dark:text-[#F2EFE9]"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowPasteRestore(false);
                        setPasteText('');
                      }}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold text-[#5E584F] dark:text-[#B8B1A6] cursor-pointer"
                    >
                      Отмена
                    </button>
                    <button
                      type="button"
                      onClick={handleRestoreFromNotesText}
                      disabled={!pasteText.trim()}
                      className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#2F6B4B] disabled:opacity-40 text-white text-xs sm:text-sm font-semibold cursor-pointer"
                    >
                      Восстановить
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

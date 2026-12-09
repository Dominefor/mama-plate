import React, { useRef, useState } from 'react';
import {
  Check,
  Download,
  Moon,
  Share,
  SlidersHorizontal,
  Sun,
  Type,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { RECIPES } from '../data/recipes';
import { UserState } from '../types/nutrition';
import { exportToAppleNotes, formatFavoritesForNotes } from '../utils/exportNotes';
import { playWaterGoalChime } from '../utils/sound';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: UserState;
  onToggleTheme: () => void;
  onToggleFontScale: () => void;
  onToggleSound: () => void;
  onSetWaterGoal: (ml: number) => void;
  onOpenTargetsModal: () => void;
  onExportBackupJson: () => string;
  onImportBackupJson: (json: string) => boolean;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  state,
  onToggleTheme,
  onToggleFontScale,
  onToggleSound,
  onSetWaterGoal,
  onOpenTargetsModal,
  onExportBackupJson,
  onImportBackupJson,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleDownloadBackup = () => {
    const json = onExportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tarelka-mariny-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage('Файл резервной копии сохранён');
    setTimeout(() => setStatusMessage(null), 3500);
  };

  const handleExportFavoritesToNotes = async () => {
    const favRecipes = RECIPES.filter((r) => state.favoriteRecipeIds.includes(r.id));
    const text = formatFavoritesForNotes(favRecipes, state.portions);
    const res = await exportToAppleNotes('Любимые рецепты — Тарелка Марины', text);
    if (res === 'copied') {
      setStatusMessage('Любимые рецепты скопированы — вставьте в «Заметки» на iPhone');
      setTimeout(() => setStatusMessage(null), 4000);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportBackupJson(String(reader.result || ''));
      setStatusMessage(
        ok ? 'Настройки и любимые рецепты восстановлены' : 'Не удалось прочитать файл копии'
      );
      setTimeout(() => setStatusMessage(null), 4000);
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/55 backdrop-blur-xs p-0 md:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Настройки приложения"
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl md:rounded-3xl bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 sm:px-6 py-4 border-b border-[#EFEAE0] dark:border-[#33302B] flex items-center justify-between">
          <h2 className="text-xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
            Настройки и удобство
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

          {/* Резервная копия и Заметки iPhone */}
          <div className="rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-[#FAF8F4] dark:bg-[#25221E] p-4 space-y-3">
            <div>
              <div className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                Сохранение на память и в Заметки iPhone
              </div>
              <p className="text-xs sm:text-sm text-[#5E584F] dark:text-[#B8B1A6] mt-0.5">
                Отправьте любимые рецепты в «Заметки» или сохраните файл настроек и исключений.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleExportFavoritesToNotes}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#2F6B4B] hover:bg-[#25573C] text-white px-4 py-2 text-sm font-semibold cursor-pointer"
              >
                <Share className="w-4 h-4" />
                Любимое в Заметки
              </button>
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#D9D1C3] dark:border-[#44403A] bg-white dark:bg-[#201E1B] px-3.5 py-2 text-sm font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Файл копии
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#D9D1C3] dark:border-[#44403A] bg-white dark:bg-[#201E1B] px-3.5 py-2 text-sm font-semibold text-[#1F1D1A] dark:text-[#F2EFE9] cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Загрузить
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

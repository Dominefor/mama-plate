import React, { useState } from 'react';
import { Download, Share, PlusSquare, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return (
      <div className="rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-[#F4F1EA] dark:bg-[#24211D] p-4 text-sm text-[#4A453D] dark:text-[#D1CBBF]">
        Приложение уже открыто как программа на экране телефона — всё работает и без интернета.
      </div>
    );
  }

  return (
    <>
      <div className="rounded-2xl border border-[#E6E0D4] dark:border-[#33302B] bg-[#FAF8F4] dark:bg-[#24211D] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Smartphone className="w-5 h-5 mt-0.5 text-[#2F6B4B] dark:text-[#6BB68B] shrink-0" />
          <div>
            <p className="font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
              Добавить на экран iPhone или Android
            </p>
            <p className="text-sm text-[#5E584F] dark:text-[#B8B1A6]">
              Будет открываться как обычное приложение по одной иконке «Тарелка».
            </p>
          </div>
        </div>

        {isInstallable ? (
          <button
            type="button"
            onClick={install}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#2F6B4B] hover:bg-[#25573C] text-white px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Установить
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#2F6B4B] text-[#2F6B4B] dark:border-[#6BB68B] dark:text-[#6BB68B] hover:bg-[#2F6B4B]/10 px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isIOS ? 'Как добавить на iPhone' : 'Инструкция для телефона'}
          </button>
        )}
      </div>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#201E1B] border border-[#E6E0D4] dark:border-[#33302B] p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-[#1F1D1A] dark:text-[#F2EFE9]">
                Как добавить на экран iPhone
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Закрыть"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5E584F] hover:bg-[#F2EFE8] dark:text-[#B8B1A6] dark:hover:bg-[#2E2B26] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <ol className="space-y-4 text-base text-[#2E2B26] dark:text-[#E5E0D5]">
              <li className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-[#2F6B4B] text-white text-sm font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <span>
                  Откройте эту страницу именно в браузере <strong>Safari</strong> на iPhone.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-[#2F6B4B] text-white text-sm font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <span className="flex flex-wrap items-center gap-1.5">
                  Нажмите внизу экрана кнопку <Share className="w-4 h-4 inline text-[#2F6B4B] dark:text-[#6BB68B]" />{' '}
                  <strong>«Поделиться»</strong> (квадрат со стрелкой вверх).
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-[#2F6B4B] text-white text-sm font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <span className="flex flex-wrap items-center gap-1.5">
                  Пролистайте список вниз и выберите <PlusSquare className="w-4 h-4 inline text-[#2F6B4B] dark:text-[#6BB68B]" />{' '}
                  <strong>«На экран „Домой“»</strong>, затем нажмите <strong>«Добавить»</strong>.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-6 w-full min-h-[48px] rounded-xl bg-[#2F6B4B] text-white font-semibold hover:bg-[#25573C] transition-colors cursor-pointer"
            >
              Понятно, спасибо
            </button>
          </div>
        </div>
      )}
    </>
  );
};

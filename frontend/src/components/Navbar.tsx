import React from 'react';
import { RefreshCw, Cloud, Sliders, HelpCircle, FileCheck2, BookOpen } from 'lucide-react';
import { FullCourseData } from '../types';

export type NavTab = 'dashboard' | 'student' | 'controls' | 'essays' | 'questions' | 'matrix' | 'curriculum';

interface NavbarProps {
  data: FullCourseData;
  isRefreshing: boolean;
  onRefresh: () => void;
  secondsAgo: number;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  onOpenSettings: () => void;
  isLiveOnline: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  data,
  isRefreshing,
  onRefresh,
  secondsAgo,
  activeTab,
  setActiveTab,
  onOpenSettings,
  isLiveOnline,
}) => {
  const formatModified = (isoStr?: string | null) => {
    if (!isoStr) return 'Неизвестно';
    try {
      const d = new Date(isoStr);
      return d.toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoStr;
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-2">
          
          {/* Logo & Title */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white shadow-md shadow-indigo-100">
              <span className="font-bold text-lg tracking-tight">10-4</span>
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
                  Физика 10-4
                </h1>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                  2026–2027
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">
                Мониторинг долгов и успеваемости в реальном времени
              </p>
            </div>
          </div>

          {/* Navigation Tabs (Desktop) */}
          <nav className="hidden md:flex space-x-1 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'dashboard'
                  ? 'bg-white text-indigo-700 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Сводка и Практикумы
            </button>
            <button
              onClick={() => setActiveTab('student')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'student'
                  ? 'bg-white text-indigo-700 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Карточка ученика
            </button>
            <button
              onClick={() => setActiveTab('controls')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center space-x-1 ${
                activeTab === 'controls'
                  ? 'bg-white text-indigo-700 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileCheck2 className="w-3.5 h-3.5 text-indigo-500" />
              <span>Контрольные работы</span>
            </button>
            <button
              onClick={() => setActiveTab('essays')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center space-x-1 ${
                activeTab === 'essays'
                  ? 'bg-white text-indigo-700 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 text-purple-500" />
              <span>Рефераты и проекты</span>
            </button>
            <button
              onClick={() => setActiveTab('questions')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center space-x-1 ${
                activeTab === 'questions'
                  ? 'bg-white text-indigo-700 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5 text-indigo-500" />
              <span>Вопросы к опросу</span>
            </button>
            <button
              onClick={() => setActiveTab('matrix')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'matrix'
                  ? 'bg-white text-indigo-700 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Журнал оценок
            </button>
            <button
              onClick={() => setActiveTab('curriculum')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'curriculum'
                  ? 'bg-white text-indigo-700 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              План уроков
            </button>
          </nav>

          {/* Real-time Status & Controls */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            <div className="hidden lg:flex flex-col items-end text-xs">
              <div
                className="flex items-center space-x-1.5 font-medium cursor-help"
                title={
                  isLiveOnline
                    ? 'Автоматическая проверка и загрузка новых оценок с Яндекс.Диска каждые 30 секунд'
                    : 'Нет связи с Яндекс.Диском — отображается сохранённый кэш'
                }
              >
                <span className="relative flex h-2 w-2">
                  {isLiveOnline && (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  )}
                  <span
                    className={`relative inline-flex rounded-full h-2 w-2 ${
                      isLiveOnline ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                  ></span>
                </span>
                <span className={`font-semibold ${isLiveOnline ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {isRefreshing ? 'Обновление...' : isLiveOnline ? 'Синхронизация' : 'Кэш (оффлайн)'}
                </span>
                <span className="text-slate-400">•</span>
                <span className="text-slate-500">
                  {secondsAgo === 0 ? 'Только что' : `${secondsAgo} сек. назад`}
                </span>
              </div>
              <div
                className="text-[11px] text-slate-500 flex items-center space-x-1 cursor-help"
                title="Точное время последнего сохранения файла учителем в Excel на Яндекс.Диске"
              >
                <Cloud className="w-3 h-3 text-slate-400" />
                <span>
                  Файл учителя:{' '}
                  <strong className="text-slate-700 font-bold">
                    {formatModified(data.last_modified)}
                  </strong>
                </span>
              </div>
            </div>

            {/* Compact indicator on tablet/mobile */}
            <div className="flex lg:hidden flex-col items-end text-[10px] text-slate-500 pr-1">
              <div
                className={`flex items-center space-x-1 font-semibold ${
                  isLiveOnline ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isLiveOnline ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                ></span>
                <span>
                  {isRefreshing
                    ? 'Обн...'
                    : !isLiveOnline
                      ? 'Кэш'
                      : secondsAgo === 0
                        ? 'Синхр.'
                        : `${secondsAgo}с назад`}
                </span>
              </div>
              <div className="text-[10px] text-slate-400">
                {data.last_modified ? new Date(data.last_modified).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) : ''}
              </div>
            </div>

            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              title="Принудительно проверить обновления с Яндекс.Диска"
              className="inline-flex items-center px-3 py-1.5 border border-slate-200 text-xs font-medium rounded-lg text-slate-700 bg-white hover:bg-slate-50 active:bg-slate-100 shadow-xs transition-all disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 mr-1.5 text-indigo-600 ${isRefreshing ? 'animate-spin' : ''}`}
              />
              <span className="hidden sm:inline">Обновить</span>
            </button>

            <button
              onClick={onOpenSettings}
              title="Настройки подключения и источник данных"
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <Sliders className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Navigation Tabs */}
        <div className="flex md:hidden overflow-x-auto py-2 border-t border-slate-100 gap-1.5 no-scrollbar">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-all ${
              activeTab === 'dashboard'
                ? 'bg-indigo-600 text-white font-semibold'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            Сводка и Практикумы
          </button>
          <button
            onClick={() => setActiveTab('student')}
            className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-all ${
              activeTab === 'student'
                ? 'bg-indigo-600 text-white font-semibold'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            Карточка ученика
          </button>
          <button
            onClick={() => setActiveTab('controls')}
            className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-all ${
              activeTab === 'controls'
                ? 'bg-indigo-600 text-white font-semibold'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            Контрольные
          </button>
          <button
            onClick={() => setActiveTab('essays')}
            className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-all ${
              activeTab === 'essays'
                ? 'bg-indigo-600 text-white font-semibold'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            Рефераты
          </button>
          <button
            onClick={() => setActiveTab('questions')}
            className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-all ${
              activeTab === 'questions'
                ? 'bg-indigo-600 text-white font-semibold'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            Вопросы к опросу
          </button>
          <button
            onClick={() => setActiveTab('matrix')}
            className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-all ${
              activeTab === 'matrix'
                ? 'bg-indigo-600 text-white font-semibold'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            Журнал оценок
          </button>
          <button
            onClick={() => setActiveTab('curriculum')}
            className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-all ${
              activeTab === 'curriculum'
                ? 'bg-indigo-600 text-white font-semibold'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            План уроков
          </button>
        </div>
      </div>
    </header>
  );
};

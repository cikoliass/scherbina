import React, { useState, useEffect, useCallback } from 'react';
import { useCourseSync } from './hooks/useCourseSync';
import { Navbar, NavTab } from './components/Navbar';
import { DashboardOverview } from './components/DashboardOverview';
import { StudentProfile } from './components/StudentProfile';
import { ControlWorks } from './components/ControlWorks';
import { Essays } from './components/Essays';
import { OralQuestions } from './components/OralQuestions';
import { ClassMatrix } from './components/ClassMatrix';
import { CurriculumPlan } from './components/CurriculumPlan';
import { SettingsModal } from './components/SettingsModal';
import { AlertCircle } from 'lucide-react';

export function App() {
  const {
    data,
    isRefreshing,
    secondsAgo,
    isLiveOnline,
    error,
    refreshNow,
  } = useCourseSync();

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [selectedStudentName, setSelectedStudentName] = useState<string>(
    data?.students?.[0]?.name || 'Алдабаев Николай'
  );
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);

  // Synchronize state with URL hash and parameters (e.g. #controls, #essays, #student?name=...)
  const parseUrlState = useCallback(() => {
    try {
      const rawHash = window.location.hash.replace(/^#\/?/, '');
      const [tabPart, queryPart] = rawHash.split('?');
      const validTabs: NavTab[] = [
        'dashboard',
        'student',
        'controls',
        'essays',
        'questions',
        'matrix',
        'curriculum',
      ];

      if (tabPart && validTabs.includes(tabPart as NavTab)) {
        setActiveTab(tabPart as NavTab);
      }

      const params = new URLSearchParams(queryPart || window.location.search);
      const studentParam = params.get('name') || params.get('student');
      if (studentParam && data?.students) {
        const decoded = decodeURIComponent(studentParam).toLowerCase();
        const found = data.students.find(
          (s) => s.name.toLowerCase() === decoded || s.name.toLowerCase().includes(decoded)
        );
        if (found) {
          setSelectedStudentName(found.name);
          setActiveTab('student');
        }
      }
    } catch {
      // ignore parsing errors
    }
  }, [data?.students]);

  useEffect(() => {
    parseUrlState();
    window.addEventListener('hashchange', parseUrlState);
    return () => window.removeEventListener('hashchange', parseUrlState);
  }, [parseUrlState]);

  const handleTabChange = (tab: NavTab) => {
    setActiveTab(tab);
    window.location.hash = tab === 'dashboard' ? '' : tab;
  };

  const handleSelectStudent = (studentName: string) => {
    setSelectedStudentName(studentName);
    setActiveTab('student');
    window.location.hash = `student?name=${encodeURIComponent(studentName)}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-800 flex flex-col font-sans">
      {/* Top Navbar */}
      <Navbar
        data={data}
        isRefreshing={isRefreshing}
        onRefresh={refreshNow}
        secondsAgo={secondsAgo}
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        onOpenSettings={() => setIsSettingsOpen(true)}
        isLiveOnline={isLiveOnline}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {/* Error / Offline Alert banner if needed */}
        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm flex items-center justify-between shadow-xs">
            <div className="flex items-center space-x-2.5">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
              <span>
                <strong>Внимание:</strong> {error}. Отображаются закэшированные локальные данные.
              </span>
            </div>
            <button
              onClick={refreshNow}
              className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-medium text-xs transition-colors shrink-0 ml-3"
            >
              Повторить
            </button>
          </div>
        )}

        {/* Tab Views */}
        {activeTab === 'dashboard' && (
          <DashboardOverview
            data={data}
            onSelectStudent={handleSelectStudent}
          />
        )}

        {activeTab === 'student' && (
          <StudentProfile
            data={data}
            selectedStudentName={selectedStudentName}
            onSelectStudent={setSelectedStudentName}
          />
        )}

        {activeTab === 'controls' && (
          <ControlWorks
            data={data}
            onSelectStudent={handleSelectStudent}
          />
        )}

        {activeTab === 'essays' && (
          <Essays
            data={data}
            onSelectStudent={handleSelectStudent}
          />
        )}

        {activeTab === 'questions' && (
          <OralQuestions data={data} />
        )}

        {activeTab === 'matrix' && (
          <ClassMatrix
            data={data}
            onSelectStudent={handleSelectStudent}
          />
        )}

        {activeTab === 'curriculum' && (
          <CurriculumPlan data={data} />
        )}
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-white py-6 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <div>
            <span className="font-semibold text-slate-700">Физика 10-4 класс</span> • Учебный год 2026–2027
            <div className="text-[11px] text-slate-400 mt-0.5">
              Парсинг публичной таблицы: <code>2026-2027 - Физика - 10-4.xlsx</code>
            </div>
          </div>

          <div className="flex items-center space-x-3 text-xs">
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="text-indigo-600 hover:underline font-medium"
            >
              Параметры источника
            </button>
            <span>•</span>
            <span className="text-slate-400">
              Листы: ПЛАНИРОВАНИЕ, МКТ, Термодинамика, Жидкости и ТТ, Электростатика, Постоянный ток, Вопросы к урокам
            </span>
          </div>
        </div>
      </footer>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onRefreshData={refreshNow}
        currentMd5={data.md5}
        lastModified={data.last_modified}
      />
    </div>
  );
}

export default App;

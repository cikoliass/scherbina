import React, { useState, useMemo } from 'react';
import {
  Users,
  AlertTriangle,
  Search,
  ChevronRight,
  BookmarkCheck,
  Flame,
  CheckCircle,
  FileCheck2,
  Calendar,
  Layers,
  Clock,
  Sparkles,
} from 'lucide-react';
import { FullCourseData, Student, PracticumScore } from '../types';

interface DashboardOverviewProps {
  data: FullCourseData;
  onSelectStudent: (studentName: string) => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  data,
  onSelectStudent,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'with-debts' | 'clean'>('all');
  
  // Default to the first active section (МКТ)
  const defaultActiveSection = useMemo(() => {
    return data.sections.find((s) => s.is_active)?.name || 'МКТ';
  }, [data.sections]);

  const [selectedSection, setSelectedSection] = useState<string>(defaultActiveSection);
  const [activeStudentHover, setActiveStudentHover] = useState<string | null>(null);

  const currentSectionMeta = useMemo(() => {
    return data.sections.find((s) => s.name === selectedSection);
  }, [data.sections, selectedSection]);

  const isSectionActive = currentSectionMeta?.is_active ?? true;

  // Filtered and sorted students
  const filteredStudents = useMemo(() => {
    return data.students.filter((st) => {
      if (searchQuery && !st.name.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }

      const secData = st.sections[selectedSection];
      const secDebts = secData ? secData.summary.debts_count : st.total_debts;

      if (filterMode === 'with-debts') {
        if (secDebts === 0) return false;
      } else if (filterMode === 'clean') {
        if (secDebts > 0) return false;
      }

      return true;
    });
  }, [data.students, searchQuery, filterMode, selectedSection]);

  // Helper to get unsubmitted practicums for a student in selected section
  const getUnsubmittedPracticums = (st: Student): { section: string; p: PracticumScore }[] => {
    const list: { section: string; p: PracticumScore }[] = [];
    const secData = st.sections[selectedSection];
    if (secData && isSectionActive) {
      secData.practicums.forEach((p) => {
        if (p.is_debt || p.grade === null || p.grade === undefined || p.grade < 3) {
          list.push({ section: selectedSection, p });
        }
      });
    }
    return list;
  };

  return (
    <div className="space-y-6">
      {/* Top Welcome & KPI Section */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        {/* Card 1: Students */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900 leading-tight">
              {data.stats.total_students}
            </div>
            <div className="text-xs font-medium text-slate-500">Учеников в классе</div>
          </div>
        </div>

        {/* Card 2: Students with debts */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900 leading-tight">
              {data.stats.students_with_debts}
            </div>
            <div className="text-xs font-medium text-slate-500">Учеников с долгами</div>
          </div>
        </div>

        {/* Card 3: Total active debts */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-rose-600 leading-tight">
              {data.stats.total_active_debts}
            </div>
            <div className="text-xs font-medium text-slate-500">Всего активных долгов</div>
          </div>
        </div>

        {/* Card 4: Students without debts */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-emerald-700 leading-tight">
              {data.stats.total_students - data.stats.students_with_debts}
            </div>
            <div className="text-xs font-medium text-slate-500">Без долгов (отлично)</div>
          </div>
        </div>

        {/* Card 5: Practicums in active section */}
        <div className="col-span-2 lg:col-span-1 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <FileCheck2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900 leading-tight">
              {data.stats.total_unsubmitted_practicums}
            </div>
            <div className="text-xs font-medium text-slate-500">Несдано практикумов (МКТ)</div>
          </div>
        </div>
      </div>

      {/* THEME / SECTION SELECTOR (Highlighted as requested to avoid 60 unwritten debts) */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Layers className="w-4 h-4 text-indigo-600" />
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Выберите тему для просмотра практикумов:
            </h3>
          </div>
          <span className="text-xs text-slate-500 hidden sm:inline">
            Текущая изучаемая тема: <strong className="text-indigo-600">МКТ</strong>
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-2.5">
          {data.sections.map((sec) => {
            const isSelected = selectedSection === sec.name;
            const debtsCount = data.stats.debts_by_section[sec.name] || 0;

            return (
              <button
                key={sec.name}
                onClick={() => setSelectedSection(sec.name)}
                className={`p-3 rounded-xl border text-left transition-all relative overflow-hidden ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50/80 shadow-xs ring-2 ring-indigo-500/20'
                    : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className={`font-bold text-xs sm:text-sm truncate ${isSelected ? 'text-indigo-900' : 'text-slate-800'}`}>
                    {sec.name}
                  </span>
                  {sec.is_active ? (
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 shrink-0 ml-1">
                      Изучается
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] font-medium bg-slate-200 text-slate-600 shrink-0 ml-1">
                      План
                    </span>
                  )}
                </div>

                <div className="text-[11px] text-slate-500">
                  {sec.practicum_count} практикумов
                  {sec.is_active && debtsCount > 0 && (
                    <span className="text-rose-600 font-semibold ml-1.5">
                      ({debtsCount} долг.)
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Two-Column Layout Requested:
          LEFT: Количество долгов по каждому ученику
          CENTER/MAIN: Номера несданных практикумов и их количество для каждого
      */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN (4/12): Ученики и количество долгов */}
        <div className="lg:col-span-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col h-[700px]">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <Flame className="w-5 h-5 text-rose-500" />
              <h2 className="text-base font-bold text-slate-900">
                Количество долгов
              </h2>
            </div>
            <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-lg">
              {filteredStudents.length} учеников
            </span>
          </div>

          {/* Search input */}
          <div className="relative mb-3">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Поиск по фамилии..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {/* Quick filter pills */}
          <div className="flex items-center space-x-1 mb-3 bg-slate-100 p-1 rounded-xl text-xs">
            <button
              onClick={() => setFilterMode('all')}
              className={`flex-1 py-1 rounded-lg font-medium transition-all text-center ${
                filterMode === 'all' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-600'
              }`}
            >
              Все
            </button>
            <button
              onClick={() => setFilterMode('with-debts')}
              className={`flex-1 py-1 rounded-lg font-medium transition-all text-center ${
                filterMode === 'with-debts' ? 'bg-white text-rose-700 font-bold shadow-xs' : 'text-slate-600'
              }`}
            >
              С долгами ({data.stats.students_with_debts})
            </button>
            <button
              onClick={() => setFilterMode('clean')}
              className={`flex-1 py-1 rounded-lg font-medium transition-all text-center ${
                filterMode === 'clean' ? 'bg-white text-emerald-700 font-bold shadow-xs' : 'text-slate-600'
              }`}
            >
              Без долгов
            </button>
          </div>

          <p className="text-[11px] text-slate-400 mb-2">
            Нажмите на ученика для перехода в карточку:
          </p>

          {/* Student Debt List */}
          <div className="divide-y divide-slate-100 overflow-y-auto pr-1 flex-1">
            {filteredStudents.map((st) => {
              const secData = st.sections[selectedSection];
              const secDebts = secData ? secData.summary.debts_count : st.total_debts;
              const isSelectedHover = activeStudentHover === st.name;

              return (
                <div
                  key={st.name}
                  onClick={() => onSelectStudent(st.name)}
                  onMouseEnter={() => setActiveStudentHover(st.name)}
                  onMouseLeave={() => setActiveStudentHover(null)}
                  className={`py-2.5 px-3 rounded-xl flex items-center justify-between cursor-pointer transition-all ${
                    isSelectedHover ? 'bg-indigo-50/70 border border-indigo-200' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <div className="text-sm font-semibold text-slate-800 truncate">
                      {st.name}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {secDebts === 0 ? (
                        <span className="text-emerald-600 font-medium">Нет долгов по теме {selectedSection}</span>
                      ) : (
                        <span>Долги по урокам темы {selectedSection}</span>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center space-x-1.5">
                    {secDebts > 0 ? (
                      <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-rose-100 text-rose-700 border border-rose-200/80">
                        {secDebts} {secDebts === 1 ? 'долг' : secDebts < 5 ? 'долга' : 'долгов'}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-lg text-xs font-semibold bg-emerald-100 text-emerald-800">
                        0 долгов
                      </span>
                    )}
                    <ChevronRight className="w-4 h-4 text-slate-300" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* CENTER / MAIN AREA (8/12): Несданные практикумы выбранной темы */}
        <div className="lg:col-span-8 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col h-[700px]">
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center space-x-2">
              <FileCheck2 className="w-5 h-5 text-indigo-600" />
              <h2 className="text-base font-bold text-slate-900">
                Несданные практикумы по теме «{selectedSection}»
              </h2>
            </div>
            <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
              {currentSectionMeta?.practicum_count || 11} практикумов в теме
            </span>
          </div>

          {/* Info notice if section has not started yet */}
          {!isSectionActive ? (
            <div className="my-auto py-12 px-6 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-3">
              <Clock className="w-10 h-10 text-slate-400 mx-auto" />
              <div>
                <h3 className="text-base font-bold text-slate-800">
                  Раздел «{selectedSection}» ещё не начался
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 leading-relaxed">
                  Практикумы №1–№{currentSectionMeta?.practicum_count || 11} по этой теме ещё никто в классе не писал.
                  Они не засчитываются как задолженности!
                </p>
              </div>

              {/* Preview planned topics */}
              <div className="pt-3 border-t border-slate-200/80 text-left max-w-lg mx-auto">
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 text-center">
                  Запланированные практикумы темы:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
                  {currentSectionMeta?.practicums.map((p) => (
                    <div
                      key={p.number}
                      className="p-2 rounded-lg bg-white border border-slate-200 text-xs text-slate-700 flex items-center space-x-2"
                    >
                      <span className="font-bold text-slate-900 text-[11px] bg-slate-100 px-1.5 py-0.5 rounded-sm">
                        №{p.number}
                      </span>
                      <span className="truncate">{p.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => setSelectedSection('МКТ')}
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold text-xs shadow-xs hover:bg-indigo-700 transition-colors"
                >
                  Вернуться к текущей теме (МКТ)
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="text-xs text-slate-500 mb-3">
                Ниже перечислены точные номера и названия несданных практических работ по теме <strong>{selectedSection}</strong> для каждого ученика:
              </p>

              {/* Cards List for Each Student in Active Section */}
              <div className="space-y-3 overflow-y-auto pr-1 flex-1">
                {filteredStudents.map((st) => {
                  const unsubmitted = getUnsubmittedPracticums(st);
                  const unsubmittedCount = unsubmitted.length;
                  const isHighlight = activeStudentHover === st.name;

                  return (
                    <div
                      key={st.name}
                      className={`p-4 rounded-xl border transition-all ${
                        isHighlight
                          ? 'border-indigo-400 bg-indigo-50/20 shadow-xs'
                          : unsubmittedCount > 0
                          ? 'border-slate-200 bg-slate-50/30 hover:border-slate-300'
                          : 'border-emerald-200/60 bg-emerald-50/20'
                      }`}
                    >
                      {/* Student Header & Count */}
                      <div className="flex items-start justify-between gap-3 mb-2.5">
                        <div>
                          <button
                            onClick={() => onSelectStudent(st.name)}
                            className="text-sm font-bold text-slate-900 hover:text-indigo-600 transition-colors text-left flex items-center"
                          >
                            <span>{st.name}</span>
                            <ChevronRight className="w-4 h-4 ml-1 text-slate-400" />
                          </button>
                          <div className="text-xs text-slate-500 mt-0.5">
                            Долгов по урокам ({selectedSection}):{' '}
                            <strong className={st.sections[selectedSection]?.summary.debts_count ? 'text-rose-600' : 'text-emerald-700'}>
                              {st.sections[selectedSection]?.summary.debts_count || 0}
                            </strong>
                          </div>
                        </div>

                        {/* Count Badge */}
                        <div className="shrink-0 text-right">
                          {unsubmittedCount > 0 ? (
                            <div className="inline-flex items-center space-x-1 px-3 py-1 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-extrabold text-xs">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              <span>Несдано: {unsubmittedCount} из 11 работ</span>
                            </div>
                          ) : (
                            <div className="inline-flex items-center space-x-1 px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-xs">
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>Все практикумы сданы (11/11)</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Chips with Practicum Numbers and Titles */}
                      {unsubmittedCount > 0 ? (
                        <div>
                          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                            Номера несданных работ:
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {unsubmitted.map(({ section, p }) => (
                              <div
                                key={`${section}-${p.number}`}
                                title={`${p.name} (${p.date || 'дата не указана'})`}
                                className="px-2.5 py-1.5 rounded-lg bg-white border border-rose-200 text-slate-800 text-xs flex items-center space-x-1.5 shadow-2xs hover:border-rose-400 transition-colors"
                              >
                                <span className="px-1.5 py-0.5 rounded-md bg-rose-600 text-white font-extrabold text-[11px]">
                                  №{p.number}
                                </span>
                                <span className="font-semibold text-slate-900 truncate max-w-[200px] sm:max-w-[280px]">
                                  {p.name}
                                </span>
                                {p.date && (
                                  <span className="text-[10px] text-slate-400 shrink-0">
                                    ({p.date})
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-emerald-700 bg-white/80 p-2 rounded-lg border border-emerald-100 flex items-center space-x-1.5">
                          <CheckCircle className="w-4 h-4 text-emerald-600" />
                          <span>Все проведённые практические работы сданы успешно.</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

      </div>
    </div>
  );
};

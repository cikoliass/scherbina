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
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [activeStudentHover, setActiveStudentHover] = useState<string | null>(null);

  // Filtered and sorted students
  const filteredStudents = useMemo(() => {
    return data.students.filter((st) => {
      if (searchQuery && !st.name.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }

      if (filterMode === 'with-debts') {
        if (selectedSection === 'all') {
          if (st.total_debts === 0) return false;
        } else {
          const sec = st.sections[selectedSection];
          if (!sec || sec.summary.debts_count === 0) return false;
        }
      } else if (filterMode === 'clean') {
        if (selectedSection === 'all') {
          if (st.total_debts > 0) return false;
        } else {
          const sec = st.sections[selectedSection];
          if (sec && sec.summary.debts_count > 0) return false;
        }
      }

      return true;
    });
  }, [data.students, searchQuery, filterMode, selectedSection]);

  // Helper to get unsubmitted practicums for a student
  const getUnsubmittedPracticums = (st: Student): { section: string; p: PracticumScore }[] => {
    const list: { section: string; p: PracticumScore }[] = [];
    if (selectedSection === 'all') {
      // In current school period, MKT is active, but we can check all
      // To keep it clean and relevant, check sections with active lessons
      Object.entries(st.sections).forEach(([secName, secData]) => {
        secData.practicums.forEach((p) => {
          if (p.is_debt || p.grade === null || p.grade === undefined || p.grade < 3) {
            list.push({ section: secName, p });
          }
        });
      });
    } else {
      const secData = st.sections[selectedSection];
      if (secData) {
        secData.practicums.forEach((p) => {
          if (p.is_debt || p.grade === null || p.grade === undefined || p.grade < 3) {
            list.push({ section: selectedSection, p });
          }
        });
      }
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

        {/* Card 5: Sections */}
        <div className="col-span-2 lg:col-span-1 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <BookmarkCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900 leading-tight">
              {data.sections.length}
            </div>
            <div className="text-xs font-medium text-slate-500">Разделов (84 урока)</div>
          </div>
        </div>
      </div>

      {/* Course Sections Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-1.5 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setSelectedSection('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              selectedSection === 'all'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Все разделы
          </button>
          {data.sections.map((sec) => {
            const debtsCount = data.stats.debts_by_section[sec.name] || 0;
            const isSelected = selectedSection === sec.name;
            return (
              <button
                key={sec.name}
                onClick={() => setSelectedSection(sec.name)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <span>{sec.name}</span>
                {debtsCount > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                      isSelected ? 'bg-white text-rose-600' : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {debtsCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Поиск ученика..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
          />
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
              Чисто
            </button>
          </div>

          <p className="text-[11px] text-slate-400 mb-2">
            Нажмите на ученика, чтобы открыть его карточку:
          </p>

          {/* Student Debt List */}
          <div className="divide-y divide-slate-100 overflow-y-auto pr-1 flex-1">
            {filteredStudents.map((st, idx) => {
              const secData = selectedSection !== 'all' ? st.sections[selectedSection] : null;
              const debtsCount = secData ? secData.summary.debts_count : st.total_debts;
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
                      {debtsCount === 0 ? (
                        <span className="text-emerald-600 font-medium">Задолженностей нет</span>
                      ) : (
                        <span>Активных долгов по урокам</span>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center space-x-1.5">
                    {debtsCount > 0 ? (
                      <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-rose-100 text-rose-700 border border-rose-200/80">
                        {debtsCount} {debtsCount === 1 ? 'долг' : debtsCount < 5 ? 'долга' : 'долгов'}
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

        {/* CENTER / MAIN AREA (8/12): Несданные практикумы учеников (номера и количество) */}
        <div className="lg:col-span-8 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col h-[700px]">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              <FileCheck2 className="w-5 h-5 text-indigo-600" />
              <h2 className="text-base font-bold text-slate-900">
                Номера несданных практикумов и их количество
              </h2>
            </div>
            <span className="text-xs text-slate-500">
              {selectedSection === 'all' ? 'По всем разделам' : `Раздел: ${selectedSection}`}
            </span>
          </div>

          <p className="text-xs text-slate-500 mb-4">
            Для каждого ученика указаны точные номера, названия и общее количество несданных или ожидающих пересдачи практических работ:
          </p>

          {/* Cards List for Each Student */}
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
                  {/* Student Title & Meta Bar */}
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
                        Долгов по урокам: <strong className={st.total_debts > 0 ? 'text-rose-600' : 'text-emerald-700'}>{st.total_debts}</strong>
                      </div>
                    </div>

                    {/* Practicum Unsubmitted Count Badge */}
                    <div className="shrink-0 text-right">
                      {unsubmittedCount > 0 ? (
                        <div className="inline-flex items-center space-x-1 px-3 py-1 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-extrabold text-xs">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Несдано: {unsubmittedCount} работ</span>
                        </div>
                      ) : (
                        <div className="inline-flex items-center space-x-1 px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-xs">
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Все практикумы сданы</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* List of unsubmitted practicums with badges */}
                  {unsubmittedCount > 0 ? (
                    <div>
                      <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                        Номера несданных практикумов:
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {unsubmitted.map(({ section, p }) => (
                          <div
                            key={`${section}-${p.number}`}
                            title={`${section}: ${p.name} (${p.date || 'дата не указана'})`}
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
                    <div className="text-xs text-emerald-700 bg-white/80 p-2.5 rounded-lg border border-emerald-100 flex items-center space-x-1.5">
                      <CheckCircle className="w-4 h-4 text-emerald-600" />
                      <span>У этого ученика нет несданных или пропущенных практикумов.</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
};

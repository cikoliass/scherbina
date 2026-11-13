import React, { useState, useMemo } from 'react';
import {
  Users,
  AlertTriangle,
  FileCheck2,
  Award,
  Search,
  ChevronRight,
  TrendingUp,
  BookmarkCheck,
  Flame,
  CheckCircle,
} from 'lucide-react';
import { FullCourseData, Student, SectionName } from '../types';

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

  // Filtered and sorted students
  const filteredStudents = useMemo(() => {
    return data.students.filter((st) => {
      // Search by name
      if (searchQuery && !st.name.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }

      // Filter by debts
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

  // Students sorted by debts count (descending)
  const studentsRankedByDebts = useMemo(() => {
    return [...data.students]
      .filter((s) => s.total_debts > 0)
      .sort((a, b) => b.total_debts - a.total_debts);
  }, [data.students]);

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
            <div className="text-xs font-medium text-slate-500">Разделов курса (84 ур.)</div>
          </div>
        </div>
      </div>

      {/* Course Sections Progress Cards */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <h2 className="text-sm font-semibold text-slate-800 uppercase tracking-wider mb-3">
          Разделы программы и активность долгов
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {data.sections.map((sec) => {
            const debtsCount = data.stats.debts_by_section[sec.name] || 0;
            const isSelected = selectedSection === sec.name;
            return (
              <button
                key={sec.name}
                onClick={() => setSelectedSection(isSelected ? 'all' : sec.name)}
                className={`p-3.5 rounded-xl border text-left transition-all relative overflow-hidden ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50/50 shadow-xs'
                    : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-semibold text-sm text-slate-900 truncate">
                    {sec.name}
                  </span>
                  {debtsCount > 0 ? (
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700">
                      {debtsCount} долг.
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-100 text-emerald-800">
                      0 долгов
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500 space-y-0.5">
                  <div>Уроки: {sec.first_lesson}–{sec.last_lesson} ({sec.lesson_count} ур.)</div>
                  <div>Практикумы: {sec.practicum_count} | ДЗ: {sec.written_hw_count}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Grid: Debt Radar + Students List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Col (1/3): Top Debts Radar */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col h-full">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <Flame className="w-5 h-5 text-rose-500" />
              <h2 className="text-base font-bold text-slate-900">Радар должников</h2>
            </div>
            <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
              {studentsRankedByDebts.length} чел.
            </span>
          </div>

          <p className="text-xs text-slate-500 mb-3">
            Ученики с наибольшим количеством несданных или пропущенных уроков:
          </p>

          <div className="divide-y divide-slate-100 overflow-y-auto max-h-[480px] pr-1">
            {studentsRankedByDebts.map((st, idx) => (
              <div
                key={st.name}
                onClick={() => onSelectStudent(st.name)}
                className="py-2.5 flex items-center justify-between hover:bg-slate-50 px-2 rounded-xl cursor-pointer group transition-all"
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                      idx === 0
                        ? 'bg-rose-100 text-rose-700'
                        : idx < 3
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="truncate">
                    <div className="text-sm font-semibold text-slate-800 group-hover:text-indigo-600 truncate">
                      {st.name}
                    </div>
                    <div className="text-xs text-slate-400">
                      Несдано практикумов: {st.unsubmitted_practicums}
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200/60">
                    {st.total_debts} {st.total_debts === 1 ? 'долг' : st.total_debts < 5 ? 'долга' : 'долгов'}
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Col (2/3): Students Directory & Search */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col">
          {/* Controls Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            {/* Search Input */}
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Поиск по фамилии ученика..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            {/* Filter buttons */}
            <div className="flex items-center space-x-1.5 bg-slate-100 p-1 rounded-xl self-start sm:self-auto">
              <button
                onClick={() => setFilterMode('all')}
                className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-all ${
                  filterMode === 'all'
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Все ({data.students.length})
              </button>
              <button
                onClick={() => setFilterMode('with-debts')}
                className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-all ${
                  filterMode === 'with-debts'
                    ? 'bg-white text-rose-700 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                С долгами ({data.stats.students_with_debts})
              </button>
              <button
                onClick={() => setFilterMode('clean')}
                className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-all ${
                  filterMode === 'clean'
                    ? 'bg-white text-emerald-700 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Без долгов ({data.students.length - data.stats.students_with_debts})
              </button>
            </div>
          </div>

          {/* Section filter indicator if section selected */}
          {selectedSection !== 'all' && (
            <div className="mb-3 flex items-center justify-between bg-indigo-50/70 border border-indigo-100 px-3 py-2 rounded-xl text-xs text-indigo-900">
              <span>Фильтр по разделу: <strong>{selectedSection}</strong></span>
              <button
                onClick={() => setSelectedSection('all')}
                className="text-indigo-600 hover:underline font-semibold"
              >
                Сбросить
              </button>
            </div>
          )}

          {/* Students Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 overflow-y-auto max-h-[480px] pr-1">
            {filteredStudents.map((st) => {
              const secData = selectedSection !== 'all' ? st.sections[selectedSection] : null;
              const debtsCount = secData ? secData.summary.debts_count : st.total_debts;

              return (
                <div
                  key={st.name}
                  onClick={() => onSelectStudent(st.name)}
                  className="p-3.5 rounded-xl border border-slate-200/80 hover:border-indigo-300 hover:shadow-xs transition-all cursor-pointer group bg-slate-50/40 hover:bg-white flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between mb-2">
                    <span className="font-semibold text-sm text-slate-900 group-hover:text-indigo-600 transition-colors">
                      {st.name}
                    </span>
                    {debtsCount > 0 ? (
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700 border border-rose-200/50">
                        {debtsCount} {debtsCount === 1 ? 'долг' : 'долгов'}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                        Сдано
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
                    <div className="flex items-center space-x-2">
                      <span>Практикумы: {st.unsubmitted_practicums === 0 ? 'Все сданы' : `${st.unsubmitted_practicums} несдано`}</span>
                    </div>
                    <span className="text-indigo-600 font-medium group-hover:underline flex items-center">
                      Карточка <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredStudents.length === 0 && (
            <div className="py-12 text-center text-slate-400 text-sm">
              Ни один ученик не найден по заданным параметрам поиска.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

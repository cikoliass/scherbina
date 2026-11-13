import React, { useState, useMemo } from 'react';
import {
  FileCheck2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  Search,
  Filter,
  Copy,
  Check,
  Award,
  ChevronRight,
  Info,
} from 'lucide-react';
import { ControlWorkMeta, FullCourseData } from '../types';

interface ControlWorksProps {
  data: FullCourseData;
  onSelectStudent?: (name: string) => void;
}

export const ControlWorks: React.FC<ControlWorksProps> = ({
  data,
  onSelectStudent,
}) => {
  const controlWorks = useMemo(() => data.control_works || [], [data.control_works]);

  // Section filter
  const [selectedSection, setSelectedSection] = useState<string>('Все');
  // Selected control work ID (default to first conducted one or first available)
  const [selectedWorkId, setSelectedWorkId] = useState<string>(() => {
    const firstConducted = controlWorks.find((cw) => cw.is_conducted);
    return firstConducted ? firstConducted.id : controlWorks[0]?.id || 'tkr-1';
  });

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterMode, setFilterMode] = useState<'all' | 'debts' | 'fives'>('all');
  const [copiedDebts, setCopiedDebts] = useState<boolean>(false);

  // Available sections for filter tabs
  const sectionsList = useMemo(() => {
    const set = new Set<string>();
    controlWorks.forEach((cw) => set.add(cw.section));
    return ['Все', ...Array.from(set)];
  }, [controlWorks]);

  // Filtered list of works by section tab
  const filteredWorks = useMemo(() => {
    if (selectedSection === 'Все') return controlWorks;
    return controlWorks.filter((cw) => cw.section === selectedSection);
  }, [controlWorks, selectedSection]);

  // Currently active control work
  const currentWork: ControlWorkMeta | undefined = useMemo(() => {
    return (
      controlWorks.find((cw) => cw.id === selectedWorkId) ||
      filteredWorks[0] ||
      controlWorks[0]
    );
  }, [controlWorks, selectedWorkId, filteredWorks]);

  // Student scores filtered
  const filteredStudents = useMemo(() => {
    if (!currentWork) return [];
    let list = currentWork.student_scores;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((s) => s.student_name.toLowerCase().includes(q));
    }

    if (filterMode === 'debts') {
      list = list.filter((s) => s.is_debt);
    } else if (filterMode === 'fives') {
      list = list.filter((s) => s.grade === 5);
    }

    return list;
  }, [currentWork, searchQuery, filterMode]);

  // Copy debts list for current work
  const handleCopyDebts = () => {
    if (!currentWork) return;
    const debts = currentWork.student_scores.filter((s) => s.is_debt);
    if (debts.length === 0) return;

    let text = `📋 Список долгов: ${currentWork.title}\nРаздел: ${currentWork.section}\nВсего должников: ${debts.length}\n\n`;
    debts.forEach((s, idx) => {
      text += `${idx + 1}. ${s.student_name} — ${s.status_label}`;
      if (s.total_score !== null && s.total_score !== undefined) {
        text += ` (набрано: ${s.total_score} б.)`;
      }
      text += `\n`;
    });

    navigator.clipboard.writeText(text);
    setCopiedDebts(true);
    setTimeout(() => setCopiedDebts(false), 2500);
  };

  const getGradeBadge = (grade?: number | null, isAbsent?: boolean) => {
    if (isAbsent) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
          Неявка
        </span>
      );
    }
    if (grade === 5) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
          5 (отл)
        </span>
      );
    }
    if (grade === 4) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-300">
          4 (хор)
        </span>
      );
    }
    if (grade === 3) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300">
          3 (уд)
        </span>
      );
    }
    if (grade === 2) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black bg-rose-200 text-rose-900 border border-rose-400">
          2 (пересдача)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
        —
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Description */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-indigo-600 font-bold text-xs uppercase tracking-wider mb-1">
            <FileCheck2 className="w-4 h-4" />
            <span>Контрольные работы курса (10-4 класс)</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Теоретические (ТКР) и Практические (КР) контрольные работы
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Позадачные ведомости, баллы доброты, шкалы перевода и списки должников по всем 5 разделам курса.
          </p>
        </div>

        {/* Quick summary counters */}
        <div className="flex items-center gap-3">
          <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-center">
            <div className="text-xs font-medium text-emerald-600">Проведено</div>
            <div className="text-lg font-black">
              {controlWorks.filter((w) => w.is_conducted).length} из {controlWorks.length}
            </div>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-center">
            <div className="text-xs font-medium text-indigo-600">Всего работ</div>
            <div className="text-lg font-black">{controlWorks.length}</div>
          </div>
        </div>
      </div>

      {/* Section selector tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-2">
          Раздел:
        </span>
        {sectionsList.map((sec) => (
          <button
            key={sec}
            onClick={() => {
              setSelectedSection(sec);
              const firstInSec =
                sec === 'Все'
                  ? controlWorks[0]
                  : controlWorks.find((cw) => cw.section === sec);
              if (firstInSec) setSelectedWorkId(firstInSec.id);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              selectedSection === sec
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {sec}
          </button>
        ))}
      </div>

      {/* Work Pill Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
        {filteredWorks.map((cw) => {
          const isSelected = currentWork?.id === cw.id;
          return (
            <button
              key={cw.id}
              onClick={() => setSelectedWorkId(cw.id)}
              className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                isSelected
                  ? 'bg-indigo-50/80 border-indigo-500 ring-2 ring-indigo-500/20 shadow-xs'
                  : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <span
                  className={`text-xs font-black uppercase px-1.5 py-0.5 rounded ${
                    cw.work_type === 'ТКР'
                      ? 'bg-purple-100 text-purple-700'
                      : 'bg-blue-100 text-blue-700'
                  }`}
                >
                  {cw.work_type}
                </span>
                {cw.is_conducted ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-full border border-emerald-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    Проведена
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-full">
                    План
                  </span>
                )}
              </div>
              <div className="font-bold text-slate-900 text-sm truncate">
                {cw.short_title}
              </div>
              <div className="text-[11px] text-slate-500 truncate mt-0.5">
                {cw.section}
              </div>
              {cw.is_conducted && cw.debts_count > 0 && (
                <div className="mt-2 text-[10px] font-bold text-rose-600 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  <span>{cw.debts_count} должн.</span>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Work Details Card */}
      {currentWork && (
        <div className="space-y-6">
          {/* Main Work Header & Statistics */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-100 bg-gradient-to-r from-slate-50 via-white to-indigo-50/30 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                  <span
                    className={`text-xs font-black uppercase px-2.5 py-0.5 rounded-full ${
                      currentWork.work_type === 'ТКР'
                        ? 'bg-purple-100 text-purple-700 border border-purple-200'
                        : 'bg-blue-100 text-blue-700 border border-blue-200'
                    }`}
                  >
                    {currentWork.work_type === 'ТКР'
                      ? 'Теоретическая контрольная работа'
                      : 'Практическая контрольная работа'}
                  </span>
                  <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full">
                    Раздел: {currentWork.section}
                  </span>
                  <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                    Лист: {currentWork.sheet_name}
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900">
                  {currentWork.title}
                </h3>
              </div>

              {/* Status pill & Copy debts button */}
              <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                {currentWork.is_conducted ? (
                  <>
                    {currentWork.debts_count > 0 && (
                      <button
                        onClick={handleCopyDebts}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                          copiedDebts
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {copiedDebts ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Скопировано!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-slate-500" />
                            <span>Список должников ({currentWork.debts_count})</span>
                          </>
                        )}
                      </button>
                    )}
                    <span className="px-3 py-1 rounded-xl bg-emerald-100/80 text-emerald-800 text-xs font-bold border border-emerald-200 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Проведена в классе
                    </span>
                  </>
                ) : (
                  <span className="px-3 py-1 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold border border-slate-200 flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4 text-slate-400" />
                    Запланирована в программе
                  </span>
                )}
              </div>
            </div>

            {/* Metrics cards if conducted */}
            {currentWork.is_conducted ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 border-b border-slate-100 bg-slate-50/40">
                <div className="p-4 text-center">
                  <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-0.5">
                    Участвовали
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-slate-900">
                    {currentWork.student_scores.length - (currentWork.grades_count['н'] || 0)}
                    <span className="text-sm font-semibold text-slate-400">
                      {' '}/ {currentWork.student_scores.length}
                    </span>
                  </div>
                  {currentWork.grades_count['н'] > 0 && (
                    <div className="text-xs font-semibold text-rose-600 mt-0.5">
                      {currentWork.grades_count['н']} неявок
                    </div>
                  )}
                </div>

                <div className="p-4 text-center">
                  <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-0.5">
                    Средний балл
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-indigo-600">
                    {currentWork.avg_score ?? '—'}
                    <span className="text-sm font-semibold text-slate-400">
                      {' '}/ {currentWork.max_score} б.
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-slate-500 mt-0.5">
                    {currentWork.max_score && currentWork.avg_score
                      ? `${Math.round((currentWork.avg_score / currentWork.max_score) * 100)}% от максимума`
                      : ''}
                  </div>
                </div>

                <div className="p-4 text-center">
                  <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-0.5">
                    Средняя оценка
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-emerald-600">
                    {currentWork.avg_grade ?? '—'}
                  </div>
                  <div className="text-xs font-semibold text-slate-500 mt-0.5">
                    по 5-балльной шкале
                  </div>
                </div>

                <div className="p-4 text-center">
                  <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-0.5">
                    Оценки в классе
                  </div>
                  <div className="flex items-center justify-center gap-1.5 mt-1 font-bold text-xs">
                    <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded">
                      5: {currentWork.grades_count['5'] || 0}
                    </span>
                    <span className="px-1.5 py-0.5 bg-blue-100 text-blue-800 rounded">
                      4: {currentWork.grades_count['4'] || 0}
                    </span>
                    <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded">
                      3: {currentWork.grades_count['3'] || 0}
                    </span>
                    {(currentWork.grades_count['2'] || 0) > 0 && (
                      <span className="px-1.5 py-0.5 bg-rose-100 text-rose-800 rounded">
                        2: {currentWork.grades_count['2']}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 bg-slate-50/60 border-b border-slate-100 text-center">
                <Info className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                <h4 className="font-bold text-slate-700">Работа ещё не проводилась</h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                  Данная контрольная работа внесена в календарно-тематический план курса.
                  Оценки появятся после проведения и внесения учителем в электронную таблицу.
                </p>
                {currentWork.max_score && (
                  <div className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-lg border border-indigo-200">
                    Максимум по спецификации: {currentWork.max_score} баллов ({currentWork.task_headers.length} заданий)
                  </div>
                )}
              </div>
            )}

            {/* Thresholds and tasks breakdown */}
            <div className="p-4 sm:p-5 bg-white border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
              {/* Thresholds */}
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Критерии оценивания:
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span className="px-2 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                    «5» — от 80% {currentWork.thresholds['5'] ? `(≥ ${currentWork.thresholds['5']} б.)` : ''}
                  </span>
                  <span className="px-2 py-1 rounded bg-blue-50 text-blue-800 border border-blue-200">
                    «4» — от 60% {currentWork.thresholds['4'] ? `(≥ ${currentWork.thresholds['4']} б.)` : ''}
                  </span>
                  <span className="px-2 py-1 rounded bg-amber-50 text-amber-800 border border-amber-200">
                    «3» — от 40% {currentWork.thresholds['3'] ? `(≥ ${currentWork.thresholds['3']} б.)` : ''}
                  </span>
                  <span className="px-2 py-1 rounded bg-rose-50 text-rose-800 border border-rose-200">
                    «2» — менее 40%
                  </span>
                </div>
              </div>

              {/* Tasks overview */}
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Задания ({currentWork.task_headers.length}):
                </div>
                <div className="flex flex-wrap items-center gap-1 text-[11px] font-mono">
                  {currentWork.task_headers.map((t) => (
                    <span
                      key={t.task_id}
                      className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded text-slate-700"
                      title={`Задание ${t.task_id}: макс. ${t.max_score} б.`}
                    >
                      №{t.task_id} ({t.max_score}б)
                    </span>
                  ))}
                  <span className="px-1.5 py-0.5 bg-indigo-50 border border-indigo-200 rounded text-indigo-700 font-bold">
                    + Доброта
                  </span>
                </div>
              </div>
            </div>

            {/* Filter Controls for Students Table */}
            <div className="p-4 bg-slate-50/80 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              {/* Search input */}
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Поиск по фамилии ученика..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium"
                />
              </div>

              {/* Filter pills */}
              <div className="flex items-center gap-1.5 self-end sm:self-auto">
                <button
                  onClick={() => setFilterMode('all')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    filterMode === 'all'
                      ? 'bg-slate-800 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  Все ({currentWork.student_scores.length})
                </button>
                {currentWork.is_conducted && (
                  <>
                    <button
                      onClick={() => setFilterMode('debts')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                        filterMode === 'debts'
                          ? 'bg-rose-600 text-white shadow-xs'
                          : 'bg-white text-rose-600 border border-rose-200 hover:bg-rose-50'
                      }`}
                    >
                      Должники ({currentWork.debts_count})
                    </button>
                    <button
                      onClick={() => setFilterMode('fives')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                        filterMode === 'fives'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-white text-emerald-600 border border-emerald-200 hover:bg-emerald-50'
                      }`}
                    >
                      Отличники ({currentWork.grades_count['5'] || 0})
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Students Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100/70 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
                    <th className="py-2.5 px-3 w-10 text-center">№</th>
                    <th className="py-2.5 px-4">Ученик</th>
                    <th className="py-2.5 px-3 text-center">Вариант</th>
                    <th className="py-2.5 px-3">Задания работы</th>
                    <th className="py-2.5 px-3 text-center">Баллы доброты</th>
                    <th className="py-2.5 px-3 text-center">Сумма баллов</th>
                    <th className="py-2.5 px-3 text-center">Оценка</th>
                    <th className="py-2.5 px-4 text-right">Статус</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400">
                        Учеников по заданным критериям не найдено
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((st, idx) => (
                      <tr
                        key={st.student_name}
                        onClick={() => onSelectStudent && onSelectStudent(st.student_name)}
                        className={`hover:bg-indigo-50/40 transition-colors cursor-pointer ${
                          st.is_debt
                            ? 'bg-rose-50/20'
                            : st.grade === 5
                            ? 'bg-emerald-50/15'
                            : ''
                        }`}
                      >
                        <td className="py-2.5 px-3 text-center text-slate-400 font-mono text-[11px]">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-4 font-bold text-slate-900">
                          {st.student_name}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono">
                          {st.variant ? (
                            <span className="px-2 py-0.5 bg-slate-100 rounded font-bold text-slate-700">
                              Вар. {st.variant}
                            </span>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                        {/* Tasks mini badges */}
                        <td className="py-2.5 px-3">
                          {Object.keys(st.tasks).length > 0 ? (
                            <div className="flex flex-wrap items-center gap-1 max-w-md">
                              {currentWork.task_headers.map((th) => {
                                const score = st.tasks[th.task_id];
                                const isFull = score !== null && score !== undefined && score >= th.max_score;
                                const isZero = score === 0;
                                return (
                                  <span
                                    key={th.task_id}
                                    title={`№${th.task_id}: ${score ?? '—'} из ${th.max_score} б.`}
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold ${
                                      score === null || score === undefined
                                        ? 'bg-slate-100 text-slate-400'
                                        : isFull
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                        : isZero
                                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                                    }`}
                                  >
                                    {score ?? '—'}
                                  </span>
                                );
                              })}
                            </div>
                          ) : (
                            <span className="text-slate-400 text-[11px]">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono">
                          {st.kindness_points ? (
                            <span className="px-1.5 py-0.5 bg-indigo-50 text-indigo-700 font-bold rounded">
                              +{st.kindness_points}
                            </span>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono font-bold">
                          {st.total_score !== null && st.total_score !== undefined ? (
                            <span className="text-slate-900">
                              {st.total_score}
                              <span className="text-slate-400 font-normal text-[11px]">
                                {' '}/ {currentWork.max_score}
                              </span>
                            </span>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          {getGradeBadge(st.grade, st.is_absent)}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <span
                            className={`text-xs font-semibold ${
                              st.is_debt ? 'text-rose-600' : 'text-slate-600'
                            }`}
                          >
                            {st.status_label}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

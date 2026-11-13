import React, { useState, useMemo } from 'react';
import { FullCourseData, Student } from '../types';
import { Filter, Search } from 'lucide-react';

interface ClassMatrixProps {
  data: FullCourseData;
  onSelectStudent: (name: string) => void;
}

export const ClassMatrix: React.FC<ClassMatrixProps> = ({
  data,
  onSelectStudent,
}) => {
  const [selectedSection, setSelectedSection] = useState<string>('МКТ');
  const [matrixFilter, setMatrixFilter] = useState<'all' | 'debts' | 'practicums' | 'tests' | 'theory' | 'hw'>('debts');
  const [searchName, setSearchName] = useState('');

  const currentSectionMeta = useMemo(() => {
    return data.sections.find((s) => s.name === selectedSection);
  }, [data.sections, selectedSection]);

  const filteredStudents = useMemo(() => {
    if (!searchName) return data.students;
    return data.students.filter((s) =>
      s.name.toLowerCase().includes(searchName.toLowerCase())
    );
  }, [data.students, searchName]);

  // Grade color helper
  const renderCellBadge = (val: any, isDebt: boolean = false, isPracticumGrade: boolean = false) => {
    if (val === null || val === undefined || val === '') {
      return <span className="text-slate-300 font-light">—</span>;
    }

    const s = String(val).trim();

    if (s === 'нD') {
      return (
        <span className="px-1.5 py-0.5 rounded-sm bg-rose-600 text-white font-extrabold text-[11px] shadow-xs">
          нD
        </span>
      );
    }
    if (s === 'D') {
      return (
        <span className="px-1.5 py-0.5 rounded-sm bg-amber-500 text-white font-extrabold text-[11px] shadow-xs">
          D
        </span>
      );
    }

    const num = Number(s);
    if (!isNaN(num)) {
      if (num >= 4.5) {
        return (
          <span className="px-1.5 py-0.5 rounded-sm bg-emerald-100 text-emerald-800 font-bold text-xs">
            {num}
          </span>
        );
      }
      if (num >= 3.5) {
        return (
          <span className="px-1.5 py-0.5 rounded-sm bg-blue-100 text-blue-800 font-bold text-xs">
            {num}
          </span>
        );
      }
      if (num >= 2.5) {
        return (
          <span className="px-1.5 py-0.5 rounded-sm bg-amber-100 text-amber-800 font-bold text-xs">
            {num}
          </span>
        );
      }
      return (
        <span className="px-1.5 py-0.5 rounded-sm bg-rose-100 text-rose-800 font-bold text-xs">
          {num}
        </span>
      );
    }

    return <span className="text-xs text-slate-700">{s}</span>;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-4">
      {/* Top Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Section Tabs */}
        <div className="flex items-center space-x-1.5 overflow-x-auto no-scrollbar">
          {data.sections.map((sec) => (
            <button
              key={sec.name}
              onClick={() => setSelectedSection(sec.name)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                selectedSection === sec.name
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {sec.name}
            </button>
          ))}
        </div>

        {/* View mode filter & search */}
        <div className="flex items-center space-x-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Поиск ученика..."
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
              className="pl-8 pr-2.5 py-1 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl text-xs">
            <button
              onClick={() => setMatrixFilter('debts')}
              className={`px-2.5 py-0.5 rounded-lg font-medium transition-all ${
                matrixFilter === 'debts' ? 'bg-white text-rose-700 font-bold shadow-xs' : 'text-slate-600'
              }`}
            >
              Долги
            </button>
            <button
              onClick={() => setMatrixFilter('practicums')}
              className={`px-2.5 py-0.5 rounded-lg font-medium transition-all ${
                matrixFilter === 'practicums' ? 'bg-white text-indigo-700 font-bold shadow-xs' : 'text-slate-600'
              }`}
            >
              Практикумы
            </button>
            <button
              onClick={() => setMatrixFilter('tests')}
              className={`px-2.5 py-0.5 rounded-lg font-medium transition-all ${
                matrixFilter === 'tests' ? 'bg-white text-indigo-700 font-bold shadow-xs' : 'text-slate-600'
              }`}
            >
              Контрольные
            </button>
            <button
              onClick={() => setMatrixFilter('theory')}
              className={`px-2.5 py-0.5 rounded-lg font-medium transition-all ${
                matrixFilter === 'theory' ? 'bg-white text-indigo-700 font-bold shadow-xs' : 'text-slate-600'
              }`}
            >
              Теория
            </button>
            <button
              onClick={() => setMatrixFilter('hw')}
              className={`px-2.5 py-0.5 rounded-lg font-medium transition-all ${
                matrixFilter === 'hw' ? 'bg-white text-indigo-700 font-bold shadow-xs' : 'text-slate-600'
              }`}
            >
              ДЗ
            </button>
            <button
              onClick={() => setMatrixFilter('all')}
              className={`px-2.5 py-0.5 rounded-lg font-medium transition-all ${
                matrixFilter === 'all' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-600'
              }`}
            >
              Все
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Matrix Table */}
      <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-[600px] overflow-y-auto">
        <table className="w-full text-xs border-collapse">
          {/* Table Header */}
          <thead className="bg-slate-50 sticky top-0 z-20 shadow-xs border-b border-slate-200">
            <tr>
              <th className="p-3 text-left font-bold text-slate-700 sticky left-0 z-30 bg-slate-50 min-w-[180px] border-r border-slate-200">
                Ученик
              </th>

              {/* Summary columns */}
              {(matrixFilter === 'all' || matrixFilter === 'debts') && (
                <th className="p-2 text-center font-bold text-rose-700 bg-rose-50/50 border-r border-slate-200 min-w-[50px]">
                  Долгов
                </th>
              )}

              {/* Practicums headers */}
              {(matrixFilter === 'all' || matrixFilter === 'practicums') &&
                currentSectionMeta?.practicums.map((p) => (
                  <th
                    key={p.number}
                    title={`${p.name}${p.date ? ` (${p.date})` : ''}`}
                    className="p-2 text-center font-semibold text-slate-600 border-r border-slate-200 min-w-[45px] hover:bg-slate-100 cursor-help"
                  >
                    Пр.{p.number}
                  </th>
                ))}

              {(matrixFilter === 'all' || matrixFilter === 'practicums') && (
                <th className="p-2 text-center font-bold text-indigo-700 bg-indigo-50/50 border-r border-slate-200 min-w-[50px]">
                  Пр.Итог
                </th>
              )}

              {/* Theory headers */}
              {(matrixFilter === 'all' || matrixFilter === 'theory') && (
                <>
                  <th className="p-2 text-center font-semibold text-slate-600 border-r border-slate-200 min-w-[40px]">I</th>
                  <th className="p-2 text-center font-semibold text-slate-600 border-r border-slate-200 min-w-[40px]">II</th>
                  <th className="p-2 text-center font-semibold text-slate-600 border-r border-slate-200 min-w-[40px]">III</th>
                  <th className="p-2 text-center font-semibold text-slate-600 border-r border-slate-200 min-w-[40px]">IV</th>
                  <th className="p-2 text-center font-bold text-indigo-700 bg-indigo-50/50 border-r border-slate-200 min-w-[50px]">Теория</th>
                </>
              )}

              {/* HW headers */}
              {(matrixFilter === 'all' || matrixFilter === 'hw') && (
                <>
                  <th className="p-2 text-center font-semibold text-slate-600 border-r border-slate-200 min-w-[50px]">ПРОМ-1</th>
                  <th className="p-2 text-center font-semibold text-slate-600 border-r border-slate-200 min-w-[50px]">ПРОМ-2</th>
                  <th className="p-2 text-center font-bold text-indigo-700 bg-indigo-50/50 border-r border-slate-200 min-w-[50px]">ДЗ.Итог</th>
                </>
              )}

              {/* Control Works & Essays headers */}
              {(matrixFilter === 'all' || matrixFilter === 'tests') && (
                <>
                  <th className="p-2 text-center font-bold text-purple-700 bg-purple-50/50 border-r border-slate-200 min-w-[50px]">ТКР</th>
                  <th className="p-2 text-center font-bold text-blue-700 bg-blue-50/50 border-r border-slate-200 min-w-[50px]">КР</th>
                  {selectedSection === 'Термодинамика' && (
                    <th className="p-2 text-center font-bold text-indigo-700 bg-indigo-50/50 border-r border-slate-200 min-w-[60px]">Реферат</th>
                  )}
                  <th className="p-2 text-center font-bold text-slate-700 bg-slate-50 border-r border-slate-200 min-w-[50px]">Зачёт</th>
                </>
              )}

              {/* Section total */}
              <th className="p-2 text-center font-extrabold text-slate-900 bg-slate-100 min-w-[55px]">
                ИТОГ
              </th>
            </tr>
          </thead>

          {/* Table Body */}
          <tbody className="divide-y divide-slate-100 bg-white">
            {filteredStudents.map((st, sIdx) => {
              const sec = st.sections[selectedSection];
              if (!sec) return null;

              return (
                <tr
                  key={st.name}
                  className="hover:bg-indigo-50/20 transition-colors"
                >
                  {/* Sticky Student Name */}
                  <td className="p-2.5 font-semibold text-slate-800 sticky left-0 z-10 bg-white group-hover:bg-indigo-50/20 border-r border-slate-200 truncate">
                    <button
                      onClick={() => onSelectStudent(st.name)}
                      className="text-left hover:text-indigo-600 hover:underline transition-colors"
                    >
                      {st.name}
                    </button>
                  </td>

                  {/* Debts count */}
                  {(matrixFilter === 'all' || matrixFilter === 'debts') && (
                    <td className="p-2 text-center font-bold border-r border-slate-100">
                      {sec.summary.debts_count > 0 ? (
                        <span className="px-1.5 py-0.5 rounded-sm bg-rose-100 text-rose-700 font-extrabold text-xs">
                          {sec.summary.debts_count}
                        </span>
                      ) : (
                        <span className="text-emerald-600 font-bold">0</span>
                      )}
                    </td>
                  )}

                  {/* Practicums */}
                  {(matrixFilter === 'all' || matrixFilter === 'practicums') &&
                    sec.practicums.map((p) => (
                      <td
                        key={p.number}
                        className="p-1.5 text-center border-r border-slate-100"
                      >
                        {renderCellBadge(p.grade, false, true)}
                      </td>
                    ))}

                  {(matrixFilter === 'all' || matrixFilter === 'practicums') && (
                    <td className="p-2 text-center font-bold border-r border-slate-100 bg-indigo-50/30">
                      {renderCellBadge(sec.summary.practicum_avg)}
                    </td>
                  )}

                  {/* Theory */}
                  {(matrixFilter === 'all' || matrixFilter === 'theory') && (
                    <>
                      <td className="p-1.5 text-center border-r border-slate-100">{renderCellBadge(sec.theory.stage_1)}</td>
                      <td className="p-1.5 text-center border-r border-slate-100">{renderCellBadge(sec.theory.stage_2)}</td>
                      <td className="p-1.5 text-center border-r border-slate-100">{renderCellBadge(sec.theory.stage_3)}</td>
                      <td className="p-1.5 text-center border-r border-slate-100">{renderCellBadge(sec.theory.stage_4)}</td>
                      <td className="p-2 text-center font-bold border-r border-slate-100 bg-indigo-50/30">{renderCellBadge(sec.theory.total)}</td>
                    </>
                  )}

                  {/* Homework */}
                  {(matrixFilter === 'all' || matrixFilter === 'hw') && (
                    <>
                      <td className="p-1.5 text-center border-r border-slate-100">{renderCellBadge(sec.hw_prom1)}</td>
                      <td className="p-1.5 text-center border-r border-slate-100">{renderCellBadge(sec.hw_prom2)}</td>
                      <td className="p-2 text-center font-bold border-r border-slate-100 bg-indigo-50/30">{renderCellBadge(sec.hw_total)}</td>
                    </>
                  )}

                  {/* Control Works & Essays */}
                  {(matrixFilter === 'all' || matrixFilter === 'tests') && (
                    <>
                      <td className="p-1.5 text-center border-r border-slate-100 font-bold bg-purple-50/20">{renderCellBadge(sec.summary.tkr)}</td>
                      <td className="p-1.5 text-center border-r border-slate-100 font-bold bg-blue-50/20">{renderCellBadge(sec.summary.kr)}</td>
                      {selectedSection === 'Термодинамика' && (
                        <td className="p-1.5 text-center border-r border-slate-100 font-bold bg-indigo-50/20">{renderCellBadge(sec.summary.referat)}</td>
                      )}
                      <td className="p-1.5 text-center border-r border-slate-100">{renderCellBadge(sec.summary.credit)}</td>
                    </>
                  )}

                  {/* Section Total */}
                  <td className="p-2 text-center font-extrabold bg-slate-50 text-slate-900">
                    {renderCellBadge(sec.summary.total)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

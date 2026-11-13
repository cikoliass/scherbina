import React, { useState, useMemo } from 'react';
import { FullCourseData, Lesson } from '../types';
import { Search, Calendar, BookOpen, PenTool, CheckSquare } from 'lucide-react';

interface CurriculumPlanProps {
  data: FullCourseData;
}

export const CurriculumPlan: React.FC<CurriculumPlanProps> = ({ data }) => {
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredLessons = useMemo(() => {
    return data.lessons.filter((l) => {
      if (selectedSection !== 'all' && l.section !== selectedSection) {
        return false;
      }
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesNum = String(l.number).includes(q);
        const matchesTopic = l.topic.toLowerCase().includes(q);
        const matchesHw = (l.written_hw || '').toLowerCase().includes(q) || (l.oral_hw || '').toLowerCase().includes(q);
        const matchesPrep = (l.prep || '').toLowerCase().includes(q);
        if (!matchesNum && !matchesTopic && !matchesHw && !matchesPrep) return false;
      }
      return true;
    });
  }, [data.lessons, selectedSection, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Top Filter Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Section Filter Pills */}
        <div className="flex items-center space-x-1.5 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setSelectedSection('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              selectedSection === 'all'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Все уроки ({data.lessons.length})
          </button>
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
              {sec.name} ({sec.lesson_count} ур.)
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Поиск по теме, автору или №..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
      </div>

      {/* Practicums reference card if section selected */}
      {selectedSection !== 'all' && (
        <div className="bg-indigo-50/60 p-4 rounded-2xl border border-indigo-100 shadow-xs">
          <h3 className="text-xs font-bold text-indigo-900 uppercase tracking-wider mb-2">
            Практикумы раздела «{selectedSection}»
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {data.sections
              .find((s) => s.name === selectedSection)
              ?.practicums.map((p) => (
                <div
                  key={p.number}
                  className="p-2.5 rounded-xl bg-white/80 border border-indigo-100/80 text-xs flex items-center justify-between"
                >
                  <span className="font-semibold text-slate-800">
                    №{p.number}. {p.name}
                  </span>
                  <span className="text-[11px] text-slate-500 shrink-0 ml-2">
                    {p.date || '—'}
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Lessons List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filteredLessons.map((lesson) => (
          <div
            key={lesson.number}
            className="p-4 rounded-2xl border border-slate-200/80 bg-white hover:border-indigo-300 hover:shadow-xs transition-all flex flex-col justify-between space-y-3"
          >
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center space-x-2">
                  <span className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-700 font-bold text-xs flex items-center justify-center border border-indigo-100">
                    №{lesson.number}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {lesson.section}
                  </span>
                </div>

                {lesson.date && (
                  <span className="text-xs font-medium text-slate-600 flex items-center space-x-1 bg-slate-50 px-2 py-0.5 rounded-md border border-slate-200">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>{lesson.date}</span>
                  </span>
                )}
              </div>

              <h4 className="text-sm font-semibold text-slate-900 leading-snug">
                {lesson.topic}
              </h4>
            </div>

            {/* Homework & diagnostics section */}
            <div className="pt-2 border-t border-slate-100 text-xs space-y-1.5 text-slate-600 bg-slate-50/60 p-2.5 rounded-xl">
              {lesson.written_hw && (
                <div className="flex items-start space-x-1.5">
                  <PenTool className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-800 font-semibold">Письменно:</strong>{' '}
                    {lesson.written_hw}
                  </div>
                </div>
              )}

              {lesson.oral_hw && (
                <div className="flex items-start space-x-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-800 font-semibold">Устно:</strong>{' '}
                    {lesson.oral_hw}
                  </div>
                </div>
              )}

              {lesson.prep && (
                <div className="flex items-start space-x-1.5 text-indigo-900 bg-indigo-50/70 p-1.5 rounded-lg mt-1">
                  <CheckSquare className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-semibold">Диагностика:</strong>{' '}
                    {lesson.prep}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {filteredLessons.length === 0 && (
        <div className="py-12 text-center text-slate-400 text-sm">
          Уроки не найдены. Попробуйте изменить параметры поиска или фильтр.
        </div>
      )}
    </div>
  );
};

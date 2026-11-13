import React, { useState, useMemo } from 'react';
import { FullCourseData } from '../types';
import {
  HelpCircle,
  Search,
  Shuffle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Copy,
  Check,
  Sparkles,
} from 'lucide-react';

interface OralQuestionsProps {
  data: FullCourseData;
}

export const OralQuestions: React.FC<OralQuestionsProps> = ({ data }) => {
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedLesson, setExpandedLesson] = useState<number | null>(2); // Default open lesson 2
  const [randomQuestion, setRandomQuestion] = useState<{
    lessonNum: number;
    topic: string;
    question: string;
  } | null>(null);
  const [copiedLesson, setCopiedLesson] = useState<number | null>(null);

  // Filter lessons with questions
  const lessonsWithQuestions = useMemo(() => {
    return data.lessons.filter((l) => {
      if (selectedSection !== 'all' && l.section !== selectedSection) {
        return false;
      }
      if (!l.questions || l.questions.length === 0) {
        return false;
      }
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesTopic = l.topic.toLowerCase().includes(q);
        const matchesNum = String(l.number).includes(q);
        const matchesQuestions = l.questions.some((qText) =>
          qText.toLowerCase().includes(q)
        );
        if (!matchesTopic && !matchesNum && !matchesQuestions) return false;
      }
      return true;
    });
  }, [data.lessons, selectedSection, searchQuery]);

  // Total questions count in current view
  const totalQuestionsInView = useMemo(() => {
    return lessonsWithQuestions.reduce((acc, l) => acc + (l.questions?.length || 0), 0);
  }, [lessonsWithQuestions]);

  // Pick a random question
  const handleRandomQuestion = () => {
    if (lessonsWithQuestions.length === 0) return;
    const randomLesson =
      lessonsWithQuestions[Math.floor(Math.random() * lessonsWithQuestions.length)];
    if (!randomLesson.questions || randomLesson.questions.length === 0) return;
    const randomQ =
      randomLesson.questions[Math.floor(Math.random() * randomLesson.questions.length)];
    setRandomQuestion({
      lessonNum: randomLesson.number,
      topic: randomLesson.topic,
      question: randomQ,
    });
  };

  const handleCopyLessonQuestions = (lessonNum: number, questions: string[], topic: string) => {
    let text = `❓ Вопросы к устному опросу — Урок №${lessonNum}: ${topic}\n\n`;
    questions.forEach((q, idx) => {
      text += `${idx + 1}. ${q}\n`;
    });
    navigator.clipboard.writeText(text);
    setCopiedLesson(lessonNum);
    setTimeout(() => setCopiedLesson(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Hero */}
      <div className="bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-600 rounded-3xl p-6 sm:p-7 text-white shadow-lg relative overflow-hidden">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/15 text-indigo-100 text-xs font-semibold mb-3 backdrop-blur-xs">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Банк вопросов из программы курса</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight leading-snug">
            Вопросы к устному опросу и теории по физике
          </h2>
          <p className="text-indigo-100/90 text-xs sm:text-sm mt-1.5 leading-relaxed">
            Полная база вопросов по каждому уроку для подготовки к 4 этапам сдачи устной теории.
            Используйте тренажёр случайных вопросов для самопроверки!
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              onClick={handleRandomQuestion}
              className="inline-flex items-center px-4 py-2 rounded-xl bg-white text-indigo-900 font-bold text-xs sm:text-sm shadow-md hover:bg-indigo-50 active:scale-95 transition-all"
            >
              <Shuffle className="w-4 h-4 mr-2 text-indigo-600" />
              🎲 Вытянуть случайный билет
            </button>
            <span className="text-xs text-indigo-200">
              Всего вопросов в базе: <strong>{totalQuestionsInView}</strong> по {lessonsWithQuestions.length} урокам
            </span>
          </div>
        </div>

        {/* Decorative background shape */}
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
      </div>

      {/* Random Question Card (if drawn) */}
      {randomQuestion && (
        <div className="bg-amber-50/90 border border-amber-200 p-5 rounded-2xl shadow-sm relative animate-in fade-in duration-200">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-md bg-amber-200 text-amber-900 font-bold text-xs">
                Билет: Урок №{randomQuestion.lessonNum}
              </span>
              <span className="text-xs font-medium text-amber-800 truncate">
                {randomQuestion.topic}
              </span>
            </div>
            <button
              onClick={handleRandomQuestion}
              className="text-xs font-semibold text-amber-900 hover:text-amber-700 underline flex items-center"
            >
              <Shuffle className="w-3.5 h-3.5 mr-1" />
              Следующий вопрос
            </button>
          </div>
          <div className="text-base sm:text-lg font-bold text-slate-900 mt-2 bg-white/80 p-4 rounded-xl border border-amber-200/60 shadow-xs">
            {randomQuestion.question}
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Section Filters */}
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

        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Поиск по вопросу, закону, теме..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
      </div>

      {/* Lessons Accordion List */}
      <div className="space-y-3">
        {lessonsWithQuestions.map((lesson) => {
          const isExpanded = expandedLesson === lesson.number;
          const questions = lesson.questions || [];

          return (
            <div
              key={lesson.number}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden transition-all"
            >
              {/* Accordion Header */}
              <div
                onClick={() => setExpandedLesson(isExpanded ? null : lesson.number)}
                className="p-4 sm:p-4.5 flex items-center justify-between cursor-pointer hover:bg-slate-50 transition-colors select-none"
              >
                <div className="flex items-center space-x-3 min-w-0 pr-3">
                  <span className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0 border border-indigo-100">
                    №{lesson.number}
                  </span>
                  <div className="truncate">
                    <div className="text-xs font-semibold text-slate-500">
                      {lesson.section}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 truncate">
                      {lesson.topic}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                    {questions.length} {questions.length === 1 ? 'вопрос' : questions.length < 5 ? 'вопроса' : 'вопросов'}
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </div>
              </div>

              {/* Accordion Body */}
              {isExpanded && (
                <div className="px-4 pb-4.5 pt-1 sm:px-5 border-t border-slate-100 bg-slate-50/40">
                  <div className="flex items-center justify-between mb-3 pt-2">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Список контрольных вопросов для устного ответа:
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopyLessonQuestions(lesson.number, questions, lesson.topic);
                      }}
                      className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors shadow-2xs"
                    >
                      {copiedLesson === lesson.number ? (
                        <>
                          <Check className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                          <span className="text-emerald-700 font-semibold">Скопировано!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 mr-1 text-slate-500" />
                          <span>Скопировать вопросы</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {questions.map((q, qIdx) => (
                      <div
                        key={qIdx}
                        className="p-3 rounded-xl bg-white border border-slate-200/80 text-xs text-slate-800 flex items-start space-x-2.5 hover:border-indigo-200 transition-colors"
                      >
                        <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-600 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                          {qIdx + 1}
                        </span>
                        <span className="leading-relaxed font-medium">{q}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {lessonsWithQuestions.length === 0 && (
        <div className="py-16 text-center text-slate-400 text-sm bg-white rounded-2xl border border-slate-200">
          Вопросы не найдены по заданным фильтрам.
        </div>
      )}
    </div>
  );
};

import React, { useState, useMemo } from 'react';
import {
  AlertCircle,
  Copy,
  Check,
  Calendar,
  ChevronDown,
  GraduationCap,
  Clock,
  BookOpen,
} from 'lucide-react';
import { FullCourseData } from '../types';

interface StudentProfileProps {
  data: FullCourseData;
  selectedStudentName: string;
  onSelectStudent: (name: string) => void;
}

export const StudentProfile: React.FC<StudentProfileProps> = ({
  data,
  selectedStudentName,
  onSelectStudent,
}) => {
  const [activeSection, setActiveSection] = useState<string>('МКТ');
  const [copied, setCopied] = useState<boolean>(false);

  // Current student object
  const student = useMemo(() => {
    return (
      data.students.find((s) => s.name === selectedStudentName) ||
      data.students[0]
    );
  }, [data.students, selectedStudentName]);

  const currentSecMeta = useMemo(() => {
    return data.sections.find((s) => s.name === activeSection);
  }, [data.sections, activeSection]);

  const isSecActive = currentSecMeta?.is_active ?? false;

  // Copy debts list to clipboard
  const handleCopyDebts = () => {
    if (!student || student.all_debts.length === 0) return;

    let text = `📋 Долги по физике (10-4 класс)\nУченик: ${student.name}\nВсего долгов: ${student.total_debts}\n\n`;
    student.all_debts.forEach((d, idx) => {
      text += `${idx + 1}. Урок №${d.lesson_number} [${d.section}] — Статус: ${d.status === 'нD' ? 'Не сдал / пропуск' : 'Незачёт'}\n`;
      if (d.date) text += `   Дата: ${d.date}\n`;
      text += `   Тема: ${d.topic}\n`;
      if (d.written_hw) text += `   Письменное ДЗ: ${d.written_hw}\n`;
      if (d.oral_hw) text += `   Устное ДЗ: ${d.oral_hw}\n`;
      if (d.prep) text += `   Подготовка к диагностике/практикуму: ${d.prep}\n`;
      text += `\n`;
    });

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const currentSecData = student?.sections[activeSection];

  return (
    <div className="space-y-6">
      {/* Top Header: Student Selector & Quick Meta */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Selector */}
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-0.5">
              Выберите ученика
            </label>
            <div className="relative">
              <select
                value={student?.name}
                onChange={(e) => onSelectStudent(e.target.value)}
                className="appearance-none bg-slate-50 border border-slate-200 text-slate-900 font-bold text-base sm:text-lg rounded-xl pl-3.5 pr-9 py-1.5 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer"
              >
                {data.students.map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.name} {s.total_debts > 0 ? `(${s.total_debts} долг.)` : '✓'}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Quick Badges */}
        <div className="flex flex-wrap items-center gap-2">
          {student.total_debts > 0 ? (
            <div className="px-3.5 py-1.5 rounded-xl bg-rose-50 border border-rose-200/60 text-rose-700 text-xs sm:text-sm font-bold flex items-center space-x-1.5">
              <AlertCircle className="w-4 h-4" />
              <span>{student.total_debts} активных долгов</span>
            </div>
          ) : (
            <div className="px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200/60 text-emerald-700 text-xs sm:text-sm font-bold flex items-center space-x-1.5">
              <Check className="w-4 h-4" />
              <span>Все долги закрыты!</span>
            </div>
          )}

          <div className="px-3.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs sm:text-sm font-medium">
            Практикумы (МКТ): {student.unsubmitted_practicums} несдано
          </div>

          {student.total_debts > 0 && (
            <button
              onClick={handleCopyDebts}
              className={`inline-flex items-center px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-xs ${
                copied
                  ? 'bg-emerald-600 text-white'
                  : 'bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 mr-1.5" />
                  Скопировано!
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 mr-1.5" />
                  Скопировать список долгов
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Active Debts Tracker Block */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-5 h-5 text-rose-500" />
            <h2 className="text-base font-bold text-slate-900">
              Текущие задолженности ученика ({student.total_debts})
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            D = незачёт / нD = пропущенный долг
          </span>
        </div>

        {student.all_debts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 mt-3">
            {student.all_debts.map((debt, idx) => (
              <div
                key={`${debt.lesson_number}-${idx}`}
                className="p-4 rounded-xl border border-rose-200/80 bg-rose-50/20 hover:bg-rose-50/40 transition-all flex flex-col justify-between space-y-2.5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-center space-x-2">
                      <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-slate-800 text-white">
                        Урок №{debt.lesson_number}
                      </span>
                      <span className="text-xs font-semibold text-slate-600">
                        {debt.section}
                      </span>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-md text-xs font-extrabold uppercase tracking-wider ${
                        debt.status === 'нD'
                          ? 'bg-rose-600 text-white'
                          : 'bg-amber-500 text-white'
                      }`}
                    >
                      {debt.status} • {debt.status_label}
                    </span>
                  </div>

                  <h4 className="text-sm font-semibold text-slate-900 leading-snug">
                    {debt.topic}
                  </h4>
                  {debt.date && (
                    <div className="text-xs text-slate-500 flex items-center space-x-1 mt-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>Дата урока: {debt.date}</span>
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-rose-100/80 text-xs space-y-1 text-slate-700 bg-white/60 p-2.5 rounded-lg">
                  {debt.written_hw && (
                    <div>
                      <strong className="text-slate-900 font-semibold">Письменное ДЗ:</strong>{' '}
                      {debt.written_hw}
                    </div>
                  )}
                  {debt.oral_hw && (
                    <div>
                      <strong className="text-slate-900 font-semibold">Устное ДЗ:</strong>{' '}
                      {debt.oral_hw}
                    </div>
                  )}
                  {debt.prep && (
                    <div className="text-indigo-900 bg-indigo-50/80 p-1.5 rounded-sm mt-1">
                      <strong className="font-semibold">Диагностика / Практикум:</strong>{' '}
                      {debt.prep}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-emerald-600 bg-emerald-50/40 rounded-xl border border-emerald-100 mt-2">
            <Check className="w-8 h-8 mx-auto mb-2 text-emerald-500" />
            <p className="font-semibold text-sm">У этого ученика нет задолженностей!</p>
            <p className="text-xs text-emerald-700/80 mt-0.5">Все проведённые уроки, практикумы и контрольные сданы вовремя.</p>
          </div>
        )}
      </div>

      {/* Control Works & Research Project Summary for this Student */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Control works */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 text-indigo-600" />
              <span>Контрольные работы ученика</span>
            </h3>
            <span className="text-xs text-slate-500">ТКР и КР</span>
          </div>

          <div className="space-y-2">
            {student.control_works && student.control_works.filter((cw) => cw.total_score !== null || cw.is_absent || cw.is_debt).length > 0 ? (
              student.control_works
                .filter((cw) => cw.total_score !== null || cw.is_absent || cw.is_debt)
                .map((cw) => (
                  <div
                    key={cw.work_id}
                    className={`p-3 rounded-xl border flex items-center justify-between text-xs transition-colors ${
                      cw.is_debt
                        ? 'bg-rose-50/50 border-rose-200'
                        : cw.grade === 5
                        ? 'bg-emerald-50/40 border-emerald-200'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-slate-900 flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded text-[10px] uppercase font-black bg-slate-200 text-slate-700">
                          {cw.work_type}
                        </span>
                        <span>{cw.work_title}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {cw.variant ? `Вариант ${cw.variant}` : 'Без варианта'} • {cw.section}
                      </div>
                    </div>

                    <div className="text-right">
                      {cw.is_absent ? (
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                          Неявка
                        </span>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-slate-700 font-semibold">
                            {cw.total_score ?? '—'} / {cw.max_score} б.
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full font-black text-xs ${
                              cw.grade === 5
                                ? 'bg-emerald-100 text-emerald-800'
                                : cw.grade === 4
                                ? 'bg-blue-100 text-blue-800'
                                : cw.grade === 3
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            Оценка {cw.grade ?? '—'}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                ))
            ) : (
              <div className="text-xs text-slate-500 italic p-3 text-center bg-slate-50 rounded-xl">
                Проведённых контрольных пока нет
              </div>
            )}
          </div>
        </div>

        {/* Research Project Topic */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-purple-600" />
                <span>Исследовательский проект / Реферат</span>
              </h3>
              <span className="text-xs text-purple-700 font-semibold bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200">
                Термодинамика
              </span>
            </div>

            {student.essay_topic ? (
              <div className="p-3.5 rounded-xl bg-purple-50/50 border border-purple-200 space-y-1.5">
                <div className="text-xs font-bold text-purple-900 flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded bg-purple-200 text-purple-900 font-mono text-[11px] font-black">
                    Группа №{student.essay_group_number}
                  </span>
                  <span>«{student.essay_topic}»</span>
                </div>
                <p className="text-[11px] text-purple-700/80 leading-relaxed">
                  Защита запланирована на урок №29. Командный доклад, презентация с графиками термодинамических циклов и оценка жюри.
                </p>
              </div>
            ) : (
              <div className="text-xs text-slate-500 italic p-3 text-center bg-slate-50 rounded-xl">
                Тема проекта не назначена
              </div>
            )}
          </div>

          <div className="mt-3 text-[11px] text-slate-400 flex items-center justify-between border-t border-slate-100 pt-2.5">
            <span>Регламент: 5-7 минут</span>
            <span>Критерии: слайды, речь, полнота</span>
          </div>
        </div>
      </div>

      {/* Section-Specific Grades Breakdown */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        {/* Section Tabs */}
        <div className="flex items-center space-x-2 border-b border-slate-200 pb-3 overflow-x-auto no-scrollbar">
          {data.sections.map((sec) => {
            const isActive = activeSection === sec.name;
            const secInfo = student.sections[sec.name];
            const debtsCount = secInfo?.summary.debts_count || 0;

            return (
              <button
                key={sec.name}
                onClick={() => setActiveSection(sec.name)}
                className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <span>{sec.name}</span>
                {sec.is_active ? (
                  debtsCount > 0 && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                        isActive ? 'bg-white text-rose-600' : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {debtsCount}
                    </span>
                  )
                ) : (
                  <span className="text-[10px] opacity-75 font-normal">(план)</span>
                )}
              </button>
            );
          })}
        </div>

        {currentSecData ? (
          <div className="mt-5 space-y-6">
            
            {/* 1. Summary Cards for this section */}
            <div>
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5">
                Итоговая сводка по разделу «{activeSection}»
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 text-center">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">Долги</div>
                  <div className={`text-base font-bold ${currentSecData.summary.debts_count > 0 ? 'text-rose-600' : 'text-slate-800'}`}>
                    {currentSecData.summary.debts_count}
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">Практикум (ср)</div>
                  <div className="text-base font-bold text-slate-800">
                    {currentSecData.summary.practicum_avg ?? '—'}
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">ДЗ (ср)</div>
                  <div className="text-base font-bold text-slate-800">
                    {currentSecData.summary.homework_avg ?? '—'}
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">Теория</div>
                  <div className="text-base font-bold text-slate-800">
                    {currentSecData.summary.theory_total ?? '—'}
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">ТКР</div>
                  <div className="text-base font-bold text-slate-800">
                    {currentSecData.summary.tkr ?? '—'}
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">КР</div>
                  <div className="text-base font-bold text-slate-800">
                    {currentSecData.summary.kr ?? '—'}
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">Зачёт</div>
                  <div className="text-base font-bold text-slate-800">
                    {currentSecData.summary.credit ?? '—'}
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-200">
                  <div className="text-[11px] text-indigo-700 font-semibold">ИТОГ</div>
                  <div className="text-base font-extrabold text-indigo-700">
                    {currentSecData.summary.total ?? '—'}
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Practicums List */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Практикумы раздела ({currentSecData.practicums.length})
                </h3>
                <span className="text-xs text-slate-500">
                  {isSecActive ? (
                    <>Несдано: <strong>{currentSecData.summary.practicum_unsubmitted}</strong></>
                  ) : (
                    <span className="text-slate-400 italic">Работы ещё не проводились</span>
                  )}
                </span>
              </div>

              {!isSecActive && (
                <div className="p-3 mb-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 flex items-center space-x-2">
                  <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>
                    Раздел «{activeSection}» запланирован на будущие четверти. Практикумы ещё не сдавались и не являются задолженностями.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {currentSecData.practicums.map((p) => {
                  const isGraded = p.grade !== null && p.grade !== undefined;
                  const isFail = isGraded && p.grade! < 3;
                  const isSuccess = isGraded && p.grade! >= 3;

                  return (
                    <div
                      key={p.number}
                      className={`p-3 rounded-xl border flex items-center justify-between ${
                        !isSecActive
                          ? 'border-slate-200 bg-slate-50/50'
                          : isSuccess
                          ? 'border-emerald-200 bg-emerald-50/20'
                          : isFail
                          ? 'border-rose-200 bg-rose-50/20'
                          : 'border-slate-200 bg-slate-50/40'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          №{p.number}. {p.name}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {p.date ? `Дата: ${p.date}` : isSecActive ? 'Дата не назначена' : 'Запланирован'}
                        </div>
                      </div>

                      <div className="shrink-0">
                        {isGraded ? (
                          <span
                            className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${
                              p.grade! >= 4
                                ? 'bg-emerald-600 text-white'
                                : p.grade! === 3
                                ? 'bg-amber-500 text-white'
                                : 'bg-rose-600 text-white'
                            }`}
                          >
                            {p.grade}
                          </span>
                        ) : !isSecActive ? (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 text-slate-500 border border-slate-200">
                            План
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-rose-100 text-rose-700 border border-rose-200">
                            Не сдано
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 3. Theory & Homework */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Theory Stages */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/30">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5">
                  Устная теория (4 этапа)
                </h3>
                <div className="grid grid-cols-5 gap-2 text-center">
                  <div className="p-2 rounded-lg bg-white border border-slate-200">
                    <div className="text-[10px] text-slate-400">Этап I</div>
                    <div className="text-sm font-bold text-slate-800">{currentSecData.theory.stage_1 ?? '—'}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-white border border-slate-200">
                    <div className="text-[10px] text-slate-400">Этап II</div>
                    <div className="text-sm font-bold text-slate-800">{currentSecData.theory.stage_2 ?? '—'}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-white border border-slate-200">
                    <div className="text-[10px] text-slate-400">Этап III</div>
                    <div className="text-sm font-bold text-slate-800">{currentSecData.theory.stage_3 ?? '—'}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-white border border-slate-200">
                    <div className="text-[10px] text-slate-400">Этап IV</div>
                    <div className="text-sm font-bold text-slate-800">{currentSecData.theory.stage_4 ?? '—'}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-indigo-50 border border-indigo-200">
                    <div className="text-[10px] text-indigo-600 font-semibold">Итог</div>
                    <div className="text-sm font-bold text-indigo-700">{currentSecData.theory.total ?? '—'}</div>
                  </div>
                </div>
              </div>

              {/* Homework Scores */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/30">
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Домашние задания
                  </h3>
                  <div className="text-xs text-slate-500">
                    <span>ПРОМ-1: {currentSecData.hw_prom1 ?? '—'}</span>
                    <span className="ml-2">Общая: <strong>{currentSecData.hw_total ?? '—'}</strong></span>
                  </div>
                </div>
                
                <div className="flex flex-wrap gap-2">
                  {currentSecData.homework.map((hw) => (
                    <div
                      key={hw.lesson_number}
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs flex items-center space-x-1.5"
                    >
                      <span className="text-slate-500">Ур. {hw.lesson_number}:</span>
                      <span className="font-bold text-slate-800">{hw.grade ?? '—'}</span>
                    </div>
                  ))}
                  {currentSecData.homework.length === 0 && (
                    <div className="text-xs text-slate-400 italic">Пока нет заданий</div>
                  )}
                </div>
              </div>
            </div>

          </div>
        ) : (
          <div className="py-8 text-center text-slate-400 text-sm">
            Нет данных по разделу {activeSection}
          </div>
        )}
      </div>
    </div>
  );
};

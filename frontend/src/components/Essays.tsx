import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  Users,
  Copy,
  Check,
  Search,
  Sparkles,
  Calendar,
  Award,
  Layers,
  HelpCircle,
  FileText,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { EssayGroup, EssayMeta, FullCourseData } from '../types';

interface EssaysProps {
  data: FullCourseData;
  onSelectStudent?: (name: string) => void;
}

export const Essays: React.FC<EssaysProps> = ({ data, onSelectStudent }) => {
  const essays = useMemo(() => data.essays || [], [data.essays]);
  const activeEssayModule: EssayMeta | undefined = essays[0];

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTopic, setSelectedTopic] = useState<string>('Все темы');
  const [copiedRoster, setCopiedRoster] = useState<boolean>(false);

  // Unique topics
  const topicsList = useMemo(() => {
    if (!activeEssayModule) return ['Все темы'];
    const set = new Set<string>();
    activeEssayModule.groups.forEach((g) => set.add(g.topic));
    return ['Все темы', ...Array.from(set)];
  }, [activeEssayModule]);

  // Filter groups
  const filteredGroups = useMemo(() => {
    if (!activeEssayModule) return [];
    let list = activeEssayModule.groups;

    if (selectedTopic !== 'Все темы') {
      list = list.filter((g) => g.topic === selectedTopic);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (g) =>
          g.topic.toLowerCase().includes(q) ||
          g.members.some((m) => m.toLowerCase().includes(q)) ||
          `группа ${g.group_number}`.includes(q)
      );
    }

    return list;
  }, [activeEssayModule, selectedTopic, searchQuery]);

  // Copy distribution roster to clipboard
  const handleCopyRoster = () => {
    if (!activeEssayModule) return;
    let text = `📚 Распределение тем рефератов и проектов по физике\nРаздел: ${activeEssayModule.section} — «${activeEssayModule.title}»\nВсего групп: ${activeEssayModule.total_groups} (${activeEssayModule.total_students} учеников)\n\n`;

    activeEssayModule.groups.forEach((g) => {
      text += `Группа №${g.group_number}: «${g.topic}» (${g.members.length} чел.)\n`;
      g.members.forEach((m, idx) => {
        text += `  ${idx + 1}. ${m}\n`;
      });
      text += `\n`;
    });

    navigator.clipboard.writeText(text);
    setCopiedRoster(true);
    setTimeout(() => setCopiedRoster(false), 2500);
  };

  const getTopicColor = (topic: string) => {
    if (topic.includes('Вечный двигатель'))
      return {
        bg: 'bg-purple-50',
        border: 'border-purple-200',
        text: 'text-purple-700',
        badge: 'bg-purple-100 text-purple-800',
      };
    if (topic.includes('Паровая турбина'))
      return {
        bg: 'bg-blue-50',
        border: 'border-blue-200',
        text: 'text-blue-700',
        badge: 'bg-blue-100 text-blue-800',
      };
    if (topic.includes('Двигатель Дизеля'))
      return {
        bg: 'bg-amber-50',
        border: 'border-amber-200',
        text: 'text-amber-700',
        badge: 'bg-amber-100 text-amber-800',
      };
    return {
      bg: 'bg-emerald-50',
      border: 'border-emerald-200',
      text: 'text-emerald-700',
      badge: 'bg-emerald-100 text-emerald-800',
    };
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-indigo-600 font-bold text-xs uppercase tracking-wider mb-1">
            <BookOpen className="w-4 h-4" />
            <span>Исследовательские проекты и рефераты (10-4 класс)</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {activeEssayModule?.title || 'Рефераты и проекты по курсу физики'}
          </h2>
          <p className="text-sm text-slate-500 mt-1 max-w-2xl">
            Командная работа в группах по 1-4 человека по разделу «Термодинамика».
            Защита рефератов и презентаций запланирована по учебному плану (Урок №29).
          </p>
        </div>

        {/* Copy Roster & Meta Pill */}
        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <button
            onClick={handleCopyRoster}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
              copiedRoster
                ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 shadow-xs'
            }`}
          >
            {copiedRoster ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" />
                <span>Список скопирован!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-slate-500" />
                <span>Скопировать распределение тем</span>
              </>
            )}
          </button>

          <div className="px-3.5 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-center">
            <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
              Групп в классе
            </div>
            <div className="text-lg font-black">
              {activeEssayModule?.total_groups || 8} групп ({activeEssayModule?.total_students || 28} чел.)
            </div>
          </div>
        </div>
      </div>

      {/* Criteria & Defense Rubric Block */}
      <div className="bg-gradient-to-br from-indigo-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex items-center gap-2 text-indigo-300 font-bold text-xs uppercase tracking-wider mb-2">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>Критерии оценивания докладов и презентаций</span>
        </div>
        <h3 className="text-lg sm:text-xl font-black mb-3">
          Регламент защиты и шкала оценивания жюри
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3 mt-4">
          <div className="bg-white/10 backdrop-blur-xs p-3.5 rounded-xl border border-white/10">
            <div className="text-amber-400 font-black text-sm mb-1">1. Качество слайдов</div>
            <div className="text-xs text-indigo-100">
              Наглядность, схема теплового двигателя, графики термодинамических циклов в координатах (p-V, T-S).
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-xs p-3.5 rounded-xl border border-white/10">
            <div className="text-amber-400 font-black text-sm mb-1">2. Качество речи</div>
            <div className="text-xs text-indigo-100">
              Уверенность докладчика, свободное владение физическими терминами, чёткость ответов на вопросы аудитории.
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-xs p-3.5 rounded-xl border border-white/10">
            <div className="text-amber-400 font-black text-sm mb-1">3. Полнота доклада</div>
            <div className="text-xs text-indigo-100">
              История создания, физический принцип работы, расчёт теоретического и реального КПД, экология.
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-xs p-3.5 rounded-xl border border-white/10">
            <div className="text-amber-400 font-black text-sm mb-1">4. Примеры и факты</div>
            <div className="text-xs text-indigo-100">
              Практическое применение в промышленности и транспорте, современные модификации двигателей.
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-xs p-3.5 rounded-xl border border-white/10">
            <div className="text-amber-400 font-black text-sm mb-1">5. Тайминг</div>
            <div className="text-xs text-indigo-100">
              Соблюдение регламента: 5-7 минут на выступление группы + 3 минуты на дискуссию и вопросы жюри.
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            placeholder="Поиск по ученику, теме или номеру группы..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium"
          />
        </div>

        {/* Topic filter pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {topicsList.map((top) => (
            <button
              key={top}
              onClick={() => setSelectedTopic(top)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                selectedTopic === top
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {top}
            </button>
          ))}
        </div>
      </div>

      {/* Groups Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {filteredGroups.map((group) => {
          const colors = getTopicColor(group.topic);
          return (
            <div
              key={group.group_number}
              className={`bg-white rounded-2xl border ${colors.border} shadow-xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden`}
            >
              {/* Card Header */}
              <div className={`${colors.bg} p-4 border-b ${colors.border}`}>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-mono text-xs font-black px-2 py-0.5 rounded-md bg-white/90 text-slate-800 shadow-2xs">
                    Группа №{group.group_number}
                  </span>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${colors.badge}`}>
                    {group.members.length} {group.members.length === 1 ? 'ученик' : 'ученика'}
                  </span>
                </div>
                <h4 className="font-black text-slate-900 text-base leading-snug">
                  «{group.topic}»
                </h4>
              </div>

              {/* Members List */}
              <div className="p-4 flex-1">
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" />
                  <span>Состав команды:</span>
                </div>
                <ul className="space-y-1.5">
                  {group.members.map((member, mIdx) => (
                    <li
                      key={member}
                      onClick={() => onSelectStudent && onSelectStudent(member)}
                      className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-indigo-50/60 transition-colors cursor-pointer group"
                    >
                      <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-600 font-mono text-[10px] font-bold flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                        {mIdx + 1}
                      </span>
                      <span className="font-semibold text-xs text-slate-800 group-hover:text-indigo-700 transition-colors">
                        {member}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Card Footer: Status */}
              <div className="p-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-slate-500 font-medium">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Урок 29</span>
                </div>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                  Подготовка
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {filteredGroups.length === 0 && (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 text-slate-400">
          Групп по выбранным критериям поиска не найдено.
        </div>
      )}
    </div>
  );
};

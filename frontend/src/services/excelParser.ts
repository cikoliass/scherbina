import { read as readWorkbook, utils as xlsxUtils } from 'xlsx';
import type { WorkBook, WorkSheet, CellObject } from 'xlsx';
import type {
  ClassStats,
  ControlWorkMeta,
  ControlWorkStudentScore,
  ControlWorkTaskMeta,
  DebtItem,
  EssayGroup,
  EssayMeta,
  FullCourseData,
  HomeworkScore,
  Lesson,
  PracticumMeta,
  PracticumScore,
  SectionMeta,
  Student,
  StudentControlWorkSummary,
  StudentSectionData,
  StudentSectionSummary,
  TheoryScores,
} from '../types';

const TARGET_SECTIONS = [
  'МКТ',
  'Термодинамика',
  'Жидкости и ТТ',
  'Электростатика',
  'Постоянный ток',
] as const;

interface ControlSheetDef {
  sheet: string;
  id: string;
  type: string;
  section: string;
  title: string;
  short_title: string;
}

const CONTROL_SHEET_DEFS: ControlSheetDef[] = [
  {
    sheet: 'ТКР - 1 - МКТ',
    id: 'tkr-1',
    type: 'ТКР',
    section: 'МКТ',
    title: 'Теоретическая контрольная работа №1: Основы МКТ',
    short_title: 'ТКР-1 (МКТ)',
  },
  {
    sheet: 'КР - 1 - МКТ',
    id: 'kr-1',
    type: 'КР',
    section: 'МКТ',
    title: 'Контрольная работа №1: Основы МКТ',
    short_title: 'КР-1 (МКТ)',
  },
  {
    sheet: 'ТКР - 2 - Термодинамика',
    id: 'tkr-2',
    type: 'ТКР',
    section: 'Термодинамика',
    title: 'Теоретическая контрольная работа №2: Термодинамика',
    short_title: 'ТКР-2 (Термодинамика)',
  },
  {
    sheet: 'КР - 2 - Термодинамика',
    id: 'kr-2',
    type: 'КР',
    section: 'Термодинамика',
    title: 'Контрольная работа №2: Термодинамика',
    short_title: 'КР-2 (Термодинамика)',
  },
  {
    sheet: 'ТКР - 3 - ЖиТТ',
    id: 'tkr-3',
    type: 'ТКР',
    section: 'Жидкости и ТТ',
    title: 'Теоретическая контрольная работа №3: Жидкости и твердые тела',
    short_title: 'ТКР-3 (ЖиТТ)',
  },
  {
    sheet: 'КР - 3 - ЖиТТ',
    id: 'kr-3',
    type: 'КР',
    section: 'Жидкости и ТТ',
    title: 'Контрольная работа №3: Жидкости и твердые тела',
    short_title: 'КР-3 (ЖиТТ)',
  },
  {
    sheet: 'ТКР - 4 - Электростатика',
    id: 'tkr-4',
    type: 'ТКР',
    section: 'Электростатика',
    title: 'Теоретическая контрольная работа №4: Электростатика',
    short_title: 'ТКР-4 (Электростатика)',
  },
  {
    sheet: 'КР - 4 - Электростатика',
    id: 'kr-4',
    type: 'КР',
    section: 'Электростатика',
    title: 'Контрольная работа №4: Электростатика',
    short_title: 'КР-4 (Электростатика)',
  },
  {
    sheet: 'ТКР - 5 - Ток',
    id: 'tkr-5',
    type: 'ТКР',
    section: 'Постоянный ток',
    title: 'Теоретическая контрольная работа №5: Постоянный ток',
    short_title: 'ТКР-5 (Постоянный ток)',
  },
  {
    sheet: 'КР - 5 - Ток',
    id: 'kr-5',
    type: 'КР',
    section: 'Постоянный ток',
    title: 'Контрольная работа №5: Постоянный ток',
    short_title: 'КР-5 (Постоянный ток)',
  },
  {
    sheet: 'ТКР - 6 - ИТОГ',
    id: 'tkr-6',
    type: 'ТКР',
    section: 'Итоговая',
    title: 'Итоговая теоретическая контрольная работа за курс 10 класса',
    short_title: 'ТКР-6 (ИТОГ)',
  },
  {
    sheet: 'КР - 6 - ИТОГ',
    id: 'kr-6',
    type: 'КР',
    section: 'Итоговая',
    title: 'Итоговая контрольная работа за курс 10 класса',
    short_title: 'КР-6 (ИТОГ)',
  },
];

const SHEETS_TO_READ = [
  'ПЛАНИРОВАНИЕ',
  'Вопросы к урокам',
  'Реферат - 1',
  ...TARGET_SECTIONS,
  ...CONTROL_SHEET_DEFS.map((c) => c.sheet),
];

function getCell(ws: WorkSheet, row1: number, col1: number): CellObject | undefined {
  const addr = xlsxUtils.encode_cell({ r: row1 - 1, c: col1 - 1 });
  return ws[addr];
}

function getRawVal(ws: WorkSheet, row1: number, col1: number): unknown {
  const cell = getCell(ws, row1, col1);
  if (!cell) return null;
  if (cell.t === 'e') return cell.w ?? null;
  return cell.v ?? null;
}

function getSheetDimensions(ws: WorkSheet): { maxRow: number; maxCol: number } {
  const ref = ws['!ref'];
  if (!ref) return { maxRow: 0, maxCol: 0 };
  const range = xlsxUtils.decode_range(ref);
  return { maxRow: range.e.r + 1, maxCol: range.e.c + 1 };
}

function roundNum(val: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((val + Number.EPSILON) * factor) / factor;
}

function cleanStr(val: unknown): string | null {
  if (val === null || val === undefined) return null;
  const s = String(val).replace(/\r\n/g, '\n').trim();
  if (!s) return null;
  const low = s.toLowerCase();
  if (low === 'none' || low === 'null') return null;
  return s;
}

function cleanNum(val: unknown): number | null {
  if (val === null || val === undefined || typeof val === 'boolean') return null;
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return null;
    return roundNum(val, 2);
  }
  const s = String(val).trim().replace(',', '.');
  if (!s) return null;
  const low = s.toLowerCase();
  if (low === 'none' || low === 'null') return null;
  if (s.startsWith('#')) return null;
  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  return roundNum(n, 2);
}

function toIntStrict(val: unknown): number | null {
  if (val === null || val === undefined || typeof val === 'boolean') return null;
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return null;
    return Math.trunc(val);
  }
  const s = String(val).trim();
  if (!/^-?\d+$/.test(s)) return null;
  const n = Number.parseInt(s, 10);
  return Number.isSafeInteger(n) ? n : null;
}

function formatDateCell(ws: WorkSheet, row1: number, col1: number): string | null {
  const cell = getCell(ws, row1, col1);
  if (!cell || cell.t === 'e' || cell.v === null || cell.v === undefined) return null;

  if (cell.t === 'n' && typeof cell.v === 'number') {
    const serial = Math.floor(cell.v + 1e-6);
    const epochBase = serial > 60 ? Date.UTC(1899, 11, 30) : Date.UTC(1899, 11, 31);
    const d = new Date(epochBase + serial * 86400000);
    const dd = String(d.getUTCDate()).padStart(2, '0');
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    return `${dd}.${mm}.${d.getUTCFullYear()}`;
  }

  if (cell.t === 'd' && cell.v instanceof Date) {
    const dd = String(cell.v.getDate()).padStart(2, '0');
    const mm = String(cell.v.getMonth() + 1).padStart(2, '0');
    return `${dd}.${mm}.${cell.v.getFullYear()}`;
  }

  return cleanStr(cell.v);
}

function parseControlWorks(wb: WorkBook, studentNamesOrder: string[]): ControlWorkMeta[] {
  const controlWorks: ControlWorkMeta[] = [];

  for (const cdef of CONTROL_SHEET_DEFS) {
    const ws = wb.Sheets[cdef.sheet];
    if (!ws) continue;

    let sumCol: number | null = null;
    let gradeCol: number | null = null;
    let kindnessCol: number | null = null;
    const taskHeaders: Array<{ id: string; col: number; maxPts: number }> = [];

    for (let c = 1; c < 35; c++) {
      const val = getRawVal(ws, 1, c);
      const hStr = val !== null && val !== undefined ? String(val).trim() : '';
      if (hStr === 'СУММА') {
        sumCol = c;
      } else if (hStr === 'ОЦЕНКА') {
        gradeCol = c;
      } else if (hStr.toLowerCase().includes('доброты')) {
        kindnessCol = c;
      } else if (/^\d+$/.test(hStr)) {
        const maxPts = cleanNum(getRawVal(ws, 2, c)) || 1.0;
        taskHeaders.push({ id: hStr, col: c, maxPts });
      }
    }

    const thresholds: Record<string, number> = {};
    for (let c = 1; c < 35; c++) {
      const hVal = getRawVal(ws, 1, c);
      const hStr = hVal !== null && hVal !== undefined ? String(hVal).trim() : '';
      if (hStr === '5' || hStr === '4' || hStr === '3') {
        const thPts = cleanNum(getRawVal(ws, 3, c));
        if (thPts !== null && thPts > 0) {
          thresholds[hStr] = roundNum(thPts, 1);
        }
      }
    }

    const maxWorkScore = sumCol ? cleanNum(getRawVal(ws, 2, sumCol)) : null;

    interface RawStudentCW {
      variant: number | null;
      tasks: Record<string, number | null>;
      kindness: number | null;
      sum_score: number | null;
      grade: number | null;
    }

    const rawStudents: Record<string, RawStudentCW> = {};
    for (let r = 3; r < 35; r++) {
      const nameCell = getRawVal(ws, r, 2);
      if (!nameCell || !String(nameCell).trim()) continue;
      const stName = String(nameCell).trim();

      const varVal = toIntStrict(getRawVal(ws, r, 3));
      const tasks: Record<string, number | null> = {};
      for (const th of taskHeaders) {
        tasks[th.id] = cleanNum(getRawVal(ws, r, th.col));
      }

      rawStudents[stName] = {
        variant: varVal,
        tasks,
        kindness: kindnessCol ? cleanNum(getRawVal(ws, r, kindnessCol)) : null,
        sum_score: sumCol ? cleanNum(getRawVal(ws, r, sumCol)) : null,
        grade: gradeCol ? cleanNum(getRawVal(ws, r, gradeCol)) : null,
      };
    }

    const isConducted = Object.values(rawStudents).some(
      (d) => d.variant !== null || (d.sum_score !== null && d.sum_score > 0)
    );

    const scoresForStats: number[] = [];
    const gradesForStats: number[] = [];
    const gradesCount: Record<string, number> = { '5': 0, '4': 0, '3': 0, '2': 0, н: 0 };
    let debtsCount = 0;
    const studentScores: ControlWorkStudentScore[] = [];

    for (const stName of studentNamesOrder) {
      const d = rawStudents[stName] || {
        variant: null,
        tasks: {},
        kindness: null,
        sum_score: null,
        grade: null,
      };

      let isAbsent = false;
      let isDebt = false;
      let statusLbl = 'Запланировано';
      let grade: number | null = null;

      if (isConducted) {
        grade = d.grade;
        isAbsent = d.variant === null && (grade === null || grade === 0);
        isDebt = isAbsent || (grade !== null && grade < 3);
        if (isDebt) debtsCount += 1;

        if (isAbsent) {
          statusLbl = 'Неявка (долг)';
          gradesCount['н'] += 1;
        } else if (grade === 2) {
          statusLbl = 'Оценка 2 (пересдача)';
          gradesCount['2'] += 1;
          gradesForStats.push(2);
        } else if (grade === 3) {
          statusLbl = 'Сдано (3)';
          gradesCount['3'] += 1;
          gradesForStats.push(3);
        } else if (grade === 4) {
          statusLbl = 'Сдано (4)';
          gradesCount['4'] += 1;
          gradesForStats.push(4);
        } else if (grade === 5) {
          statusLbl = 'Сдано (5)';
          gradesCount['5'] += 1;
          gradesForStats.push(5);
        } else {
          statusLbl = 'Сдано';
        }

        if (d.sum_score !== null) {
          scoresForStats.push(d.sum_score);
        }
      }

      studentScores.push({
        student_name: stName,
        variant: isConducted ? d.variant : null,
        tasks: isConducted ? d.tasks : {},
        kindness_points: isConducted ? d.kindness : null,
        total_score: isConducted ? d.sum_score : null,
        grade,
        is_absent: isAbsent,
        is_debt: isDebt,
        status_label: statusLbl,
      });
    }

    const avgScore =
      scoresForStats.length > 0
        ? roundNum(scoresForStats.reduce((a, b) => a + b, 0) / scoresForStats.length, 1)
        : null;
    const avgGrade =
      gradesForStats.length > 0
        ? roundNum(gradesForStats.reduce((a, b) => a + b, 0) / gradesForStats.length, 2)
        : null;

    const cwTaskHeaders: ControlWorkTaskMeta[] = taskHeaders.map((t) => ({
      task_id: t.id,
      max_score: t.maxPts,
    }));

    controlWorks.push({
      id: cdef.id,
      title: cdef.title,
      short_title: cdef.short_title,
      work_type: cdef.type,
      section: cdef.section,
      sheet_name: cdef.sheet,
      is_conducted: isConducted,
      max_score: maxWorkScore,
      task_headers: cwTaskHeaders,
      thresholds,
      student_scores: studentScores,
      avg_score: avgScore,
      avg_grade: avgGrade,
      grades_count: gradesCount,
      debts_count: debtsCount,
    });
  }

  return controlWorks;
}

function parseEssays(wb: WorkBook): EssayMeta[] {
  const essays: EssayMeta[] = [];
  const ws = wb.Sheets['Реферат - 1'];
  if (!ws) return essays;

  const groups: EssayGroup[] = [];
  let currGroup: EssayGroup | null = null;

  for (let r = 2; r < 45; r++) {
    const gNumRaw = getRawVal(ws, r, 1);
    const topicRaw = getRawVal(ws, r, 2);
    const memberRaw = getRawVal(ws, r, 3);

    const gNum = toIntStrict(gNumRaw);
    if (gNum !== null) {
      currGroup = {
        group_number: gNum,
        topic: cleanStr(topicRaw) || (currGroup ? currGroup.topic : ''),
        members: [],
        essay_score: cleanNum(getRawVal(ws, r, 4)),
        presentation_score: cleanNum(getRawVal(ws, r, 5)),
        jury_score: null,
        total_score: null,
        place: null,
        final_grade: null,
      };
      groups.push(currGroup);
    }

    if (currGroup && memberRaw) {
      const mName = cleanStr(memberRaw);
      if (mName && !currGroup.members.includes(mName)) {
        currGroup.members.push(mName);
      }
    }
  }

  const validGroups = groups.filter((g) => g.members.length > 0);
  const totalStudents = validGroups.reduce((acc, g) => acc + g.members.length, 0);

  essays.push({
    id: 'essay-1',
    title: 'Рефераты и проекты: Тепловые двигатели',
    section: 'Термодинамика',
    sheet_name: 'Реферат - 1',
    is_conducted: false,
    groups: validGroups,
    total_groups: validGroups.length,
    total_students: totalStudents,
  });

  return essays;
}

export function parsePhysicsWorkbookBuffer(
  buffer: ArrayBuffer | Uint8Array,
  options: {
    md5?: string | null;
    lastModified?: string | null;
    fileName?: string;
  } = {}
): FullCourseData {
  const wb = readWorkbook(buffer, {
    type: 'array',
    cellDates: false,
    sheets: SHEETS_TO_READ,
  });

  // 0. Optional: Oral theory questions from 'Вопросы к урокам'
  const questionsByLesson: Record<number, string[]> = {};
  const wsQ = wb.Sheets['Вопросы к урокам'];
  if (wsQ) {
    const { maxRow, maxCol } = getSheetDimensions(wsQ);
    for (let c = 1; c <= maxCol; c++) {
      const num = toIntStrict(getRawVal(wsQ, 1, c));
      if (num === null) continue;
      const qList: string[] = [];
      for (let r = 5; r <= maxRow; r++) {
        const qText = cleanStr(getRawVal(wsQ, r, c));
        if (qText) qList.push(qText);
      }
      if (qList.length > 0) {
        questionsByLesson[num] = qList;
      }
    }
  }

  // 1. Parse ПЛАНИРОВАНИЕ
  const wsPlan = wb.Sheets['ПЛАНИРОВАНИЕ'];
  if (!wsPlan) {
    throw new Error('В Excel-файле отсутствует лист "ПЛАНИРОВАНИЕ"');
  }

  const sectionsMeta: SectionMeta[] = [];
  const secNameToMeta: Record<string, SectionMeta> = {};

  for (let r = 2; r < 7; r++) {
    const name = cleanStr(getRawVal(wsPlan, r, 1));
    if (!name) continue;
    const meta: SectionMeta = {
      name,
      lesson_count: toIntStrict(getRawVal(wsPlan, r, 2)) || 0,
      first_lesson: toIntStrict(getRawVal(wsPlan, r, 3)) || 0,
      last_lesson: toIntStrict(getRawVal(wsPlan, r, 4)) || 0,
      written_hw_count: toIntStrict(getRawVal(wsPlan, r, 5)) || 0,
      practicum_count: toIntStrict(getRawVal(wsPlan, r, 6)) || 0,
      is_active: false,
      practicums: [],
    };
    sectionsMeta.push(meta);
    secNameToMeta[name] = meta;
  }

  const pracColsMap: Record<string, [number, number]> = {
    МКТ: [13, 14],
    Термодинамика: [15, 16],
    'Жидкости и ТТ': [17, 18],
    Электростатика: [19, 20],
    'Постоянный ток': [21, 22],
  };

  const practicumsBySecNum: Record<string, Record<number, PracticumMeta>> = {
    МКТ: {},
    Термодинамика: {},
    'Жидкости и ТТ': {},
    Электростатика: {},
    'Постоянный ток': {},
  };

  for (const [secName, [cName, cDate]] of Object.entries(pracColsMap)) {
    let r = 2;
    let pNum = 1;
    while (r <= 35) {
      const pName = cleanStr(getRawVal(wsPlan, r, cName));
      const pDate = formatDateCell(wsPlan, r, cDate);
      if (!pName) break;
      const pm: PracticumMeta = {
        number: pNum,
        section: secName,
        name: pName,
        date: pDate,
      };
      practicumsBySecNum[secName][pNum] = pm;
      if (secNameToMeta[secName]) {
        secNameToMeta[secName].practicums.push(pm);
      }
      r += 1;
      pNum += 1;
    }
  }

  const lessons: Lesson[] = [];
  const lessonsByNum: Record<number, Lesson> = {};

  for (let r = 2; r < 90; r++) {
    const num = toIntStrict(getRawVal(wsPlan, r, 26));
    if (num === null) continue;

    const lesson: Lesson = {
      number: num,
      section: cleanStr(getRawVal(wsPlan, r, 27)) || '',
      topic: cleanStr(getRawVal(wsPlan, r, 28)) || `Урок ${num}`,
      oral_hw: cleanStr(getRawVal(wsPlan, r, 29)),
      written_hw: cleanStr(getRawVal(wsPlan, r, 30)),
      prep: cleanStr(getRawVal(wsPlan, r, 31)),
      combined_hw: cleanStr(getRawVal(wsPlan, r, 32)),
      date: formatDateCell(wsPlan, r, 33),
      questions: questionsByLesson[num] || [],
    };
    lessons.push(lesson);
    lessonsByNum[num] = lesson;
  }

  // 2. Parse 5 Section Sheets
  const studentNamesOrder: string[] = [];
  const studentsData: Record<string, Record<string, StudentSectionData>> = {};

  for (const secName of TARGET_SECTIONS) {
    const ws = wb.Sheets[secName];
    if (!ws) continue;

    const { maxCol } = getSheetDimensions(ws);
    const row1: unknown[] = [];
    for (let c = 1; c <= maxCol; c++) {
      row1.push(getRawVal(ws, 1, c));
    }

    let summaryEnd: number | null = null;
    let practicumStart: number | null = null;
    let practicumEnd: number | null = null;
    const theoryColMap: Record<string, number> = {};
    let debtsStart: number | null = null;
    let debtsEnd: number | null = null;
    let hwStart: number | null = null;
    let hwEnd: number | null = null;

    for (let idx = 0; idx < row1.length; idx++) {
      const cIdx = idx + 1;
      const val = row1[idx];
      const sVal = val !== null && val !== undefined ? String(val).trim() : '';
      const sUpper = sVal.toUpperCase();

      if (sUpper === 'ИТОГ' && summaryEnd === null) {
        summaryEnd = cIdx;
        continue;
      }
      if (sUpper === 'ПРАКТИКУМ' && summaryEnd !== null && practicumStart === null) {
        practicumStart = cIdx;
        continue;
      }
      if (sUpper === 'ИТОГ' && practicumStart !== null && practicumEnd === null) {
        practicumEnd = cIdx;
        continue;
      }
      if (sUpper === 'ДОЛГИ' && practicumEnd !== null && debtsStart === null) {
        debtsStart = cIdx;
        continue;
      }
      if (sUpper === 'ДОЛГИ' && debtsStart !== null && debtsEnd === null && cIdx > debtsStart) {
        debtsEnd = cIdx;
        continue;
      }
      if (sUpper === 'ДОМАШНИЕ ЗАДАНИЯ' && hwStart === null) {
        hwStart = cIdx;
        continue;
      }
      if (sUpper === 'ОБЩАЯ ОЦЕНКА' && hwStart !== null && hwEnd === null) {
        hwEnd = cIdx;
        continue;
      }
    }

    if (summaryEnd === null) summaryEnd = 11;
    if (practicumStart === null) practicumStart = 16;
    if (practicumEnd === null) practicumEnd = 29;
    if (debtsStart === null) debtsStart = 48;
    if (debtsEnd === null) debtsEnd = 65;
    if (hwStart === null) hwStart = 76;
    if (hwEnd === null) hwEnd = maxCol;

    const sumCols: Record<string, number> = {};
    for (let c = 1; c <= summaryEnd; c++) {
      const h = String(row1[c - 1] ?? '').trim().toUpperCase();
      if (h.includes('ДОЛГ')) sumCols.debts = c;
      else if (h.includes('ПРАКТ')) sumCols.practicum = c;
      else if (h === 'ДЗ') sumCols.homework = c;
      else if (h.includes('ТЕОР')) sumCols.theory = c;
      else if (h.includes('ТКР')) sumCols.tkr = c;
      else if (h.includes('КР') && !h.includes('ТКР')) sumCols.kr = c;
      else if (h.includes('РЕФЕР')) sumCols.referat = c;
      else if (h.includes('ЗАДАН')) sumCols.assignment = c;
      else if (h.includes('ЗАЧ')) sumCols.credit = c;
      else if (h === 'ИТОГ') sumCols.total = c;
    }

    const pracCols: Array<[number, number]> = [];
    const pracTotalCol = practicumEnd;
    for (let c = practicumStart + 1; c < practicumEnd - 1; c++) {
      const num = toIntStrict(row1[c - 1]);
      if (num !== null) pracCols.push([num, c]);
    }

    for (let c = practicumEnd + 1; c < debtsStart; c++) {
      const h = String(row1[c - 1] ?? '').trim();
      const hUp = h.toUpperCase();
      if (h === 'I') theoryColMap.stage_1 = c;
      else if (h === 'II') theoryColMap.stage_2 = c;
      else if (h === 'III') theoryColMap.stage_3 = c;
      else if (h === 'IV') theoryColMap.stage_4 = c;
      else if (hUp.includes('ТЕОР')) theoryColMap.total = c;
    }

    const debtCols: Array<[number, number]> = [];
    for (let c = debtsStart + 1; c < debtsEnd; c++) {
      const lNum = toIntStrict(row1[c - 1]);
      if (lNum !== null) debtCols.push([lNum, c]);
    }

    const hwLessonCols: Array<[number, number]> = [];
    const hwPromCols: Record<string, number> = {};
    for (let c = hwStart + 1; c <= hwEnd; c++) {
      const h = String(row1[c - 1] ?? '').trim();
      const hUp = h.toUpperCase();
      if (hUp.includes('ПРОМ-1')) hwPromCols.prom1 = c;
      else if (hUp.includes('ПРОМ-2')) hwPromCols.prom2 = c;
      else if (hUp.includes('ПРОМ-3')) hwPromCols.prom3 = c;
      else if (hUp.includes('ОБЩ')) hwPromCols.total = c;
      else {
        const lNum = toIntStrict(h);
        if (lNum !== null) hwLessonCols.push([lNum, c]);
      }
    }

    let sectionHasGrades = false;
    let rScan = 2;
    while (true) {
      const stTest = getRawVal(ws, rScan, 2);
      if (!stTest || !String(stTest).trim()) break;
      for (const [, cIdx] of pracCols) {
        if (cleanNum(getRawVal(ws, rScan, cIdx)) !== null) {
          sectionHasGrades = true;
          break;
        }
      }
      if (sectionHasGrades) break;
      rScan += 1;
    }

    if (secNameToMeta[secName]) {
      secNameToMeta[secName].is_active = sectionHasGrades;
    }

    let r = 2;
    while (true) {
      const nameVal = getRawVal(ws, r, 2);
      if (!nameVal || !String(nameVal).trim()) break;
      const studentName = String(nameVal).trim();

      if (!studentNamesOrder.includes(studentName)) {
        studentNamesOrder.push(studentName);
      }
      if (!studentsData[studentName]) {
        studentsData[studentName] = {};
      }

      const pScores: PracticumScore[] = [];
      let unsubInSec = 0;
      for (const [pNum, cIdx] of pracCols) {
        const gVal = cleanNum(getRawVal(ws, r, cIdx));
        const pMeta = practicumsBySecNum[secName]?.[pNum];
        const pName = pMeta ? pMeta.name : `Практикум ${pNum}`;
        const pDate = pMeta ? pMeta.date : null;

        let isDebt = false;
        let statusStr = 'planned';
        if (sectionHasGrades) {
          isDebt = gVal === null || gVal < 3.0;
          statusStr = isDebt ? 'debt' : 'graded';
          if (isDebt) unsubInSec += 1;
        }

        pScores.push({
          number: pNum,
          name: pName,
          date: pDate,
          grade: gVal,
          is_debt: isDebt,
          status: statusStr,
        });
      }

      const debtsCntVal = getRawVal(ws, r, sumCols.debts ?? 3);
      const summaryDebtsCount = Math.trunc(cleanNum(debtsCntVal) || 0);

      const pUnsub = sectionHasGrades ? unsubInSec : 0;
      const pAvg =
        cleanNum(getRawVal(ws, r, pracTotalCol)) ||
        cleanNum(getRawVal(ws, r, sumCols.practicum ?? 4));
      const hwAvg = cleanNum(getRawVal(ws, r, sumCols.homework ?? 5));
      const theoryTot =
        cleanNum(getRawVal(ws, r, theoryColMap.total ?? 46)) ||
        cleanNum(getRawVal(ws, r, sumCols.theory ?? 6));
      const tkrVal = cleanNum(getRawVal(ws, r, sumCols.tkr ?? 7));
      const krVal = cleanNum(getRawVal(ws, r, sumCols.kr ?? 8));
      const refVal =
        sumCols.referat !== undefined ? cleanNum(getRawVal(ws, r, sumCols.referat)) : null;
      const asgnVal = cleanNum(getRawVal(ws, r, sumCols.assignment ?? 9));
      const creditVal = cleanStr(getRawVal(ws, r, sumCols.credit ?? 10));
      const totalVal = cleanNum(getRawVal(ws, r, sumCols.total ?? 11));

      const summary: StudentSectionSummary = {
        debts_count: summaryDebtsCount,
        practicum_avg: pAvg,
        practicum_unsubmitted: pUnsub,
        homework_avg: hwAvg,
        theory_total: theoryTot,
        tkr: tkrVal,
        kr: krVal,
        referat: refVal,
        assignment: asgnVal,
        credit: creditVal,
        total: totalVal,
      };

      const tScores: TheoryScores = {
        stage_1: cleanNum(getRawVal(ws, r, theoryColMap.stage_1 ?? 42)),
        stage_2: cleanNum(getRawVal(ws, r, theoryColMap.stage_2 ?? 43)),
        stage_3: cleanNum(getRawVal(ws, r, theoryColMap.stage_3 ?? 44)),
        stage_4: cleanNum(getRawVal(ws, r, theoryColMap.stage_4 ?? 45)),
        total: theoryTot,
      };

      const debtsList: DebtItem[] = [];
      for (const [lNum, cIdx] of debtCols) {
        const rawDebt = getRawVal(ws, r, cIdx);
        const sDebt = rawDebt !== null && rawDebt !== undefined ? String(rawDebt).trim() : '';
        if (['D', 'нD', 'd', 'нд', 'НD', 'Нd'].includes(sDebt)) {
          const normalizedStatus: 'D' | 'нD' = sDebt.toLowerCase().includes('н') ? 'нD' : 'D';
          const statusLbl =
            normalizedStatus === 'нD'
              ? 'Незакрытый / пропущенный долг'
              : 'Долг / незачёт (пересдача)';
          const lObj = lessonsByNum[lNum];
          debtsList.push({
            lesson_number: lNum,
            section: secName,
            status: normalizedStatus,
            status_label: statusLbl,
            topic: lObj ? lObj.topic : `Урок ${lNum}`,
            date: lObj ? lObj.date : null,
            written_hw: lObj ? lObj.written_hw : null,
            oral_hw: lObj ? lObj.oral_hw : null,
            prep: lObj ? lObj.prep : null,
            combined_hw: lObj ? lObj.combined_hw : null,
          });
        }
      }

      summary.debts_count = Math.max(summary.debts_count, debtsList.length);

      const hwScores: HomeworkScore[] = [];
      for (const [lNum, cIdx] of hwLessonCols) {
        const hwG = cleanNum(getRawVal(ws, r, cIdx));
        const lObj = lessonsByNum[lNum];
        hwScores.push({
          lesson_number: lNum,
          topic: lObj ? lObj.topic : null,
          date: lObj ? lObj.date : null,
          tasks: lObj ? lObj.written_hw : null,
          grade: hwG,
        });
      }

      const prom1 = cleanNum(getRawVal(ws, r, hwPromCols.prom1 ?? 84));
      const prom2 = cleanNum(getRawVal(ws, r, hwPromCols.prom2 ?? 85));
      const prom3 =
        hwPromCols.prom3 !== undefined ? cleanNum(getRawVal(ws, r, hwPromCols.prom3)) : null;
      const hwTot = cleanNum(getRawVal(ws, r, hwPromCols.total ?? 86)) || hwAvg;

      studentsData[studentName][secName] = {
        summary,
        practicums: pScores,
        theory: tScores,
        debts: debtsList,
        homework: hwScores,
        hw_prom1: prom1,
        hw_prom2: prom2,
        hw_prom3: prom3,
        hw_total: hwTot,
      };

      r += 1;
    }
  }

  // 3. Control Works & Essays
  const controlWorks = parseControlWorks(wb, studentNamesOrder);
  const essays = parseEssays(wb);

  const studentToEssay: Record<string, [number, string]> = {};
  for (const ess of essays) {
    for (const g of ess.groups) {
      for (const m of g.members) {
        studentToEssay[m] = [g.group_number, g.topic];
      }
    }
  }

  const studentToCw: Record<string, StudentControlWorkSummary[]> = {};
  for (const s of studentNamesOrder) studentToCw[s] = [];
  for (const cw of controlWorks) {
    for (const sc of cw.student_scores) {
      if (studentToCw[sc.student_name]) {
        studentToCw[sc.student_name].push({
          work_id: cw.id,
          work_title: cw.title,
          work_type: cw.work_type,
          section: cw.section,
          variant: sc.variant,
          total_score: sc.total_score,
          max_score: cw.max_score,
          grade: sc.grade,
          is_absent: sc.is_absent,
          is_debt: sc.is_debt,
          status_label: sc.status_label,
        });
      }
    }
  }

  // 4. Assemble Student Models & Class Statistics
  const studentsList: Student[] = [];
  let totalActiveDebts = 0;
  let studentsWithDebts = 0;
  let totalUnsubmittedPracticums = 0;
  const debtsBySec: Record<string, number> = {
    МКТ: 0,
    Термодинамика: 0,
    'Жидкости и ТТ': 0,
    Электростатика: 0,
    'Постоянный ток': 0,
  };
  let practicumGradeSum = 0;
  let practicumGradeCount = 0;

  for (const sName of studentNamesOrder) {
    const sSections = studentsData[sName] || {};
    const allDebtsForStudent: DebtItem[] = [];
    let totDebts = 0;
    let unsubPrac = 0;

    for (const [sec, sSecData] of Object.entries(sSections)) {
      allDebtsForStudent.push(...sSecData.debts);
      totDebts += sSecData.debts.length;
      debtsBySec[sec] = (debtsBySec[sec] || 0) + sSecData.debts.length;
      unsubPrac += sSecData.summary.practicum_unsubmitted;
      if (
        sSecData.summary.practicum_avg !== null &&
        sSecData.summary.practicum_avg !== undefined
      ) {
        practicumGradeSum += sSecData.summary.practicum_avg;
        practicumGradeCount += 1;
      }
    }

    if (totDebts > 0) studentsWithDebts += 1;
    totalActiveDebts += totDebts;
    totalUnsubmittedPracticums += unsubPrac;

    const essInfo = studentToEssay[sName];

    studentsList.push({
      name: sName,
      total_debts: totDebts,
      unsubmitted_practicums: unsubPrac,
      all_debts: allDebtsForStudent,
      sections: sSections,
      control_works: studentToCw[sName] || [],
      essay_group_number: essInfo ? essInfo[0] : null,
      essay_topic: essInfo ? essInfo[1] : null,
    });
  }

  const avgPrac =
    practicumGradeCount > 0 ? roundNum(practicumGradeSum / practicumGradeCount, 2) : null;

  const stats: ClassStats = {
    total_students: studentsList.length,
    students_with_debts: studentsWithDebts,
    total_active_debts: totalActiveDebts,
    total_unsubmitted_practicums: totalUnsubmittedPracticums,
    practicum_class_avg: avgPrac,
    debts_by_section: debtsBySec,
  };

  return {
    last_modified: options.lastModified ?? null,
    md5: options.md5 ?? null,
    file_name: options.fileName || '2026-2027 - Физика - 10-4.xlsx',
    parsed_at: new Date().toISOString(),
    sections: sectionsMeta,
    lessons,
    students: studentsList,
    control_works: controlWorks,
    essays,
    stats,
  };
}

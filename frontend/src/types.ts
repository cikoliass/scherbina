export interface Lesson {
  number: number;
  section: string;
  topic: string;
  oral_hw?: string | null;
  written_hw?: string | null;
  prep?: string | null;
  combined_hw?: string | null;
  date?: string | null;
  questions?: string[];
}

export interface PracticumMeta {
  number: number;
  section: string;
  name: string;
  date?: string | null;
}

export interface SectionMeta {
  name: string;
  lesson_count: number;
  first_lesson: number;
  last_lesson: number;
  written_hw_count: number;
  practicum_count: number;
  is_active?: boolean;
  practicums: PracticumMeta[];
}

export interface DebtItem {
  lesson_number: number;
  section: string;
  status: 'D' | 'нD';
  status_label: string;
  topic: string;
  date?: string | null;
  written_hw?: string | null;
  oral_hw?: string | null;
  prep?: string | null;
  combined_hw?: string | null;
}

export interface PracticumScore {
  number: number;
  name: string;
  date?: string | null;
  grade?: number | null;
  is_debt: boolean;
  status?: string;
}

export interface TheoryScores {
  stage_1?: number | null;
  stage_2?: number | null;
  stage_3?: number | null;
  stage_4?: number | null;
  total?: number | null;
}

export interface HomeworkScore {
  lesson_number: number;
  topic?: string | null;
  date?: string | null;
  tasks?: string | null;
  grade?: number | null;
}

export interface StudentSectionSummary {
  debts_count: number;
  practicum_avg?: number | null;
  practicum_unsubmitted: number;
  homework_avg?: number | null;
  theory_total?: number | null;
  tkr?: number | null;
  kr?: number | null;
  referat?: number | null;
  assignment?: number | null;
  credit?: string | number | null;
  total?: number | null;
}

export interface StudentSectionData {
  summary: StudentSectionSummary;
  practicums: PracticumScore[];
  theory: TheoryScores;
  debts: DebtItem[];
  homework: HomeworkScore[];
  hw_prom1?: number | null;
  hw_prom2?: number | null;
  hw_prom3?: number | null;
  hw_total?: number | null;
}

export interface Student {
  name: string;
  total_debts: number;
  unsubmitted_practicums: number;
  all_debts: DebtItem[];
  sections: Record<string, StudentSectionData>;
}

export interface ClassStats {
  total_students: number;
  students_with_debts: number;
  total_active_debts: number;
  total_unsubmitted_practicums: number;
  practicum_class_avg?: number | null;
  debts_by_section: Record<string, number>;
}

export interface FullCourseData {
  last_modified?: string | null;
  md5?: string | null;
  file_name: string;
  parsed_at: string;
  sections: SectionMeta[];
  lessons: Lesson[];
  students: Student[];
  stats: ClassStats;
}

export type SectionName = 'МКТ' | 'Термодинамика' | 'Жидкости и ТТ' | 'Электростатика' | 'Постоянный ток';

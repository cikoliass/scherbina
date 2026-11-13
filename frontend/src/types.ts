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

export interface StudentControlWorkSummary {
  work_id: string;
  work_title: string;
  work_type: string;
  section: string;
  variant?: number | null;
  total_score?: number | null;
  max_score?: number | null;
  grade?: number | null;
  is_absent: boolean;
  is_debt: boolean;
  status_label: string;
}

export interface ControlWorkTaskMeta {
  task_id: string;
  max_score: number;
}

export interface ControlWorkStudentScore {
  student_name: string;
  variant?: number | null;
  tasks: Record<string, number | null>;
  kindness_points?: number | null;
  total_score?: number | null;
  grade?: number | null;
  is_absent: boolean;
  is_debt: boolean;
  status_label: string;
}

export interface ControlWorkMeta {
  id: string;
  title: string;
  short_title: string;
  work_type: string;
  section: string;
  sheet_name: string;
  is_conducted: boolean;
  max_score?: number | null;
  task_headers: ControlWorkTaskMeta[];
  thresholds: Record<string, number>;
  student_scores: ControlWorkStudentScore[];
  avg_score?: number | null;
  avg_grade?: number | null;
  grades_count: Record<string, number>;
  debts_count: number;
}

export interface EssayGroup {
  group_number: number;
  topic: string;
  members: string[];
  essay_score?: number | null;
  presentation_score?: number | null;
  jury_score?: number | null;
  total_score?: number | null;
  place?: number | null;
  final_grade?: number | null;
}

export interface EssayMeta {
  id: string;
  title: string;
  section: string;
  sheet_name: string;
  is_conducted: boolean;
  groups: EssayGroup[];
  total_groups: number;
  total_students: number;
}

export interface Student {
  name: string;
  total_debts: number;
  unsubmitted_practicums: number;
  all_debts: DebtItem[];
  sections: Record<string, StudentSectionData>;
  control_works?: StudentControlWorkSummary[];
  essay_topic?: string | null;
  essay_group_number?: number | null;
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
  control_works?: ControlWorkMeta[];
  essays?: EssayMeta[];
  stats: ClassStats;
}

export type SectionName = 'МКТ' | 'Термодинамика' | 'Жидкости и ТТ' | 'Электростатика' | 'Постоянный ток';

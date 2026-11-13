from __future__ import annotations
import datetime
from typing import Any, Dict, List, Optional, Tuple, Union
import openpyxl

from .models import (
    Lesson,
    PracticumMeta,
    SectionMeta,
    DebtItem,
    PracticumScore,
    TheoryScores,
    HomeworkScore,
    StudentSectionSummary,
    StudentSectionData,
    ControlWorkTaskMeta,
    ControlWorkStudentScore,
    ControlWorkMeta,
    StudentControlWorkSummary,
    EssayGroup,
    EssayMeta,
    Student,
    ClassStats,
    FullCourseData,
)

TARGET_SECTIONS = [
    "МКТ",
    "Термодинамика",
    "Жидкости и ТТ",
    "Электростатика",
    "Постоянный ток",
]


def _format_date(val: Any) -> Optional[str]:
    """Convert Excel date cell or string into standardized YYYY-MM-DD or DD.MM.YYYY string."""
    if val is None:
        return None
    if isinstance(val, (datetime.datetime, datetime.date)):
        return val.strftime("%d.%m.%Y")
    s = str(val).strip()
    if not s or s.lower() in ("none", "null", ""):
        return None
    return s


def _clean_str(val: Any) -> Optional[str]:
    """Clean string cell value."""
    if val is None:
        return None
    s = str(val).strip()
    if not s or s.lower() in ("none", "null", ""):
        return None
    return s


def _clean_num(val: Any) -> Optional[float]:
    """Clean numeric cell value, handling None, empty string, formulas, and errors."""
    if val is None:
        return None
    if isinstance(val, (int, float)):
        if val != val:  # NaN
            return None
        return round(float(val), 2)
    s = str(val).strip().replace(",", ".")
    if not s or s.lower() in ("none", "null", ""):
        return None
    if s.startswith("#"):
        return None
    try:
        f = float(s)
        if f != f:
            return None
        return round(f, 2)
    except ValueError:
        return None


CONTROL_SHEET_DEFS = [
    {
        "sheet": "ТКР - 1 - МКТ",
        "id": "tkr-1",
        "type": "ТКР",
        "section": "МКТ",
        "title": "Теоретическая контрольная работа №1: Основы МКТ",
        "short_title": "ТКР-1 (МКТ)",
    },
    {
        "sheet": "КР - 1 - МКТ",
        "id": "kr-1",
        "type": "КР",
        "section": "МКТ",
        "title": "Контрольная работа №1: Основы МКТ",
        "short_title": "КР-1 (МКТ)",
    },
    {
        "sheet": "ТКР - 2 - Термодинамика",
        "id": "tkr-2",
        "type": "ТКР",
        "section": "Термодинамика",
        "title": "Теоретическая контрольная работа №2: Термодинамика",
        "short_title": "ТКР-2 (Термодинамика)",
    },
    {
        "sheet": "КР - 2 - Термодинамика",
        "id": "kr-2",
        "type": "КР",
        "section": "Термодинамика",
        "title": "Контрольная работа №2: Термодинамика",
        "short_title": "КР-2 (Термодинамика)",
    },
    {
        "sheet": "ТКР - 3 - ЖиТТ",
        "id": "tkr-3",
        "type": "ТКР",
        "section": "Жидкости и ТТ",
        "title": "Теоретическая контрольная работа №3: Жидкости и твердые тела",
        "short_title": "ТКР-3 (ЖиТТ)",
    },
    {
        "sheet": "КР - 3 - ЖиТТ",
        "id": "kr-3",
        "type": "КР",
        "section": "Жидкости и ТТ",
        "title": "Контрольная работа №3: Жидкости и твердые тела",
        "short_title": "КР-3 (ЖиТТ)",
    },
    {
        "sheet": "ТКР - 4 - Электростатика",
        "id": "tkr-4",
        "type": "ТКР",
        "section": "Электростатика",
        "title": "Теоретическая контрольная работа №4: Электростатика",
        "short_title": "ТКР-4 (Электростатика)",
    },
    {
        "sheet": "КР - 4 - Электростатика",
        "id": "kr-4",
        "type": "КР",
        "section": "Электростатика",
        "title": "Контрольная работа №4: Электростатика",
        "short_title": "КР-4 (Электростатика)",
    },
    {
        "sheet": "ТКР - 5 - Ток",
        "id": "tkr-5",
        "type": "ТКР",
        "section": "Постоянный ток",
        "title": "Теоретическая контрольная работа №5: Постоянный ток",
        "short_title": "ТКР-5 (Постоянный ток)",
    },
    {
        "sheet": "КР - 5 - Ток",
        "id": "kr-5",
        "type": "КР",
        "section": "Постоянный ток",
        "title": "Контрольная работа №5: Постоянный ток",
        "short_title": "КР-5 (Постоянный ток)",
    },
    {
        "sheet": "ТКР - 6 - ИТОГ",
        "id": "tkr-6",
        "type": "ТКР",
        "section": "Итоговая",
        "title": "Итоговая теоретическая контрольная работа за курс 10 класса",
        "short_title": "ТКР-6 (ИТОГ)",
    },
    {
        "sheet": "КР - 6 - ИТОГ",
        "id": "kr-6",
        "type": "КР",
        "section": "Итоговая",
        "title": "Итоговая контрольная работа за курс 10 класса",
        "short_title": "КР-6 (ИТОГ)",
    },
]


def parse_control_works(wb: openpyxl.Workbook, student_names_order: List[str]) -> List[ControlWorkMeta]:
    """Parse all control works (ТКР and КР) across all course sections."""
    control_works: List[ControlWorkMeta] = []
    
    for cdef in CONTROL_SHEET_DEFS:
        sheet_name = cdef["sheet"]
        if sheet_name not in wb.sheetnames:
            continue
        ws = wb[sheet_name]
        
        # Scan header row 1
        sum_col = None
        grade_col = None
        kindness_col = None
        task_headers: List[Tuple[str, int, float]] = []
        
        for c in range(1, 35):
            val = ws.cell(1, c).value
            h_str = str(val).strip() if val is not None else ""
            if h_str == "СУММА":
                sum_col = c
            elif h_str == "ОЦЕНКА":
                grade_col = c
            elif "доброты" in h_str.lower():
                kindness_col = c
            elif h_str.isdigit():
                max_pts = _clean_num(ws.cell(2, c).value) or 1.0
                task_headers.append((h_str, c, max_pts))
                
        # Thresholds
        thresholds: Dict[str, float] = {}
        for c in range(1, 35):
            h_val = ws.cell(1, c).value
            if h_val in (5, 4, 3, "5", "4", "3"):
                th_pts = _clean_num(ws.cell(3, c).value)
                if th_pts is not None and th_pts > 0:
                    thresholds[str(h_val)] = round(th_pts, 1)

        max_work_score = _clean_num(ws.cell(2, sum_col).value) if sum_col else None
        
        # Parse raw student rows
        raw_students: Dict[str, Dict[str, Any]] = {}
        for r in range(3, 35):
            name_cell = ws.cell(r, 2).value
            if not name_cell or not str(name_cell).strip():
                continue
            st_name = str(name_cell).strip()
            
            var_raw = ws.cell(r, 3).value
            try:
                var_val = int(var_raw) if var_raw is not None else None
            except:
                var_val = None
                
            tasks: Dict[str, Optional[float]] = {}
            for t_num, c_idx, _ in task_headers:
                t_score = _clean_num(ws.cell(r, c_idx).value)
                tasks[t_num] = t_score
                
            kindness = _clean_num(ws.cell(r, kindness_col).value) if kindness_col else None
            sum_score = _clean_num(ws.cell(r, sum_col).value) if sum_col else None
            grade = _clean_num(ws.cell(r, grade_col).value) if grade_col else None
            
            raw_students[st_name] = {
                "variant": var_val,
                "tasks": tasks,
                "kindness": kindness,
                "sum_score": sum_score,
                "grade": grade,
            }

        # Check if conducted: at least one real variant or sum_score > 0
        is_conducted = any(
            d["variant"] is not None or (d["sum_score"] is not None and d["sum_score"] > 0)
            for d in raw_students.values()
        )
        
        scores_for_stats: List[float] = []
        grades_for_stats: List[float] = []
        grades_count = {"5": 0, "4": 0, "3": 0, "2": 0, "н": 0}
        debts_count = 0
        student_scores: List[ControlWorkStudentScore] = []
        
        # Build student scores according to canonical order
        for st_name in student_names_order:
            d = raw_students.get(st_name, {
                "variant": None, "tasks": {}, "kindness": None, "sum_score": None, "grade": None
            })
            
            if is_conducted:
                grade = d["grade"]
                is_absent = (d["variant"] is None and (grade is None or grade == 0))
                is_debt = is_absent or (grade is not None and grade < 3)
                if is_debt:
                    debts_count += 1
                if is_absent:
                    status_lbl = "Неявка (долг)"
                    grades_count["н"] += 1
                elif grade == 2:
                    status_lbl = "Оценка 2 (пересдача)"
                    grades_count["2"] += 1
                    grades_for_stats.append(2)
                elif grade == 3:
                    status_lbl = "Сдано (3)"
                    grades_count["3"] += 1
                    grades_for_stats.append(3)
                elif grade == 4:
                    status_lbl = "Сдано (4)"
                    grades_count["4"] += 1
                    grades_for_stats.append(4)
                elif grade == 5:
                    status_lbl = "Сдано (5)"
                    grades_count["5"] += 1
                    grades_for_stats.append(5)
                else:
                    status_lbl = "Сдано"

                if d["sum_score"] is not None:
                    scores_for_stats.append(d["sum_score"])
            else:
                is_absent = False
                is_debt = False
                status_lbl = "Запланировано"
                grade = None

            student_scores.append(ControlWorkStudentScore(
                student_name=st_name,
                variant=d["variant"] if is_conducted else None,
                tasks=d["tasks"] if is_conducted else {},
                kindness_points=d["kindness"] if is_conducted else None,
                total_score=d["sum_score"] if is_conducted else None,
                grade=grade,
                is_absent=is_absent,
                is_debt=is_debt,
                status_label=status_lbl,
            ))

        avg_score = round(sum(scores_for_stats) / len(scores_for_stats), 1) if scores_for_stats else None
        avg_grade = round(sum(grades_for_stats) / len(grades_for_stats), 2) if grades_for_stats else None

        control_works.append(ControlWorkMeta(
            id=cdef["id"],
            title=cdef["title"],
            short_title=cdef["short_title"],
            work_type=cdef["type"],
            section=cdef["section"],
            sheet_name=sheet_name,
            is_conducted=is_conducted,
            max_score=max_work_score,
            task_headers=[ControlWorkTaskMeta(task_id=t[0], max_score=t[2]) for t in task_headers],
            thresholds=thresholds,
            student_scores=student_scores,
            avg_score=avg_score,
            avg_grade=avg_grade,
            grades_count=grades_count,
            debts_count=debts_count,
        ))

    return control_works


def parse_essays(wb: openpyxl.Workbook) -> List[EssayMeta]:
    """Parse research essay and project assignments (Реферат - 1)."""
    essays: List[EssayMeta] = []
    if "Реферат - 1" in wb.sheetnames:
        ws = wb["Реферат - 1"]
        groups: List[Dict[str, Any]] = []
        curr_group: Optional[Dict[str, Any]] = None
        for r in range(2, 45):
            g_num_raw = ws.cell(r, 1).value
            topic_raw = ws.cell(r, 2).value
            member_raw = ws.cell(r, 3).value
            
            if g_num_raw is not None:
                try:
                    g_num = int(g_num_raw)
                    curr_group = {
                        "group_number": g_num,
                        "topic": _clean_str(topic_raw) or (curr_group["topic"] if curr_group else ""),
                        "members": [],
                        "essay_score": _clean_num(ws.cell(r, 4).value),
                        "presentation_score": _clean_num(ws.cell(r, 5).value),
                        "jury_score": None,
                        "total_score": None,
                        "place": None,
                        "final_grade": None,
                    }
                    groups.append(curr_group)
                except (ValueError, TypeError):
                    pass
            if curr_group and member_raw:
                m_name = _clean_str(member_raw)
                if m_name and m_name not in curr_group["members"]:
                    curr_group["members"].append(m_name)
                    
        valid_groups = [g for g in groups if len(g["members"]) > 0]
        group_models = [EssayGroup(**g) for g in valid_groups]
        total_students = sum(len(g.members) for g in group_models)
        
        essays.append(EssayMeta(
            id="essay-1",
            title="Рефераты и проекты: Тепловые двигатели",
            section="Термодинамика",
            sheet_name="Реферат - 1",
            is_conducted=False,
            groups=group_models,
            total_groups=len(group_models),
            total_students=total_students,
        ))
    return essays


def parse_physics_workbook(file_source: Any, md5: Optional[str] = None, last_modified: Optional[str] = None) -> FullCourseData:
    """
    Parses the target sheets of the physics Excel workbook:
    - ПЛАНИРОВАНИЕ
    - 5 section sheets: МКТ, Термодинамика, Жидкости и ТТ, Электростатика, Постоянный ток
    - Optional: Вопросы к урокам
    """
    wb = openpyxl.load_workbook(file_source, data_only=True)
    
    # -------------------------------------------------------------
    # 0. Optional: Parse oral theory questions from 'Вопросы к урокам'
    # -------------------------------------------------------------
    questions_by_lesson: Dict[int, List[str]] = {}
    if "Вопросы к урокам" in wb.sheetnames:
        ws_q = wb["Вопросы к урокам"]
        for c in range(1, ws_q.max_column + 1):
            num_val = ws_q.cell(1, c).value
            if num_val is None:
                continue
            try:
                num = int(num_val)
            except (ValueError, TypeError):
                continue
            q_list = []
            for r in range(5, ws_q.max_row + 1):
                q_text = _clean_str(ws_q.cell(r, c).value)
                if q_text:
                    q_list.append(q_text)
            if q_list:
                questions_by_lesson[num] = q_list

    # -------------------------------------------------------------
    # 1. Parse ПЛАНИРОВАНИЕ
    # -------------------------------------------------------------
    ws_plan = wb["ПЛАНИРОВАНИЕ"]
    
    sections_meta: List[SectionMeta] = []
    sec_name_to_meta: Dict[str, SectionMeta] = {}
    
    for r in range(2, 7):
        name = _clean_str(ws_plan.cell(r, 1).value)
        if not name:
            continue
        lesson_cnt = int(ws_plan.cell(r, 2).value or 0)
        first_l = int(ws_plan.cell(r, 3).value or 0)
        last_l = int(ws_plan.cell(r, 4).value or 0)
        hw_cnt = int(ws_plan.cell(r, 5).value or 0)
        prac_cnt = int(ws_plan.cell(r, 6).value or 0)
        
        meta = SectionMeta(
            name=name,
            lesson_count=lesson_cnt,
            first_lesson=first_l,
            last_lesson=last_l,
            written_hw_count=hw_cnt,
            practicum_count=prac_cnt,
            is_active=False,
            practicums=[],
        )
        sections_meta.append(meta)
        sec_name_to_meta[name] = meta

    prac_cols_map = {
        "МКТ": (13, 14),
        "Термодинамика": (15, 16),
        "Жидкости и ТТ": (17, 18),
        "Электростатика": (19, 20),
        "Постоянный ток": (21, 22),
    }
    
    practicums_by_sec_num: Dict[str, Dict[int, PracticumMeta]] = {s: {} for s in TARGET_SECTIONS}
    
    for sec_name, (c_name, c_date) in prac_cols_map.items():
        r = 2
        p_num = 1
        while r <= 35:
            p_name = _clean_str(ws_plan.cell(r, c_name).value)
            p_date = _format_date(ws_plan.cell(r, c_date).value)
            if not p_name:
                break
            pm = PracticumMeta(
                number=p_num,
                section=sec_name,
                name=p_name,
                date=p_date,
            )
            practicums_by_sec_num[sec_name][p_num] = pm
            if sec_name in sec_name_to_meta:
                sec_name_to_meta[sec_name].practicums.append(pm)
            r += 1
            p_num += 1

    lessons: List[Lesson] = []
    lessons_by_num: Dict[int, Lesson] = {}
    
    for r in range(2, 90):
        raw_num = ws_plan.cell(r, 26).value
        if raw_num is None:
            continue
        try:
            num = int(raw_num)
        except (ValueError, TypeError):
            continue
        
        sec = _clean_str(ws_plan.cell(r, 27).value) or ""
        topic = _clean_str(ws_plan.cell(r, 28).value) or f"Урок {num}"
        oral_hw = _clean_str(ws_plan.cell(r, 29).value)
        written_hw = _clean_str(ws_plan.cell(r, 30).value)
        prep = _clean_str(ws_plan.cell(r, 31).value)
        comb_hw = _clean_str(ws_plan.cell(r, 32).value)
        date_str = _format_date(ws_plan.cell(r, 33).value)
        
        lesson = Lesson(
            number=num,
            section=sec,
            topic=topic,
            oral_hw=oral_hw,
            written_hw=written_hw,
            prep=prep,
            combined_hw=comb_hw,
            date=date_str,
            questions=questions_by_lesson.get(num, []),
        )
        lessons.append(lesson)
        lessons_by_num[num] = lesson

    # -------------------------------------------------------------
    # 2. Parse 5 Section Sheets
    # -------------------------------------------------------------
    student_names_order: List[str] = []
    students_data: Dict[str, Dict[str, StudentSectionData]] = {}
    
    for sec_name in TARGET_SECTIONS:
        if sec_name not in wb.sheetnames:
            continue
        ws = wb[sec_name]
        
        row1 = [ws.cell(1, c).value for c in range(1, ws.max_column + 1)]
        
        summary_end = None
        practicum_start = None
        practicum_end = None
        theory_col_map: Dict[str, int] = {}
        debts_start = None
        debts_end = None
        hw_start = None
        hw_end = None
        
        for c_idx, val in enumerate(row1, start=1):
            s_val = str(val).strip() if val is not None else ""
            s_upper = s_val.upper()
            
            if s_upper == "ИТОГ" and summary_end is None:
                summary_end = c_idx
                continue
            if s_upper == "ПРАКТИКУМ" and summary_end is not None and practicum_start is None:
                practicum_start = c_idx
                continue
            if s_upper == "ИТОГ" and practicum_start is not None and practicum_end is None:
                practicum_end = c_idx
                continue
            if s_upper == "ДОЛГИ" and practicum_end is not None and debts_start is None:
                debts_start = c_idx
                continue
            if s_upper == "ДОЛГИ" and debts_start is not None and debts_end is None and c_idx > debts_start:
                debts_end = c_idx
                continue
            if s_upper == "ДОМАШНИЕ ЗАДАНИЯ" and hw_start is None:
                hw_start = c_idx
                continue
            if s_upper == "ОБЩАЯ ОЦЕНКА" and hw_start is not None and hw_end is None:
                hw_end = c_idx
                continue

        if summary_end is None:
            summary_end = 11
        if practicum_start is None:
            practicum_start = 16
        if practicum_end is None:
            practicum_end = 29
        if debts_start is None:
            debts_start = 48
        if debts_end is None:
            debts_end = 65
        if hw_start is None:
            hw_start = 76
        if hw_end is None:
            hw_end = ws.max_column

        sum_cols = {}
        for c in range(1, summary_end + 1):
            h = str(row1[c - 1] or "").strip().upper()
            if "ДОЛГ" in h:
                sum_cols["debts"] = c
            elif "ПРАКТ" in h:
                sum_cols["practicum"] = c
            elif h == "ДЗ":
                sum_cols["homework"] = c
            elif "ТЕОР" in h:
                sum_cols["theory"] = c
            elif "ТКР" in h:
                sum_cols["tkr"] = c
            elif "КР" in h and "ТКР" not in h:
                sum_cols["kr"] = c
            elif "РЕФЕР" in h:
                sum_cols["referat"] = c
            elif "ЗАДАН" in h:
                sum_cols["assignment"] = c
            elif "ЗАЧ" in h:
                sum_cols["credit"] = c
            elif h == "ИТОГ":
                sum_cols["total"] = c

        prac_cols: List[Tuple[int, int]] = []
        prac_unsubmitted_col = practicum_end - 1
        prac_total_col = practicum_end
        for c in range(practicum_start + 1, practicum_end - 1):
            h_val = row1[c - 1]
            try:
                num = int(h_val)
                prac_cols.append((num, c))
            except (ValueError, TypeError):
                pass

        for c in range(practicum_end + 1, debts_start):
            h = str(row1[c - 1] or "").strip()
            h_up = h.upper()
            if h == "I":
                theory_col_map["stage_1"] = c
            elif h == "II":
                theory_col_map["stage_2"] = c
            elif h == "III":
                theory_col_map["stage_3"] = c
            elif h == "IV":
                theory_col_map["stage_4"] = c
            elif "ТЕОР" in h_up:
                theory_col_map["total"] = c

        debt_cols: List[Tuple[int, int]] = []
        for c in range(debts_start + 1, debts_end):
            h_val = row1[c - 1]
            try:
                l_num = int(h_val)
                debt_cols.append((l_num, c))
            except (ValueError, TypeError):
                pass

        hw_lesson_cols: List[Tuple[int, int]] = []
        hw_prom_cols = {}
        for c in range(hw_start + 1, hw_end + 1):
            h = str(row1[c - 1] or "").strip()
            h_up = h.upper()
            if "ПРОМ-1" in h_up:
                hw_prom_cols["prom1"] = c
            elif "ПРОМ-2" in h_up:
                hw_prom_cols["prom2"] = c
            elif "ПРОМ-3" in h_up:
                hw_prom_cols["prom3"] = c
            elif "ОБЩ" in h_up:
                hw_prom_cols["total"] = c
            else:
                try:
                    l_num = int(h)
                    hw_lesson_cols.append((l_num, c))
                except (ValueError, TypeError):
                    pass

        # Check whether this section has actually started:
        # Scan ONLY student rows (where column B is non-empty) for any practicum grade
        section_has_grades = False
        r_scan = 2
        while True:
            student_name_test = ws.cell(r_scan, 2).value
            if not student_name_test or not str(student_name_test).strip():
                break
            for _, c_idx in prac_cols:
                v_test = _clean_num(ws.cell(r_scan, c_idx).value)
                if v_test is not None:
                    section_has_grades = True
                    break
            if section_has_grades:
                break
            r_scan += 1

        if sec_name in sec_name_to_meta:
            sec_name_to_meta[sec_name].is_active = section_has_grades

        # Parse students in this sheet
        r = 2
        while True:
            name_val = ws.cell(r, 2).value
            if not name_val or not str(name_val).strip():
                break
            student_name = str(name_val).strip()
            if student_name not in student_names_order:
                student_names_order.append(student_name)
            if student_name not in students_data:
                students_data[student_name] = {}

            # Practicums scores
            p_scores: List[PracticumScore] = []
            unsub_in_sec = 0
            for p_num, c_idx in prac_cols:
                g_val = _clean_num(ws.cell(r, c_idx).value)
                p_meta = practicums_by_sec_num[sec_name].get(p_num)
                p_name = p_meta.name if p_meta else f"Практикум {p_num}"
                p_date = p_meta.date if p_meta else None
                
                if section_has_grades:
                    # In active section, missing or <3 is a debt
                    is_debt = (g_val is None or g_val < 3.0)
                    status_str = "debt" if is_debt else "graded"
                    if is_debt:
                        unsub_in_sec += 1
                else:
                    # In future section, works haven't started yet -> planned, NOT a debt!
                    is_debt = False
                    status_str = "planned"

                p_scores.append(PracticumScore(
                    number=p_num,
                    name=p_name,
                    date=p_date,
                    grade=g_val,
                    is_debt=is_debt,
                    status=status_str,
                ))

            # Summary
            debts_cnt_val = ws.cell(r, sum_cols.get("debts", 3)).value
            summary_debts_count = int(_clean_num(debts_cnt_val) or 0)
            
            p_unsub = unsub_in_sec if section_has_grades else 0
            p_avg = _clean_num(ws.cell(r, prac_total_col).value) or _clean_num(ws.cell(r, sum_cols.get("practicum", 4)).value)
            hw_avg = _clean_num(ws.cell(r, sum_cols.get("homework", 5)).value)
            theory_tot = _clean_num(ws.cell(r, theory_col_map.get("total", 46)).value) or _clean_num(ws.cell(r, sum_cols.get("theory", 6)).value)
            tkr_val = _clean_num(ws.cell(r, sum_cols.get("tkr", 7)).value)
            kr_val = _clean_num(ws.cell(r, sum_cols.get("kr", 8)).value)
            ref_val = _clean_num(ws.cell(r, sum_cols["referat"]).value) if "referat" in sum_cols else None
            asgn_val = _clean_num(ws.cell(r, sum_cols.get("assignment", 9)).value)
            credit_raw = ws.cell(r, sum_cols.get("credit", 10)).value
            credit_val = _clean_str(credit_raw)
            total_val = _clean_num(ws.cell(r, sum_cols.get("total", 11)).value)

            summary = StudentSectionSummary(
                debts_count=summary_debts_count,
                practicum_avg=p_avg,
                practicum_unsubmitted=p_unsub,
                homework_avg=hw_avg,
                theory_total=theory_tot,
                tkr=tkr_val,
                kr=kr_val,
                referat=ref_val,
                assignment=asgn_val,
                credit=credit_val,
                total=total_val,
            )

            # Theory scores
            t_scores = TheoryScores(
                stage_1=_clean_num(ws.cell(r, theory_col_map.get("stage_1", 42)).value),
                stage_2=_clean_num(ws.cell(r, theory_col_map.get("stage_2", 43)).value),
                stage_3=_clean_num(ws.cell(r, theory_col_map.get("stage_3", 44)).value),
                stage_4=_clean_num(ws.cell(r, theory_col_map.get("stage_4", 45)).value),
                total=theory_tot,
            )

            # Debts
            debts_list: List[DebtItem] = []
            for l_num, c_idx in debt_cols:
                raw_debt = ws.cell(r, c_idx).value
                s_debt = str(raw_debt).strip() if raw_debt is not None else ""
                if s_debt in ("D", "нD", "d", "нд", "НD", "Нd"):
                    normalized_status = "нD" if "н" in s_debt.lower() else "D"
                    status_lbl = "Незакрытый / пропущенный долг" if normalized_status == "нD" else "Долг / незачёт (пересдача)"
                    l_obj = lessons_by_num.get(l_num)
                    debts_list.append(DebtItem(
                        lesson_number=l_num,
                        section=sec_name,
                        status=normalized_status,
                        status_label=status_lbl,
                        topic=l_obj.topic if l_obj else f"Урок {l_num}",
                        date=l_obj.date if l_obj else None,
                        written_hw=l_obj.written_hw if l_obj else None,
                        oral_hw=l_obj.oral_hw if l_obj else None,
                        prep=l_obj.prep if l_obj else None,
                        combined_hw=l_obj.combined_hw if l_obj else None,
                    ))

            summary.debts_count = max(summary.debts_count, len(debts_list))

            # HW scores
            hw_scores: List[HomeworkScore] = []
            for l_num, c_idx in hw_lesson_cols:
                hw_g = _clean_num(ws.cell(r, c_idx).value)
                l_obj = lessons_by_num.get(l_num)
                hw_scores.append(HomeworkScore(
                    lesson_number=l_num,
                    topic=l_obj.topic if l_obj else None,
                    date=l_obj.date if l_obj else None,
                    tasks=l_obj.written_hw if l_obj else None,
                    grade=hw_g,
                ))

            prom1 = _clean_num(ws.cell(r, hw_prom_cols.get("prom1", 84)).value)
            prom2 = _clean_num(ws.cell(r, hw_prom_cols.get("prom2", 85)).value)
            prom3 = _clean_num(ws.cell(r, hw_prom_cols.get("prom3", 88)).value) if "prom3" in hw_prom_cols else None
            hw_tot = _clean_num(ws.cell(r, hw_prom_cols.get("total", 86)).value) or hw_avg

            students_data[student_name][sec_name] = StudentSectionData(
                summary=summary,
                practicums=p_scores,
                theory=t_scores,
                debts=debts_list,
                homework=hw_scores,
                hw_prom1=prom1,
                hw_prom2=prom2,
                hw_prom3=prom3,
                hw_total=hw_tot,
            )

            r += 1

    # -------------------------------------------------------------
    # 3. Parse Control Works (ТКР & КР) and Essays (Реферат - 1)
    # -------------------------------------------------------------
    control_works = parse_control_works(wb, student_names_order)
    essays = parse_essays(wb)

    # Build student lookups for essays & control works
    student_to_essay: Dict[str, Tuple[int, str]] = {}
    for ess in essays:
        for g in ess.groups:
            for m in g.members:
                student_to_essay[m] = (g.group_number, g.topic)

    student_to_cw: Dict[str, List[StudentControlWorkSummary]] = {s: [] for s in student_names_order}
    for cw in control_works:
        for sc in cw.student_scores:
            if sc.student_name in student_to_cw:
                student_to_cw[sc.student_name].append(StudentControlWorkSummary(
                    work_id=cw.id,
                    work_title=cw.title,
                    work_type=cw.work_type,
                    section=cw.section,
                    variant=sc.variant,
                    total_score=sc.total_score,
                    max_score=cw.max_score,
                    grade=sc.grade,
                    is_absent=sc.is_absent,
                    is_debt=sc.is_debt,
                    status_label=sc.status_label,
                ))

    # -------------------------------------------------------------
    # 4. Assemble Student Models & Class Statistics
    # -------------------------------------------------------------
    students_list: List[Student] = []
    total_active_debts = 0
    students_with_debts = 0
    total_unsubmitted_practicums = 0
    debts_by_sec: Dict[str, int] = {s: 0 for s in TARGET_SECTIONS}
    practicum_grade_sum = 0.0
    practicum_grade_count = 0

    for s_name in student_names_order:
        s_sections = students_data.get(s_name, {})
        all_debts_for_student: List[DebtItem] = []
        tot_debts = 0
        unsub_prac = 0
        
        for sec, s_sec_data in s_sections.items():
            all_debts_for_student.extend(s_sec_data.debts)
            tot_debts += len(s_sec_data.debts)
            debts_by_sec[sec] = debts_by_sec.get(sec, 0) + len(s_sec_data.debts)
            unsub_prac += s_sec_data.summary.practicum_unsubmitted
            if s_sec_data.summary.practicum_avg is not None:
                practicum_grade_sum += s_sec_data.summary.practicum_avg
                practicum_grade_count += 1

        if tot_debts > 0:
            students_with_debts += 1
        total_active_debts += tot_debts
        total_unsubmitted_practicums += unsub_prac

        ess_info = student_to_essay.get(s_name)

        students_list.append(Student(
            name=s_name,
            total_debts=tot_debts,
            unsubmitted_practicums=unsub_prac,
            all_debts=all_debts_for_student,
            sections=s_sections,
            control_works=student_to_cw.get(s_name, []),
            essay_group_number=ess_info[0] if ess_info else None,
            essay_topic=ess_info[1] if ess_info else None,
        ))

    avg_prac = round(practicum_grade_sum / practicum_grade_count, 2) if practicum_grade_count > 0 else None

    stats = ClassStats(
        total_students=len(students_list),
        students_with_debts=students_with_debts,
        total_active_debts=total_active_debts,
        total_unsubmitted_practicums=total_unsubmitted_practicums,
        practicum_class_avg=avg_prac,
        debts_by_section=debts_by_sec,
    )

    now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()

    return FullCourseData(
        last_modified=last_modified,
        md5=md5,
        file_name="2026-2027 - Физика - 10-4.xlsx",
        parsed_at=now_iso,
        sections=sections_meta,
        lessons=lessons,
        students=students_list,
        control_works=control_works,
        essays=essays,
        stats=stats,
    )

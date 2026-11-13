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
        # Check for NaN / Inf
        if val != val:  # NaN
            return None
        return round(float(val), 2)
    s = str(val).strip().replace(",", ".")
    if not s or s.lower() in ("none", "null", ""):
        return None
    # Filter Excel error strings
    if s.startswith("#"):
        return None
    try:
        f = float(s)
        if f != f:
            return None
        return round(f, 2)
    except ValueError:
        return None


def parse_physics_workbook(file_source: Any, md5: Optional[str] = None, last_modified: Optional[str] = None) -> FullCourseData:
    """
    Parses the 6 target sheets of the physics Excel workbook:
    - ПЛАНИРОВАНИЕ
    - МКТ, Термодинамика, Жидкости и ТТ, Электростатика, Постоянный ток
    All other sheets (УЧЕНИКИ, СВОДНАЯ ПО УЧЕНИКУ, etc.) are ignored.
    """
    wb = openpyxl.load_workbook(file_source, data_only=True)
    
    # -------------------------------------------------------------
    # 1. Parse ПЛАНИРОВАНИЕ
    # -------------------------------------------------------------
    ws_plan = wb["ПЛАНИРОВАНИЕ"]
    
    # A) Section metadata (A2:F6)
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
            practicums=[],
        )
        sections_meta.append(meta)
        sec_name_to_meta[name] = meta

    # B) Practicums metadata (M1:W25)
    # Col pairs: МКТ (13, 14), Термодинамика (15, 16), Жидкости и ТТ (17, 18),
    # Электростатика (19, 20), Постоянный ток (21, 22)
    prac_cols_map = {
        "МКТ": (13, 14),
        "Термодинамика": (15, 16),
        "Жидкости и ТТ": (17, 18),
        "Электростатика": (19, 20),
        "Постоянный ток": (21, 22),
    }
    
    # Store practicums by section and number for easy lookup
    # dict[sec_name, dict[num, PracticumMeta]]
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

    # C) Lessons schedule (Z1:AH85)
    # Z (26): №, AA (27): Section, AB (28): Topic, AC (29): Oral HW,
    # AD (30): Written HW, AE (31): Prep, AF (32): Combined HW, AG (33): Date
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
        )
        lessons.append(lesson)
        lessons_by_num[num] = lesson

    # -------------------------------------------------------------
    # 2. Parse 5 Section Sheets
    # -------------------------------------------------------------
    # Collect students and their data per section
    student_names_order: List[str] = []
    students_data: Dict[str, Dict[str, StudentSectionData]] = {}
    
    for sec_name in TARGET_SECTIONS:
        if sec_name not in wb.sheetnames:
            continue
        ws = wb[sec_name]
        
        # Analyze Header Row 1 dynamically
        row1 = [ws.cell(1, c).value for c in range(1, ws.max_column + 1)]
        
        summary_end = None
        practicum_start = None
        practicum_end = None
        theory_col_map: Dict[str, int] = {}
        debts_start = None
        debts_end = None
        hw_start = None
        hw_end = None
        
        # Pass 1: find anchor blocks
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

        # If summary_end not found, estimate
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

        # Map Summary columns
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

        # Map Practicum columns (between practicum_start and practicum_end)
        # Columns with integer numbers 1..N
        prac_cols: List[Tuple[int, int]] = []  # (p_num, col_idx)
        prac_unsubmitted_col = practicum_end - 1
        prac_total_col = practicum_end
        for c in range(practicum_start + 1, practicum_end - 1):
            h_val = row1[c - 1]
            try:
                num = int(h_val)
                prac_cols.append((num, c))
            except (ValueError, TypeError):
                pass

        # Map Theory columns (in region around 42..47)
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

        # Map Debts columns (between debts_start and debts_end)
        debt_cols: List[Tuple[int, int]] = []  # (lesson_num, col_idx)
        for c in range(debts_start + 1, debts_end):
            h_val = row1[c - 1]
            try:
                l_num = int(h_val)
                debt_cols.append((l_num, c))
            except (ValueError, TypeError):
                pass

        # Map HW columns (between hw_start and hw_end)
        hw_lesson_cols: List[Tuple[int, int]] = []  # (lesson_num, col_idx)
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

            # 1. Summary
            debts_cnt_val = ws.cell(r, sum_cols.get("debts", 3)).value
            summary_debts_count = int(_clean_num(debts_cnt_val) or 0)
            
            p_unsub = int(_clean_num(ws.cell(r, prac_unsubmitted_col).value) or 0)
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

            # 2. Practicums scores
            p_scores: List[PracticumScore] = []
            for p_num, c_idx in prac_cols:
                g_val = _clean_num(ws.cell(r, c_idx).value)
                p_meta = practicums_by_sec_num[sec_name].get(p_num)
                p_name = p_meta.name if p_meta else f"Практикум {p_num}"
                p_date = p_meta.date if p_meta else None
                is_debt = g_val is None or g_val < 3.0  # missing or failing
                p_scores.append(PracticumScore(
                    number=p_num,
                    name=p_name,
                    date=p_date,
                    grade=g_val,
                    is_debt=is_debt,
                ))

            # 3. Theory scores
            t_scores = TheoryScores(
                stage_1=_clean_num(ws.cell(r, theory_col_map.get("stage_1", 42)).value),
                stage_2=_clean_num(ws.cell(r, theory_col_map.get("stage_2", 43)).value),
                stage_3=_clean_num(ws.cell(r, theory_col_map.get("stage_3", 44)).value),
                stage_4=_clean_num(ws.cell(r, theory_col_map.get("stage_4", 45)).value),
                total=theory_tot,
            )

            # 4. Debts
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

            # If summary debts_count doesn't match len(debts_list), update count
            summary.debts_count = max(summary.debts_count, len(debts_list))

            # 5. Homework scores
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
    # 3. Assemble Student Models & Class Statistics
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

        students_list.append(Student(
            name=s_name,
            total_debts=tot_debts,
            unsubmitted_practicums=unsub_prac,
            all_debts=all_debts_for_student,
            sections=s_sections,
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
        stats=stats,
    )

import os
import pytest
from backend.app.parser import parse_physics_workbook, _clean_num, _clean_str, _format_date
import datetime

SAMPLE_FILE = "sample.xlsx"


def test_helper_functions():
    # _clean_num
    assert _clean_num(5) == 5.0
    assert _clean_num("4.5") == 4.5
    assert _clean_num("3,75") == 3.75
    assert _clean_num(None) is None
    assert _clean_num("") is None
    assert _clean_num("#VALUE!") is None
    assert _clean_num("#REF!") is None

    # _clean_str
    assert _clean_str(" Hello ") == "Hello"
    assert _clean_str(None) is None
    assert _clean_str("") is None
    assert _clean_str("None") is None

    # _format_date
    dt = datetime.datetime(2026, 9, 15)
    assert _format_date(dt) == "15.09.2026"
    assert _format_date("21.10.2026") == "21.10.2026"
    assert _format_date(None) is None


def test_workbook_parsing_structure():
    assert os.path.exists(SAMPLE_FILE), "sample.xlsx must exist for tests"
    data = parse_physics_workbook(SAMPLE_FILE, md5="test_md5", last_modified="2026-11-13T10:00:00Z")

    # 1. Check sections
    assert len(data.sections) == 5
    sec_names = [s.name for s in data.sections]
    assert sec_names == ["МКТ", "Термодинамика", "Жидкости и ТТ", "Электростатика", "Постоянный ток"]

    # Check MKT section
    mkt = data.sections[0]
    assert mkt.lesson_count == 16
    assert mkt.first_lesson == 1
    assert mkt.last_lesson == 16
    assert mkt.written_hw_count == 7
    assert mkt.practicum_count == 11
    assert len(mkt.practicums) == 11

    # 2. Check lessons schedule
    assert len(data.lessons) == 84
    l1 = data.lessons[0]
    assert l1.number == 1
    assert l1.section == "МКТ"
    assert "Вводный урок" in l1.topic
    assert l1.date == "09.09.2026"

    l84 = data.lessons[-1]
    assert l84.number == 84
    assert l84.section == "Постоянный ток"

    # 3. Check students
    assert len(data.students) == 28
    s1 = data.students[0]
    assert s1.name == "Алдабаев Николай"

    # Check student sections
    assert "МКТ" in s1.sections
    assert "Термодинамика" in s1.sections
    assert "Жидкости и ТТ" in s1.sections
    assert "Электростатика" in s1.sections
    assert "Постоянный ток" in s1.sections

    mkt_data = s1.sections["МКТ"]
    # Check summary
    assert mkt_data.summary.debts_count >= 7
    assert mkt_data.summary.tkr == 5.0
    assert mkt_data.summary.kr == 5.0

    # Check practicums
    assert len(mkt_data.practicums) == 11
    p1 = mkt_data.practicums[0]
    assert p1.number == 1
    assert p1.name == "Шкалы Цельсия и Кельвина"
    assert p1.grade == 5.0

    # Check debts
    assert len(mkt_data.debts) == 7
    d_lessons = [d.lesson_number for d in mkt_data.debts]
    assert 1 in d_lessons
    assert 2 in d_lessons
    assert 5 in d_lessons

    # Check debt item fields
    d1 = next(d for d in mkt_data.debts if d.lesson_number == 1)
    assert d1.status == "нD"
    assert d1.section == "МКТ"
    assert "Вводный урок" in d1.topic
    assert d1.date == "09.09.2026"

    # Check student total debts
    assert s1.total_debts >= 7
    assert len(s1.all_debts) == s1.total_debts

    # 4. Check class stats
    assert data.stats.total_students == 28
    assert data.stats.students_with_debts > 0
    assert data.stats.total_active_debts > 0
    assert "МКТ" in data.stats.debts_by_section

    # 5. Check control works
    assert len(data.control_works) == 12
    tkr1 = next(cw for cw in data.control_works if cw.id == "tkr-1")
    assert tkr1.is_conducted is True
    assert tkr1.max_score == 21.0
    assert tkr1.avg_grade is not None and tkr1.avg_grade > 4.0
    assert tkr1.debts_count == 5

    kr1 = next(cw for cw in data.control_works if cw.id == "kr-1")
    assert kr1.is_conducted is True
    assert kr1.max_score == 24.0
    assert kr1.debts_count == 7

    # Planned tests must NOT have debts
    tkr2 = next(cw for cw in data.control_works if cw.id == "tkr-2")
    assert tkr2.is_conducted is False
    assert tkr2.debts_count == 0

    # 6. Check essays
    assert len(data.essays) >= 1
    ess1 = data.essays[0]
    assert ess1.id == "essay-1"
    assert ess1.total_groups == 8
    assert ess1.total_students == 28
    assert s1.essay_group_number is not None
    assert s1.essay_topic is not None
    assert len(s1.control_works) == 12

from __future__ import annotations
from typing import Optional, List, Dict, Any, Union
from pydantic import BaseModel, Field


class Lesson(BaseModel):
    number: int
    section: str
    topic: str
    oral_hw: Optional[str] = None
    written_hw: Optional[str] = None
    prep: Optional[str] = None
    combined_hw: Optional[str] = None
    date: Optional[str] = None
    questions: List[str] = Field(default_factory=list)


class PracticumMeta(BaseModel):
    number: int
    section: str
    name: str
    date: Optional[str] = None


class SectionMeta(BaseModel):
    name: str
    lesson_count: int
    first_lesson: int
    last_lesson: int
    written_hw_count: int
    practicum_count: int
    is_active: bool = False
    practicums: List[PracticumMeta] = Field(default_factory=list)


class DebtItem(BaseModel):
    lesson_number: int
    section: str
    status: str  # 'D' or 'нD'
    status_label: str  # human-readable explanation
    topic: str
    date: Optional[str] = None
    written_hw: Optional[str] = None
    oral_hw: Optional[str] = None
    prep: Optional[str] = None
    combined_hw: Optional[str] = None


class PracticumScore(BaseModel):
    number: int
    name: str
    date: Optional[str] = None
    grade: Optional[float] = None
    is_debt: bool = False
    status: str = "graded"  # "graded" | "debt" | "planned"


class TheoryScores(BaseModel):
    stage_1: Optional[float] = None
    stage_2: Optional[float] = None
    stage_3: Optional[float] = None
    stage_4: Optional[float] = None
    total: Optional[float] = None


class HomeworkScore(BaseModel):
    lesson_number: int
    topic: Optional[str] = None
    date: Optional[str] = None
    tasks: Optional[str] = None
    grade: Optional[float] = None


class StudentSectionSummary(BaseModel):
    debts_count: int = 0
    practicum_avg: Optional[float] = None
    practicum_unsubmitted: int = 0
    homework_avg: Optional[float] = None
    theory_total: Optional[float] = None
    tkr: Optional[float] = None
    kr: Optional[float] = None
    referat: Optional[float] = None
    assignment: Optional[float] = None
    credit: Optional[Union[str, float]] = None
    total: Optional[float] = None


class StudentSectionData(BaseModel):
    summary: StudentSectionSummary
    practicums: List[PracticumScore] = Field(default_factory=list)
    theory: TheoryScores
    debts: List[DebtItem] = Field(default_factory=list)
    homework: List[HomeworkScore] = Field(default_factory=list)
    hw_prom1: Optional[float] = None
    hw_prom2: Optional[float] = None
    hw_prom3: Optional[float] = None
    hw_total: Optional[float] = None


class Student(BaseModel):
    name: str
    total_debts: int = 0
    unsubmitted_practicums: int = 0
    all_debts: List[DebtItem] = Field(default_factory=list)
    sections: Dict[str, StudentSectionData] = Field(default_factory=dict)


class ClassStats(BaseModel):
    total_students: int
    students_with_debts: int
    total_active_debts: int
    total_unsubmitted_practicums: int
    practicum_class_avg: Optional[float] = None
    debts_by_section: Dict[str, int] = Field(default_factory=dict)


class FullCourseData(BaseModel):
    last_modified: Optional[str] = None
    md5: Optional[str] = None
    file_name: str = "2026-2027 - Физика - 10-4.xlsx"
    parsed_at: str
    sections: List[SectionMeta] = Field(default_factory=list)
    lessons: List[Lesson] = Field(default_factory=list)
    students: List[Student] = Field(default_factory=list)
    stats: ClassStats

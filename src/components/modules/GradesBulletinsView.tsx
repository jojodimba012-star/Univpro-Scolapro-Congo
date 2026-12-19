import React, {useMemo, useState} from 'react';
import {Award, BookOpen, CheckCircle2, FileDown, GraduationCap, Lock, Save} from 'lucide-react';
import type {
  AppDatabase,
  GradeEntry,
  LmdMention,
  LmdSemester,
  LmdSession,
  School,
  TermPeriod,
  UserRole,
} from '../../types';
import {
  generateBulletinPDF,
  getAppreciation,
  getLmdMention,
  type BulletinRow,
} from '../../utils/pdfGenerator';
import {
  computeStudentTermAverage,
  computeSubjectAverage,
  getTeacherClassIds,
  isStudentValidatedForClassList,
  isUniversitySchool,
} from '../../utils/storage';

interface GradesBulletinsViewProps {
  db: AppDatabase;
  activeSchool: School;
  isSuperAdminAllMode: boolean;
  role: UserRole;
  linkedStudentId?: string;
  linkedTeacherId?: string;
  onSaveGrade: (entry: GradeEntry) => void;
  isReadOnly?: boolean;
}

const SCHOOL_TERMS: TermPeriod[] = ['Trimestre 1', 'Trimestre 2', 'Trimestre 3'];
const LMD_SEMESTERS: LmdSemester[] = ['Semestre 1', 'Semestre 2'];
const LMD_SESSIONS: LmdSession[] = ['Ordinaire', 'Rattrapage'];

function toLmdTerm(semester: LmdSemester, session: LmdSession): TermPeriod {
  return `${semester} - ${session}` as TermPeriod;
}

function getMentionBadgeClass(mention: LmdMention): string {
  if (mention === 'Validé') {
    return 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800';
  }
  if (mention === 'Rattrapage') {
    return 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800';
  }
  return 'bg-red-100 dark:bg-red-950/70 text-red-700 dark:text-red-400 border-red-300 dark:border-red-800';
}

export const GradesBulletinsView: React.FC<GradesBulletinsViewProps> = ({
  db,
  activeSchool,
  isSuperAdminAllMode,
  role,
  linkedStudentId,
  linkedTeacherId,
  onSaveGrade,
  isReadOnly = false,
}) => {
  const isUniv = isUniversitySchool(activeSchool);
  const canAccess = ['recteur', 'enseignant', 'etudiant'].includes(role);
  const teacherClassIds =
    role === 'enseignant'
      ? getTeacherClassIds(linkedTeacherId, activeSchool.id, db.subjects, db.scheduleSlots)
      : [];

  const scopedClasses = db.classes.filter((c) => {
    const matchesSchool = isSuperAdminAllMode ? true : c.schoolId === activeSchool.id;
    return role === 'enseignant' ? matchesSchool && teacherClassIds.includes(c.id) : matchesSchool;
  });

  const studentObj =
    role === 'etudiant' && linkedStudentId
      ? db.students.find((s) => s.id === linkedStudentId)
      : undefined;

  const [selectedClassId, setSelectedClassId] = useState<string>(
    studentObj?.classId ?? scopedClasses[0]?.id ?? ''
  );

  // École : Trimestre 1 / 2 / 3
  const [schoolTerm, setSchoolTerm] = useState<TermPeriod>('Trimestre 1');

  // Université / Institut (Système LMD) : Semestre 1 / 2 + Session Ordinaire / Rattrapage
  const [lmdSemester, setLmdSemester] = useState<LmdSemester>('Semestre 1');
  const [lmdSession, setLmdSession] = useState<LmdSession>('Ordinaire');

  const activeTerm: TermPeriod = isUniv ? toLmdTerm(lmdSemester, lmdSession) : schoolTerm;

  const activeClass =
    scopedClasses.find((c) => c.id === selectedClassId) ?? scopedClasses[0];

  const allClassSubjects = db.subjects.filter((s) => s.classId === activeClass?.id);
  const classSubjects =
    role === 'enseignant'
      ? allClassSubjects.filter((s) => s.teacherId === linkedTeacherId)
      : allClassSubjects;
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    classSubjects[0]?.id ?? ''
  );

  const activeSubject =
    classSubjects.find((s) => s.id === selectedSubjectId) ?? classSubjects[0];

  const classStudents = db.students.filter(
    (s) => s.classId === activeClass?.id && isStudentValidatedForClassList(s)
  );

  const canEditGrades = !isReadOnly && ['recteur', 'enseignant'].includes(role);

  const [savedNotice, setSavedNotice] = useState('');

  // Lecture compatible des notes : conserve toutes les notes déjà saisies (y compris anciennes entrées S1/S2)
  const findGradeForPeriod = (
    studentId: string,
    subjectId: string,
    period: TermPeriod
  ): GradeEntry | undefined => {
    const exact = db.grades.find(
      (gr) =>
        gr.studentId === studentId && gr.subjectId === subjectId && gr.term === period
    );
    if (exact) return exact;
    if (period === 'Semestre 1 - Ordinaire') {
      return db.grades.find(
        (gr) =>
          gr.studentId === studentId &&
          gr.subjectId === subjectId &&
          gr.term === 'Trimestre 1'
      );
    }
    if (period === 'Semestre 2 - Ordinaire') {
      return db.grades.find(
        (gr) =>
          gr.studentId === studentId &&
          gr.subjectId === subjectId &&
          gr.term === 'Trimestre 2'
      );
    }
    return undefined;
  };

  // Calcul LMD d'un semestre (Ordinaire, remplacée par Rattrapage si saisie et meilleure)
  const computeLmdSemesterAverage = (
    studentId: string,
    classId: string,
    semester: LmdSemester
  ): number | null => {
    const subjects = db.subjects.filter((s) => s.classId === classId);
    if (subjects.length === 0) return null;

    let totalWeighted = 0;
    let totalCoeff = 0;

    for (const sub of subjects) {
      const ord = findGradeForPeriod(studentId, sub.id, toLmdTerm(semester, 'Ordinaire'));
      const rat = findGradeForPeriod(studentId, sub.id, toLmdTerm(semester, 'Rattrapage'));
      if (!ord && !rat) continue;
      const ordAvg = ord ? computeSubjectAverage(ord) : 0;
      const ratAvg = rat ? computeSubjectAverage(rat) : 0;
      const effectiveAvg = rat ? Math.max(ordAvg, ratAvg) : ordAvg;
      totalWeighted += effectiveAvg * sub.coefficient;
      totalCoeff += sub.coefficient;
    }

    return totalCoeff > 0 ? totalWeighted / totalCoeff : null;
  };

  const computeLmdSummary = (studentId: string, classId: string) => {
    const s1 = computeLmdSemesterAverage(studentId, classId, 'Semestre 1');
    const s2 = computeLmdSemesterAverage(studentId, classId, 'Semestre 2');
    let overall = 0;
    if (s1 !== null && s2 !== null) {
      overall = (s1 + s2) / 2;
    } else if (s1 !== null) {
      overall = s1;
    } else if (s2 !== null) {
      overall = s2;
    }
    return {
      s1,
      s2,
      overall,
      mention: getLmdMention(overall),
    };
  };

  // Classement automatique
  const rankings = useMemo(() => {
    if (!activeClass) return [];
    const list = classStudents.map((st) => {
      if (isUniv) {
        const lmd = computeLmdSummary(st.id, activeClass.id);
        return {
          student: st,
          average: lmd.overall,
          s1: lmd.s1,
          s2: lmd.s2,
          mention: lmd.mention,
        };
      }
      const avg = computeStudentTermAverage(
        st.id,
        activeClass.id,
        activeTerm,
        db.grades,
        db.subjects
      );
      return {
        student: st,
        average: avg,
        s1: null as number | null,
        s2: null as number | null,
        mention: getLmdMention(avg),
      };
    });
    list.sort((a, b) => b.average - a.average);
    return list;
  }, [activeClass, classStudents, activeTerm, isUniv, db.grades, db.subjects]);

  const handleGradeChange = (
    studentId: string,
    field: 'devoir1' | 'devoir2' | 'composition',
    rawVal: string
  ) => {
    if (isReadOnly || !activeClass || !activeSubject) return;
    const val = Math.max(0, Math.min(20, Number(rawVal) || 0));
    const existingExact = db.grades.find(
      (g) =>
        g.studentId === studentId &&
        g.subjectId === activeSubject.id &&
        g.term === activeTerm
    );
    const seedExisting =
      existingExact ?? findGradeForPeriod(studentId, activeSubject.id, activeTerm);

    const updated: GradeEntry = {
      id: existingExact?.id ?? `g-${studentId}-${activeSubject.id}-${activeTerm}`,
      schoolId: activeClass.schoolId,
      studentId,
      subjectId: activeSubject.id,
      classId: activeClass.id,
      term: activeTerm,
      devoir1: seedExisting?.devoir1 ?? 0,
      devoir2: seedExisting?.devoir2 ?? 0,
      composition: seedExisting?.composition ?? 0,
      [field]: val,
    };
    onSaveGrade(updated);
    setSavedNotice('Notes enregistrées avec moyenne recalculée');
    setTimeout(() => setSavedNotice(''), 2000);
  };

  const handleExportBulletin = (studentId: string) => {
    if (!activeClass) return;
    const student = db.students.find((s) => s.id === studentId);
    if (!student) return;
    const school = db.schools.find((s) => s.id === student.schoolId) ?? activeSchool;

    const rows: BulletinRow[] = allClassSubjects.map((sub) => {
      const g = findGradeForPeriod(student.id, sub.id, activeTerm);
      const d1 = g?.devoir1 ?? 0;
      const d2 = g?.devoir2 ?? 0;
      const comp = g?.composition ?? 0;
      const avg = computeSubjectAverage({devoir1: d1, devoir2: d2, composition: comp});
      return {
        subjectName: sub.name,
        coefficient: sub.coefficient,
        devoir1: d1,
        devoir2: d2,
        composition: comp,
        average: avg,
        appreciation: isUniv ? getLmdMention(avg) : getAppreciation(avg),
      };
    });

    const rankIdx = rankings.findIndex((r) => r.student.id === student.id);
    if (isUniv) {
      const lmd = computeLmdSummary(student.id, activeClass.id);
      generateBulletinPDF({
        school,
        student,
        studentClass: activeClass,
        term: activeTerm,
        rows,
        overallAverage: lmd.overall,
        rank: rankIdx >= 0 ? rankIdx + 1 : 1,
        classSize: classStudents.length || 1,
        isUniversity: true,
        semester1Average: lmd.s1,
        semester2Average: lmd.s2,
        lmdMention: lmd.mention,
      });
      return;
    }

    const overallAverage = rankIdx >= 0 ? rankings[rankIdx].average : 0;
    generateBulletinPDF({
      school,
      student,
      studentClass: activeClass,
      term: activeTerm,
      rows,
      overallAverage,
      rank: rankIdx >= 0 ? rankIdx + 1 : 1,
      classSize: classStudents.length || 1,
    });
  };

  if (!canAccess) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-2">
        <Lock className="w-8 h-8 text-[#D4AF37] mx-auto" />
        <p className="text-sm font-semibold text-[#0A1931] dark:text-white">
          Les notes et bulletins sont réservés aux Enseignants, au Recteur / Directeur et aux Étudiants.
        </p>
      </div>
    );
  }

  // Bloc structure académique LMD (Université / Institut uniquement)
  const renderLmdCalendarCard = () => (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <GraduationCap className="w-5 h-5 text-[#D4AF37] shrink-0" />
          <h3 className="text-base font-bold text-[#0A1931] dark:text-white">
            Organisation académique LMD (Année académique 2026 - 2027)
          </h3>
        </div>
        <span className="px-3 py-1 rounded-full bg-[#0A1931] text-[#D4AF37] text-[13px] font-bold">
          Système LMD
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {/* 1er SEMESTRE */}
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-4 space-y-2">
          <div className="text-xs font-bold text-[#0A1931] dark:text-[#D4AF37] uppercase tracking-wide">
            1er Semestre
          </div>
          <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
            <li className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#D4AF37] shrink-0" />
              <span>Cours du 1er semestre</span>
            </li>
            <li>
              <button
                type="button"
                onClick={() => {
                  setLmdSemester('Semestre 1');
                  setLmdSession('Ordinaire');
                }}
                className={`w-full text-left px-3 py-2 rounded-lg border font-semibold transition-colors cursor-pointer ${
                  lmdSemester === 'Semestre 1' && lmdSession === 'Ordinaire'
                    ? 'bg-[#0A1931] text-[#D4AF37] border-[#D4AF37]'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-[#D4AF37]/60'
                }`}
              >
                Session Ordinaire - 1er Semestre
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => {
                  setLmdSemester('Semestre 1');
                  setLmdSession('Rattrapage');
                }}
                className={`w-full text-left px-3 py-2 rounded-lg border font-semibold transition-colors cursor-pointer ${
                  lmdSemester === 'Semestre 1' && lmdSession === 'Rattrapage'
                    ? 'bg-[#0A1931] text-[#D4AF37] border-[#D4AF37]'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-[#D4AF37]/60'
                }`}
              >
                Session de Rattrapage - 1er Semestre
              </button>
            </li>
            <li className="flex items-center gap-2 pt-0.5 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Délibération 1er Semestre</span>
            </li>
          </ul>
        </div>

        {/* 2ème SEMESTRE */}
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-4 space-y-2">
          <div className="text-xs font-bold text-[#0A1931] dark:text-[#D4AF37] uppercase tracking-wide">
            2ème Semestre
          </div>
          <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
            <li className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#D4AF37] shrink-0" />
              <span>Cours du 2ème semestre</span>
            </li>
            <li>
              <button
                type="button"
                onClick={() => {
                  setLmdSemester('Semestre 2');
                  setLmdSession('Ordinaire');
                }}
                className={`w-full text-left px-3 py-2 rounded-lg border font-semibold transition-colors cursor-pointer ${
                  lmdSemester === 'Semestre 2' && lmdSession === 'Ordinaire'
                    ? 'bg-[#0A1931] text-[#D4AF37] border-[#D4AF37]'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-[#D4AF37]/60'
                }`}
              >
                Session Ordinaire - 2ème Semestre
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => {
                  setLmdSemester('Semestre 2');
                  setLmdSession('Rattrapage');
                }}
                className={`w-full text-left px-3 py-2 rounded-lg border font-semibold transition-colors cursor-pointer ${
                  lmdSemester === 'Semestre 2' && lmdSession === 'Rattrapage'
                    ? 'bg-[#0A1931] text-[#D4AF37] border-[#D4AF37]'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-[#D4AF37]/60'
                }`}
              >
                Session de Rattrapage - 2ème Semestre
              </button>
            </li>
            <li className="flex items-center gap-2 pt-0.5 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Délibération 2ème Semestre</span>
            </li>
          </ul>
        </div>

        {/* FINALISTES */}
        <div className="rounded-xl bg-[#0A1931] text-white border border-[#D4AF37]/40 p-4 space-y-2.5 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="text-xs font-bold text-[#D4AF37] uppercase tracking-wide">
              Pour les finalistes
            </div>
            <ul className="space-y-2 text-xs text-slate-200">
              <li className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <span>Stage professionnel</span>
              </li>
              <li className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <span>Rédaction du Mémoire</span>
              </li>
              <li className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <span>Soutenance publique</span>
              </li>
            </ul>
          </div>
          <div className="pt-2 border-t border-white/15 text-[13px] font-semibold text-[#D4AF37]">
            Stage + Mémoire + Soutenance
          </div>
        </div>
      </div>
    </div>
  );

  // Vue dédiée Étudiant (100% lecture seule, ses propres notes uniquement)
  if (role === 'etudiant') {
    if (!studentObj || !activeClass) {
      return (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-2">
          <Lock className="w-8 h-8 text-[#D4AF37] mx-auto" />
          <p className="text-sm font-semibold text-[#0A1931] dark:text-white">
            Aucune note disponible pour votre dossier actuellement.
          </p>
        </div>
      );
    }

    const lmdSummary = computeLmdSummary(studentObj.id, activeClass.id);
    const schoolAvg = computeStudentTermAverage(
      studentObj.id,
      activeClass.id,
      activeTerm,
      db.grades,
      db.subjects
    );

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#0A1931] dark:text-white">
              Mes Notes &amp; Résultats PDF
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {activeClass.name} · {activeTerm} (Lecture seule)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isUniv ? (
              <>
                <select
                  aria-label="Semestre"
                  value={lmdSemester}
                  onChange={(e) => setLmdSemester(e.target.value as LmdSemester)}
                  className="min-h-[46px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                >
                  {LMD_SEMESTERS.map((sem) => (
                    <option key={sem} value={sem}>
                      {sem}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Session"
                  value={lmdSession}
                  onChange={(e) => setLmdSession(e.target.value as LmdSession)}
                  className="min-h-[46px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                >
                  {LMD_SESSIONS.map((sess) => (
                    <option key={sess} value={sess}>
                      Session {sess}
                    </option>
                  ))}
                </select>
              </>
            ) : (
              <select
                value={schoolTerm}
                onChange={(e) => setSchoolTerm(e.target.value as TermPeriod)}
                className="min-h-[46px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
              >
                {SCHOOL_TERMS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => handleExportBulletin(studentObj.id)}
              className="inline-flex items-center gap-2 min-h-[46px] px-4 rounded-xl bg-[#0A1931] dark:bg-[#162C52] dark:border dark:border-[#D4AF37]/50 text-[#D4AF37] text-xs font-bold hover:bg-[#12284B] dark:hover:bg-[#1E3B6E] cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              <span>Bulletin PDF</span>
            </button>
          </div>
        </div>

        {isUniv ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Moyenne Semestre 1
              </div>
              <div className="text-xl font-bold text-[#0A1931] dark:text-white mt-1 tabular-nums">
                {lmdSummary.s1 !== null ? `${lmdSummary.s1.toFixed(2)} / 20` : '— / 20'}
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Moyenne Semestre 2
              </div>
              <div className="text-xl font-bold text-[#0A1931] dark:text-white mt-1 tabular-nums">
                {lmdSummary.s2 !== null ? `${lmdSummary.s2.toFixed(2)} / 20` : '— / 20'}
              </div>
            </div>
            <div className="bg-[#0A1931] dark:bg-[#13294B] dark:border dark:border-[#D4AF37]/40 rounded-2xl p-4 text-white">
              <div className="text-xs font-semibold text-[#D4AF37]">Moyenne Générale</div>
              <div className="text-xl font-bold mt-1 tabular-nums">
                {lmdSummary.overall.toFixed(2)} / 20
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-center">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Mention
              </div>
              <span
                className={`mt-1.5 inline-flex w-fit px-3 py-1 rounded-full border text-sm font-bold ${getMentionBadgeClass(
                  lmdSummary.mention
                )}`}
              >
                {lmdSummary.mention}
              </span>
            </div>
          </div>
        ) : (
          <div className="bg-[#0A1931] dark:bg-[#13294B] dark:border dark:border-[#D4AF37]/40 text-white rounded-2xl p-5 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-[#D4AF37]">Moyenne Générale ({activeTerm})</div>
              <div className="text-2xl font-bold mt-1 tabular-nums">{schoolAvg.toFixed(2)} / 20</div>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-300">Appréciation</div>
              <div className="text-lg font-bold text-[#D4AF37] mt-1">
                {getAppreciation(schoolAvg)}
              </div>
            </div>
          </div>
        )}

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          {classSubjects.map((sub) => {
            const g = findGradeForPeriod(studentObj.id, sub.id, activeTerm);
            const avg = g ? computeSubjectAverage(g) : 0;
            return (
              <div key={sub.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="font-semibold text-sm text-[#0A1931] dark:text-white">{sub.name}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    Coeff {sub.coefficient} · Dev1: {g?.devoir1 ?? '—'} · Dev2: {g?.devoir2 ?? '—'} · Comp: {g?.composition ?? '—'}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-bold text-base text-[#0A1931] dark:text-white tabular-nums">
                    {avg.toFixed(2)} / 20
                  </div>
                  <div className="text-xs text-[#B59024] dark:text-[#D4AF37] font-medium">
                    {isUniv ? getLmdMention(avg) : getAppreciation(avg)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#0A1931] dark:text-white">
            {isUniv ? 'Notes, Bulletins & Résultats LMD' : 'Notes & Bulletins PDF'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isUniv
              ? `${lmdSemester} · Session ${lmdSession} · Moyenne matière = (Devoir 1 + Devoir 2 + 2×Composition) ÷ 4`
              : 'Moyenne matière = (Devoir 1 + Devoir 2 + 2×Composition) ÷ 4'}
          </p>
        </div>
        {savedNotice && (
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <Save className="w-3.5 h-3.5" />
            <span>{savedNotice}</span>
          </div>
        )}
      </div>

      {/* Structure académique LMD complète pour Université / Institut */}
      {isUniv && renderLmdCalendarCard()}

      {/* Filtres */}
      <div
        className={`bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 grid grid-cols-1 gap-3 ${
          isUniv ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'
        }`}
      >
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Classe / Filière
          </label>
          <select
            value={activeClass?.id ?? ''}
            onChange={(e) => {
              const nextId = e.target.value;
              setSelectedClassId(nextId);
              const nextSubs = db.subjects.filter(
                (s) =>
                  s.classId === nextId &&
                  (role === 'enseignant' ? s.teacherId === linkedTeacherId : true)
              );
              setSelectedSubjectId(nextSubs[0]?.id ?? '');
            }}
            className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
          >
            {scopedClasses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {isUniv ? (
          <>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                1. Semestre
              </label>
              <select
                value={lmdSemester}
                onChange={(e) => setLmdSemester(e.target.value as LmdSemester)}
                className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
              >
                {LMD_SEMESTERS.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                2. Session
              </label>
              <select
                value={lmdSession}
                onChange={(e) => setLmdSession(e.target.value as LmdSession)}
                className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
              >
                {LMD_SESSIONS.map((sess) => (
                  <option key={sess} value={sess}>
                    Session {sess}
                  </option>
                ))}
              </select>
            </div>
          </>
        ) : (
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Période
            </label>
            <select
              value={schoolTerm}
              onChange={(e) => setSchoolTerm(e.target.value as TermPeriod)}
              className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
            >
              {SCHOOL_TERMS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Matière (saisie des notes)
          </label>
          <select
            value={activeSubject?.id ?? ''}
            onChange={(e) => setSelectedSubjectId(e.target.value)}
            className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
          >
            {classSubjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} (Coeff {s.coefficient})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Saisie des notes par matière */}
      {activeSubject && classStudents.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[540px]">
            <thead>
              <tr className="bg-[#0A1931] text-white text-xs">
                <th className="py-3 px-4 font-semibold">
                  {isUniv ? 'Étudiant' : 'Élève'}
                </th>
                <th className="py-3 px-3 font-semibold text-center">Devoir 1</th>
                <th className="py-3 px-3 font-semibold text-center">Devoir 2</th>
                <th className="py-3 px-3 font-semibold text-center">Composition</th>
                <th className="py-3 px-4 font-semibold text-right">Moyenne matière</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {classStudents.map((st) => {
                const g = findGradeForPeriod(st.id, activeSubject.id, activeTerm);
                const d1 = g?.devoir1 ?? 0;
                const d2 = g?.devoir2 ?? 0;
                const comp = g?.composition ?? 0;
                const avg = computeSubjectAverage({
                  devoir1: d1,
                  devoir2: d2,
                  composition: comp,
                });

                return (
                  <tr key={st.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#0A1931] dark:text-white">
                        {st.lastName} {st.firstName}
                      </div>
                      <div className="text-xs text-slate-400 font-mono">{st.matricule}</div>
                    </td>
                    <td className="py-2 px-3 text-center">
                      <input
                        type="number"
                        min={0}
                        max={20}
                        step={0.5}
                        disabled={!canEditGrades}
                        value={d1}
                        onChange={(e) => handleGradeChange(st.id, 'devoir1', e.target.value)}
                        className="w-20 min-h-[40px] px-2 text-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums font-mono text-sm"
                      />
                    </td>
                    <td className="py-2 px-3 text-center">
                      <input
                        type="number"
                        min={0}
                        max={20}
                        step={0.5}
                        disabled={!canEditGrades}
                        value={d2}
                        onChange={(e) => handleGradeChange(st.id, 'devoir2', e.target.value)}
                        className="w-20 min-h-[40px] px-2 text-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums font-mono text-sm"
                      />
                    </td>
                    <td className="py-2 px-3 text-center">
                      <input
                        type="number"
                        min={0}
                        max={20}
                        step={0.5}
                        disabled={!canEditGrades}
                        value={comp}
                        onChange={(e) =>
                          handleGradeChange(st.id, 'composition', e.target.value)
                        }
                        className="w-20 min-h-[40px] px-2 text-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums font-mono text-sm"
                      />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="font-bold text-[#0A1931] dark:text-[#D4AF37] tabular-nums">
                        {avg.toFixed(2)} / 20
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Classement général / Résultats LMD & Export Bulletins PDF */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-[#D4AF37]" />
          <h3 className="text-base font-bold text-[#0A1931] dark:text-white">
            {isUniv
              ? `Résultats LMD & Bulletins officiels (${activeClass?.name})`
              : `Classement général & Bulletins officiels (${activeClass?.name})`}
          </h3>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {rankings.map((item, idx) => (
            <div
              key={item.student.id}
              className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
            >
              <div className="flex items-start sm:items-center gap-3">
                <span className="w-9 h-9 rounded-lg bg-[#0A1931] dark:bg-[#162C52] dark:border dark:border-[#D4AF37]/40 text-[#D4AF37] text-xs font-bold flex items-center justify-center tabular-nums shrink-0">
                  {idx + 1}e
                </span>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-[#0A1931] dark:text-white">
                      {item.student.lastName} {item.student.firstName}
                    </span>
                    {isUniv && (
                      <span
                        className={`px-2.5 py-0.5 rounded-full border text-[13px] font-bold ${getMentionBadgeClass(
                          item.mention
                        )}`}
                      >
                        {item.mention}
                      </span>
                    )}
                  </div>
                  {isUniv ? (
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>
                        Moyenne Semestre 1 :{' '}
                        <strong className="text-[#0A1931] dark:text-white">
                          {item.s1 !== null ? `${item.s1.toFixed(2)} / 20` : '—'}
                        </strong>
                      </span>
                      <span>
                        Moyenne Semestre 2 :{' '}
                        <strong className="text-[#0A1931] dark:text-white">
                          {item.s2 !== null ? `${item.s2.toFixed(2)} / 20` : '—'}
                        </strong>
                      </span>
                      <span>
                        Moyenne Générale :{' '}
                        <strong className="text-[#B59024] dark:text-[#D4AF37]">
                          {item.average.toFixed(2)} / 20
                        </strong>
                      </span>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      Moyenne générale :{' '}
                      <strong className="text-[#0A1931] dark:text-white">
                        {item.average.toFixed(2)} / 20
                      </strong>{' '}
                      · {getAppreciation(item.average)}
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleExportBulletin(item.student.id)}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#0A1931] dark:bg-[#162C52] dark:border dark:border-[#D4AF37]/50 text-[#D4AF37] hover:bg-[#12284B] dark:hover:bg-[#1E3B6E] text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                <FileDown className="w-4 h-4" />
                <span>Télécharger Bulletin PDF</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

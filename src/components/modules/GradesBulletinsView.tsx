import React, {useMemo, useState} from 'react';
import {Award, FileDown, Lock, Save} from 'lucide-react';
import type {AppDatabase, GradeEntry, School, TermPeriod, UserRole} from '../../types';
import {
  generateBulletinPDF,
  getAppreciation,
  type BulletinRow,
} from '../../utils/pdfGenerator';
import {
  computeStudentTermAverage,
  computeSubjectAverage,
  getTeacherClassIds,
} from '../../utils/storage';

interface GradesBulletinsViewProps {
  db: AppDatabase;
  activeSchool: School;
  isSuperAdminAllMode: boolean;
  role: UserRole;
  linkedStudentId?: string;
  linkedTeacherId?: string;
  onSaveGrade: (entry: GradeEntry) => void;
}

const TERMS: TermPeriod[] = ['Trimestre 1', 'Trimestre 2', 'Trimestre 3'];

export const GradesBulletinsView: React.FC<GradesBulletinsViewProps> = ({
  db,
  activeSchool,
  isSuperAdminAllMode,
  role,
  linkedStudentId,
  linkedTeacherId,
  onSaveGrade,
}) => {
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
  const [term, setTerm] = useState<TermPeriod>('Trimestre 1');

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

  const classStudents = db.students.filter((s) => s.classId === activeClass?.id);

  const canEditGrades = ['recteur', 'enseignant'].includes(role);

  const [savedNotice, setSavedNotice] = useState('');

  // Classement automatique pour les bulletins
  const rankings = useMemo(() => {
    if (!activeClass) return [];
    const list = classStudents.map((st) => ({
      student: st,
      average: computeStudentTermAverage(
        st.id,
        activeClass.id,
        term,
        db.grades,
        db.subjects
      ),
    }));
    list.sort((a, b) => b.average - a.average);
    return list;
  }, [activeClass, classStudents, term, db.grades, db.subjects]);

  const handleGradeChange = (
    studentId: string,
    field: 'devoir1' | 'devoir2' | 'composition',
    rawVal: string
  ) => {
    if (!activeClass || !activeSubject) return;
    const val = Math.max(0, Math.min(20, Number(rawVal) || 0));
    const existing = db.grades.find(
      (g) =>
        g.studentId === studentId &&
        g.subjectId === activeSubject.id &&
        g.term === term
    );
    const updated: GradeEntry = {
      id: existing?.id ?? `g-${studentId}-${activeSubject.id}-${term}`,
      schoolId: activeClass.schoolId,
      studentId,
      subjectId: activeSubject.id,
      classId: activeClass.id,
      term,
      devoir1: existing?.devoir1 ?? 0,
      devoir2: existing?.devoir2 ?? 0,
      composition: existing?.composition ?? 0,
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
      const g = db.grades.find(
        (gr) => gr.studentId === student.id && gr.subjectId === sub.id && gr.term === term
      );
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
        appreciation: getAppreciation(avg),
      };
    });

    const rankIdx = rankings.findIndex((r) => r.student.id === student.id);
    const overallAverage = rankIdx >= 0 ? rankings[rankIdx].average : 0;

    generateBulletinPDF({
      school,
      student,
      studentClass: activeClass,
      term,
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

  // Vue dédiée Étudiant
  if (role === 'etudiant' && studentObj && activeClass) {
    const rankIdx = rankings.findIndex((r) => r.student.id === studentObj.id);
    const myAvg = rankIdx >= 0 ? rankings[rankIdx].average : 0;

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#0A1931] dark:text-white">Mes Notes &amp; Bulletin PDF</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {activeClass.name} · {term}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={term}
              onChange={(e) => setTerm(e.target.value as TermPeriod)}
              className="min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
            >
              {TERMS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => handleExportBulletin(studentObj.id)}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#0A1931] dark:bg-[#162C52] dark:border dark:border-[#D4AF37]/50 text-[#D4AF37] text-xs font-bold hover:bg-[#12284B] dark:hover:bg-[#1E3B6E] cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              <span>Bulletin PDF</span>
            </button>
          </div>
        </div>

        <div className="bg-[#0A1931] dark:bg-[#13294B] dark:border dark:border-[#D4AF37]/40 text-white rounded-2xl p-5 flex items-center justify-between">
          <div>
            <div className="text-xs text-[#D4AF37]">Moyenne Générale ({term})</div>
            <div className="text-2xl font-bold mt-1 tabular-nums">{myAvg.toFixed(2)} / 20</div>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-300">Rang</div>
            <div className="text-xl font-bold text-[#D4AF37] mt-1 tabular-nums">
              {rankIdx >= 0 ? rankIdx + 1 : 1} / {classStudents.length}
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          {classSubjects.map((sub) => {
            const g = db.grades.find(
              (gr) =>
                gr.studentId === studentObj.id && gr.subjectId === sub.id && gr.term === term
            );
            const avg = g ? computeSubjectAverage(g) : 0;
            return (
              <div key={sub.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="font-semibold text-sm text-[#0A1931] dark:text-white">{sub.name}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    Coeff {sub.coefficient} · Dev1: {g?.devoir1 ?? '—'} · Dev2: {g?.devoir2 ?? '—'} · Comp: {g?.composition ?? '—'}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-base text-[#0A1931] dark:text-white tabular-nums">
                    {avg.toFixed(2)} / 20
                  </div>
                  <div className="text-xs text-[#B59024] dark:text-[#D4AF37] font-medium">
                    {getAppreciation(avg)}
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
          <h2 className="text-xl font-bold text-[#0A1931] dark:text-white">Notes &amp; Bulletins PDF</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Moyenne matière = (Devoir 1 + Devoir 2 + 2×Composition) ÷ 4
          </p>
        </div>
        {savedNotice && (
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <Save className="w-3.5 h-3.5" />
            <span>{savedNotice}</span>
          </div>
        )}
      </div>

      {/* Filtres Classe / Trimestre / Matière */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Classe</label>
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
            className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
          >
            {scopedClasses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Période</label>
          <select
            value={term}
            onChange={(e) => setTerm(e.target.value as TermPeriod)}
            className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
          >
            {TERMS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Matière (saisie des notes)
          </label>
          <select
            value={activeSubject?.id ?? ''}
            onChange={(e) => setSelectedSubjectId(e.target.value)}
            className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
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
                <th className="py-3 px-4 font-semibold">Élève / Étudiant</th>
                <th className="py-3 px-3 font-semibold text-center">Devoir 1</th>
                <th className="py-3 px-3 font-semibold text-center">Devoir 2</th>
                <th className="py-3 px-3 font-semibold text-center">Composition</th>
                <th className="py-3 px-4 font-semibold text-right">Moyenne matière</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {classStudents.map((st) => {
                const g = db.grades.find(
                  (gr) =>
                    gr.studentId === st.id &&
                    gr.subjectId === activeSubject.id &&
                    gr.term === term
                );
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
                        className="w-20 min-h-[38px] px-2 text-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums font-mono text-sm"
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
                        className="w-20 min-h-[38px] px-2 text-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums font-mono text-sm"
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
                        className="w-20 min-h-[38px] px-2 text-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums font-mono text-sm"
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

      {/* Classement général & Export Bulletins PDF */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-[#D4AF37]" />
          <h3 className="text-base font-bold text-[#0A1931] dark:text-white">
            Classement général &amp; Bulletins officiels ({activeClass?.name})
          </h3>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {rankings.map((item, idx) => (
            <div
              key={item.student.id}
              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-lg bg-[#0A1931] dark:bg-[#162C52] dark:border dark:border-[#D4AF37]/40 text-[#D4AF37] text-xs font-bold flex items-center justify-center tabular-nums shrink-0">
                  {idx + 1}e
                </span>
                <div>
                  <div className="font-semibold text-sm text-[#0A1931] dark:text-white">
                    {item.student.lastName} {item.student.firstName}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    Moyenne générale :{' '}
                    <strong className="text-[#0A1931] dark:text-white">
                      {item.average.toFixed(2)} / 20
                    </strong>{' '}
                    · {getAppreciation(item.average)}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleExportBulletin(item.student.id)}
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-1.5 rounded-xl bg-[#0A1931] dark:bg-[#162C52] dark:border dark:border-[#D4AF37]/50 text-[#D4AF37] hover:bg-[#12284B] dark:hover:bg-[#1E3B6E] text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                <FileDown className="w-4 h-4" />
                <span>Bulletin PDF</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

import React, {useState} from 'react';
import {Award, BookOpen, FileDown, GraduationCap} from 'lucide-react';
import {RDC_TRIMESTERS} from '../currency';
import {generateRDCBulletinPDF} from '../pdfGenerator';
import type {
  RDCAppDatabase,
  RDCExamPeriod,
  RDCGradeEntry,
  RDCLmdSemester,
  RDCLmdSession,
  RDCRole,
  RDCSchool,
  RDCTrimester,
} from '../types';

interface GradesExamsViewRDCProps {
  db: RDCAppDatabase;
  school: RDCSchool;
  role: RDCRole;
  linkedStudentId?: string;
  isReadOnly?: boolean;
  onSaveGrade: (entry: RDCGradeEntry) => void;
}

export const GradesExamsViewRDC: React.FC<GradesExamsViewRDCProps> = ({
  db,
  school,
  role,
  linkedStudentId,
  isReadOnly = false,
  onSaveGrade,
}) => {
  const isInstitut = school.kind === 'institut';
  const schoolClasses = db.classes.filter((c) => c.schoolId === school.id);
  const [selectedClassId, setSelectedClassId] = useState(schoolClasses[0]?.id ?? '');
  const [trimester, setTrimester] = useState<RDCTrimester>('1er Trimestre');
  const [semester, setSemester] = useState<RDCLmdSemester>('Semestre 1');
  const [session, setSession] = useState<RDCLmdSession>('Ordinaire');

  const activePeriod: RDCExamPeriod = isInstitut
    ? (`${semester} - ${session}` as RDCExamPeriod)
    : trimester;

  const activeClass = schoolClasses.find((c) => c.id === selectedClassId) ?? schoolClasses[0];
  const classSubjects = db.subjects.filter((s) => s.classId === activeClass?.id);
  const [subjectId, setSubjectId] = useState(classSubjects[0]?.id ?? '');
  const activeSubject = classSubjects.find((s) => s.id === subjectId) ?? classSubjects[0];

  const students = db.students.filter((s) =>
    role === 'etudiant'
      ? s.id === linkedStudentId
      : s.classId === activeClass?.id && s.registrationStatus === 'Validée'
  );

  const canEdit = !isReadOnly && ['direction', 'enseignant'].includes(role);

  const avg = (d1: number, d2: number, ex: number) => (d1 + d2 + ex * 2) / 4;

  const updateGrade = (
    studentId: string,
    field: 'devoir1' | 'devoir2' | 'examen',
    value: string
  ) => {
    if (!canEdit || !activeClass || !activeSubject) return;
    const clamped = Math.max(0, Math.min(20, Number(value) || 0));
    const existing = db.grades.find(
      (g) =>
        g.studentId === studentId &&
        g.subjectId === activeSubject.id &&
        g.period === activePeriod
    );
    onSaveGrade({
      id: existing?.id ?? `rdc-g-${studentId}-${activeSubject.id}-${activePeriod}`,
      schoolId: school.id,
      studentId,
      subjectId: activeSubject.id,
      classId: activeClass.id,
      period: activePeriod,
      devoir1: existing?.devoir1 ?? 0,
      devoir2: existing?.devoir2 ?? 0,
      examen: existing?.examen ?? 0,
      [field]: clamped,
    });
  };

  const handleDownloadBulletin = (studentId: string) => {
    if (!activeClass) return;
    const st = db.students.find((s) => s.id === studentId);
    if (!st) return;
    const rows = classSubjects.map((sub) => {
      const g = db.grades.find(
        (x) => x.studentId === st.id && x.subjectId === sub.id && x.period === activePeriod
      );
      const d1 = g?.devoir1 ?? 0;
      const d2 = g?.devoir2 ?? 0;
      const ex = g?.examen ?? 0;
      return {
        subjectName: sub.name,
        coefficient: sub.coefficient,
        devoir1: d1,
        devoir2: d2,
        examen: ex,
        average: avg(d1, d2, ex),
      };
    });
    const totalCoeff = rows.reduce((a, r) => a + r.coefficient, 0);
    const overall =
      totalCoeff > 0
        ? rows.reduce((a, r) => a + r.average * r.coefficient, 0) / totalCoeff
        : 0;
    generateRDCBulletinPDF({
      school,
      student: st,
      cls: activeClass,
      period: activePeriod,
      rows,
      overallAverage: overall,
    });
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-[#0B6B4A] dark:text-[#F2B705]">
          {isInstitut ? 'Examens LMD (Semestre + Session)' : 'Examens par Trimestre, EXETAT & TENASOSP'}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {isInstitut
            ? 'Organisation LMD de la RDC : Semestre 1 & 2, Session Ordinaire / Rattrapage, Finalistes Stage + Mémoire + Soutenance.'
            : 'Organisation scolaire RDC : 1er, 2ème, 3ème Trimestre + épreuves nationales EXETAT & TENASOSP.'}
        </p>
      </div>

      {/* Cartes EXETAT / TENASOSP pour École ou LMD Finalistes pour Institut */}
      {isInstitut ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-1.5">
            <div className="font-bold text-[#0B6B4A] dark:text-[#F2B705] flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-[#0B6B4A] dark:text-[#F2B705]" />
              <span>1er Semestre</span>
            </div>
            <div>Cours · Session Ordinaire · Session de Rattrapage · Délibération</div>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-1.5">
            <div className="font-bold text-[#0B6B4A] dark:text-[#F2B705] flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-[#0B6B4A] dark:text-[#F2B705]" />
              <span>2ème Semestre</span>
            </div>
            <div>Cours · Session Ordinaire · Session de Rattrapage · Délibération</div>
          </div>
          <div className="p-4 rounded-2xl bg-[#0B6B4A] text-white border-2 border-[#F2B705]/70 shadow-md space-y-1.5">
            <div className="font-bold text-[#F2B705] flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4" />
              <span>Finalistes LMD</span>
            </div>
            <div>Stage professionnel + Mémoire + Soutenance</div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-[#0B6B4A]/30 shadow-sm space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-[#0B6B4A] dark:text-white flex items-center gap-1.5">
                <Award className="w-4 h-4 text-[#0B6B4A] dark:text-[#F2B705]" />
                EXETAT / Examen d'État
              </span>
              <span className={`px-2 py-0.5 rounded-full font-bold ${school.exams.exetatEnabled ? 'bg-emerald-100 text-[#0B6B4A]' : 'bg-slate-200 text-slate-600'}`}>
                {school.exams.exetatEnabled ? 'Activé' : 'Désactivé'}
              </span>
            </div>
            <p className="text-slate-600 dark:text-slate-300">
              Session : <strong>{school.exams.exetatSessionYear}</strong> · Centre :{' '}
              <strong className="font-mono">{school.exams.exetatCenterCode || 'Non défini'}</strong>
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-[#F2B705]/60 shadow-sm space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-[#0B6B4A] dark:text-white flex items-center gap-1.5">
                <Award className="w-4 h-4 text-[#F2B705]" />
                TENASOSP (8ème EB)
              </span>
              <span className={`px-2 py-0.5 rounded-full font-bold ${school.exams.tenasospEnabled ? 'bg-emerald-100 text-[#0B6B4A]' : 'bg-slate-200 text-slate-600'}`}>
                {school.exams.tenasospEnabled ? 'Activé' : 'Désactivé'}
              </span>
            </div>
            <p className="text-slate-600 dark:text-slate-300">
              Session : <strong>{school.exams.tenasospSessionYear}</strong> · Centre :{' '}
              <strong className="font-mono">{school.exams.tenasospCenterCode || 'Non défini'}</strong>
            </p>
          </div>
        </div>
      )}

      {/* Filtres */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="block text-xs font-bold mb-1">Classe / Filière</label>
          <select
            value={activeClass?.id ?? ''}
            onChange={(e) => {
              setSelectedClassId(e.target.value);
              const nextSubs = db.subjects.filter((s) => s.classId === e.target.value);
              setSubjectId(nextSubs[0]?.id ?? '');
            }}
            className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          >
            {schoolClasses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {isInstitut ? (
          <>
            <div>
              <label className="block text-xs font-bold mb-1">Semestre</label>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value as RDCLmdSemester)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                <option value="Semestre 1">Semestre 1</option>
                <option value="Semestre 2">Semestre 2</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Session</label>
              <select
                value={session}
                onChange={(e) => setSession(e.target.value as RDCLmdSession)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                <option value="Ordinaire">Session Ordinaire</option>
                <option value="Rattrapage">Session de Rattrapage</option>
              </select>
            </div>
          </>
        ) : (
          <div>
            <label className="block text-xs font-bold mb-1">Trimestre</label>
            <select
              value={trimester}
              onChange={(e) => setTrimester(e.target.value as RDCTrimester)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            >
              {RDC_TRIMESTERS.map((tr) => (
                <option key={tr} value={tr}>
                  {tr}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-xs font-bold mb-1">Matière / Cours</label>
          <select
            value={activeSubject?.id ?? ''}
            onChange={(e) => setSubjectId(e.target.value)}
            className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          >
            {classSubjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} (Coeff {s.coefficient})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tableau des notes */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[600px]">
          <thead>
            <tr className="bg-[#0B6B4A] text-white text-xs uppercase tracking-wide border-b-2 border-[#F2B705]">
              <th className="py-3.5 px-4 font-bold">Élève / Étudiant</th>
              <th className="py-3.5 px-3 font-bold text-center">Devoir 1</th>
              <th className="py-3.5 px-3 font-bold text-center">Devoir 2</th>
              <th className="py-3.5 px-3 font-bold text-center">Examen</th>
              <th className="py-3.5 px-3 font-bold text-right">Moyenne</th>
              <th className="py-3.5 px-4 font-bold text-right">Bulletin</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm tabular-nums">
            {students.map((st) => {
              const g = activeSubject
                ? db.grades.find(
                    (x) =>
                      x.studentId === st.id &&
                      x.subjectId === activeSubject.id &&
                      x.period === activePeriod
                  )
                : undefined;
              const d1 = g?.devoir1 ?? 0;
              const d2 = g?.devoir2 ?? 0;
              const ex = g?.examen ?? 0;
              return (
                <tr key={st.id} className="hover:bg-[#0B6B4A]/5 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-bold text-[#0B6B4A] dark:text-white">
                    {st.lastName.toUpperCase()} {st.firstName}
                  </td>
                  <td className="py-2 px-3 text-center">
                    <input
                      type="number"
                      min={0}
                      max={20}
                      step={0.5}
                      disabled={!canEdit}
                      value={d1}
                      onChange={(e) => updateGrade(st.id, 'devoir1', e.target.value)}
                      className="w-20 min-h-[38px] text-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </td>
                  <td className="py-2 px-3 text-center">
                    <input
                      type="number"
                      min={0}
                      max={20}
                      step={0.5}
                      disabled={!canEdit}
                      value={d2}
                      onChange={(e) => updateGrade(st.id, 'devoir2', e.target.value)}
                      className="w-20 min-h-[38px] text-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </td>
                  <td className="py-2 px-3 text-center">
                    <input
                      type="number"
                      min={0}
                      max={20}
                      step={0.5}
                      disabled={!canEdit}
                      value={ex}
                      onChange={(e) => updateGrade(st.id, 'examen', e.target.value)}
                      className="w-20 min-h-[38px] text-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </td>
                  <td className="py-3 px-3 text-right font-bold text-[#0B6B4A] dark:text-[#F2B705]">
                    {avg(d1, d2, ex).toFixed(2)} / 20
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleDownloadBulletin(st.id)}
                      className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-xl bg-[#F2B705] hover:bg-[#d9a304] text-[#073B2A] text-xs font-bold shadow-sm cursor-pointer"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      <span>PDF</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

import React, {useState} from 'react';
import {BookOpen, Layers, Lock, Plus, Trash2} from 'lucide-react';
import type {AppDatabase, School, SchoolClass, Subject, UserRole} from '../../types';
import {formatFCFA} from '../../utils/pdfGenerator';
import {
  getEffectiveRegistrationFee,
  getTeacherClassIds,
  isStudentValidatedForClassList,
} from '../../utils/storage';

interface ClassesSubjectsViewProps {
  db: AppDatabase;
  activeSchool: School;
  isSuperAdminAllMode: boolean;
  role: UserRole;
  linkedTeacherId?: string;
  onSaveClass: (cls: SchoolClass) => void;
  onDeleteClass: (classId: string) => void;
  onSaveSubject: (sub: Subject) => void;
  onDeleteSubject: (subjectId: string) => void;
}

export const ClassesSubjectsView: React.FC<ClassesSubjectsViewProps> = ({
  db,
  activeSchool,
  isSuperAdminAllMode,
  role,
  linkedTeacherId,
  onSaveClass,
  onDeleteClass,
  onSaveSubject,
  onDeleteSubject,
}) => {
  const [subTab, setSubTab] = useState<'classes' | 'subjects'>('classes');
  const canEdit = role === 'recteur';
  const canAccess = ['recteur', 'enseignant'].includes(role);

  const teacherClassIds =
    role === 'enseignant'
      ? getTeacherClassIds(linkedTeacherId, activeSchool.id, db.subjects, db.scheduleSlots)
      : [];

  const classes = db.classes.filter((c) => {
    const matchesSchool = isSuperAdminAllMode ? true : c.schoolId === activeSchool.id;
    return role === 'enseignant' ? matchesSchool && teacherClassIds.includes(c.id) : matchesSchool;
  });
  const subjects = db.subjects.filter((s) => {
    const matchesSchool = isSuperAdminAllMode ? true : s.schoolId === activeSchool.id;
    return role === 'enseignant'
      ? matchesSchool && s.teacherId === linkedTeacherId
      : matchesSchool;
  });
  const teachers = db.teachers.filter((t) =>
    isSuperAdminAllMode ? true : t.schoolId === activeSchool.id
  );

  // Class form
  const [cName, setCName] = useState('');
  const [cLevel, setCLevel] = useState('Secondaire');
  const [cCap, setCCap] = useState(40);
  const [cFee, setCFee] = useState(250000);
  const [cRegFee, setCRegFee] = useState('');

  // Subject form
  const [sName, setSName] = useState('');
  const [sClassId, setSClassId] = useState(classes[0]?.id ?? '');
  const [sCoeff, setSCoeff] = useState(3);
  const [sHours, setSHours] = useState(4);
  const [sTeacherId, setSTeacherId] = useState(teachers[0]?.id ?? '');

  const handleAddClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim()) return;
    onSaveClass({
      id: `c-${Date.now()}`,
      schoolId: activeSchool.id,
      name: cName.trim(),
      level: cLevel.trim(),
      capacity: Number(cCap) || 40,
      annualFee: Number(cFee) || 0,
      registrationFee: cRegFee.trim() === '' ? undefined : Math.max(0, Number(cRegFee) || 0),
    });
    setCName('');
    setCRegFee('');
  };

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    const targetCls = classes.find((c) => c.id === sClassId) ?? classes[0];
    if (!sName.trim() || !targetCls) return;
    onSaveSubject({
      id: `sub-${Date.now()}`,
      schoolId: targetCls.schoolId,
      classId: targetCls.id,
      name: sName.trim(),
      coefficient: Number(sCoeff) || 1,
      weeklyHours: Number(sHours) || 2,
      teacherId: sTeacherId || teachers[0]?.id || '',
    });
    setSName('');
  };

  if (!canAccess) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-2">
        <Lock className="w-8 h-8 text-[#D4AF37] mx-auto" />
        <p className="text-sm font-semibold text-[#0A1931] dark:text-white">
          L'accès aux classes et matières est réservé au Recteur / Directeur et aux Enseignants.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#0A1931] dark:text-white">
            {role === 'enseignant' ? 'Mes Classes & Matières' : 'Classes & Matières'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {role === 'enseignant'
              ? 'Classes attribuées et matières enseignées'
              : 'Organisation pédagogique, coefficients et frais annuels'}
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800 self-start">
          <button
            type="button"
            onClick={() => setSubTab('classes')}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              subTab === 'classes'
                ? 'bg-[#0A1931] dark:bg-[#162C52] text-[#D4AF37] dark:border dark:border-[#D4AF37]/40'
                : 'text-slate-700 dark:text-slate-300 hover:text-[#0A1931] dark:hover:text-white'
            }`}
          >
            Classes ({classes.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('subjects')}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              subTab === 'subjects'
                ? 'bg-[#0A1931] dark:bg-[#162C52] text-[#D4AF37] dark:border dark:border-[#D4AF37]/40'
                : 'text-slate-700 dark:text-slate-300 hover:text-[#0A1931] dark:hover:text-white'
            }`}
          >
            Matières ({subjects.length})
          </button>
        </div>
      </div>

      {subTab === 'classes' ? (
        <div className="space-y-5">
          {canEdit && (
            <form
              onSubmit={handleAddClass}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nom de la classe *
                </label>
                <input
                  type="text"
                  required
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  placeholder="Ex. Seconde S"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white dark:placeholder-slate-400"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Cycle / Niveau
                </label>
                <input
                  type="text"
                  value={cLevel}
                  onChange={(e) => setCLevel(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Capacité max
                </label>
                <input
                  type="number"
                  min={5}
                  value={cCap}
                  onChange={(e) => setCCap(Number(e.target.value))}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Scolarité (FCFA)
                </label>
                <input
                  type="number"
                  min={0}
                  value={cFee}
                  onChange={(e) => setCFee(Number(e.target.value))}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Inscription (FCFA)
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={cRegFee}
                  onChange={(e) => setCRegFee(e.target.value)}
                  placeholder="Défaut"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white tabular-nums"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-xl bg-[#0A1931] dark:bg-[#162C52] dark:border dark:border-[#D4AF37]/50 text-[#D4AF37] font-bold text-sm hover:bg-[#12284B] dark:hover:bg-[#1E3B6E] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Créer classe</span>
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {classes.map((cls) => {
              const clsSchool = db.schools.find((s) => s.id === cls.schoolId) ?? activeSchool;
              const allInClass = db.students.filter((s) => s.classId === cls.id);
              const validatedCount = allInClass.filter(isStudentValidatedForClassList).length;
              const pendingCount = allInClass.length - validatedCount;
              const classRegFee = getEffectiveRegistrationFee(clsSchool, cls);
              return (
                <div
                  key={cls.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <Layers className="w-4 h-4 text-[#D4AF37]" />
                        <h3 className="font-bold text-base text-[#0A1931] dark:text-white">{cls.name}</h3>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{cls.level}</p>
                    </div>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => onDeleteClass(cls.id)}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/60 cursor-pointer"
                        aria-label="Supprimer classe"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-1.5 text-xs tabular-nums">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 dark:text-slate-300">
                        Effectif définitif :{' '}
                        <strong className="text-[#0A1931] dark:text-white">{validatedCount}</strong> / {cls.capacity}
                        {pendingCount > 0 && (
                          <span className="ml-1.5 text-amber-700 dark:text-amber-400 font-semibold">
                            (+{pendingCount} en attente)
                          </span>
                        )}
                      </span>
                      {role !== 'enseignant' && (
                        <span className="font-bold text-[#0A1931] dark:text-[#D4AF37]">
                          {formatFCFA(cls.annualFee)}
                        </span>
                      )}
                    </div>
                    {role !== 'enseignant' && (
                      <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                        <span>Frais d'inscription</span>
                        <span className="font-semibold text-[#0A1931] dark:text-slate-200">
                          {formatFCFA(classRegFee)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {canEdit && (
            <form
              onSubmit={handleAddSubject}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
            >
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Intitulé de la matière *
                </label>
                <input
                  type="text"
                  required
                  value={sName}
                  onChange={(e) => setSName(e.target.value)}
                  placeholder="Ex. Histoire-Géographie"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white dark:placeholder-slate-400"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Classe
                </label>
                <select
                  value={sClassId || classes[0]?.id || ''}
                  onChange={(e) => setSClassId(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Coefficient
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={sCoeff}
                  onChange={(e) => setSCoeff(Number(e.target.value))}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Enseignant
                </label>
                <select
                  value={sTeacherId || teachers[0]?.id || ''}
                  onChange={(e) => setSTeacherId(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-xl bg-[#0A1931] dark:bg-[#162C52] dark:border dark:border-[#D4AF37]/50 text-[#D4AF37] font-bold text-sm hover:bg-[#12284B] dark:hover:bg-[#1E3B6E] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Ajouter</span>
              </button>
            </form>
          )}

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
            {subjects.map((sub) => {
              const cls = db.classes.find((c) => c.id === sub.classId);
              const teacher = db.teachers.find((t) => t.id === sub.teacherId);
              return (
                <div
                  key={sub.id}
                  className="p-4 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-[#D4AF37] shrink-0" />
                      <span className="font-semibold text-sm text-[#0A1931] dark:text-white truncate">
                        {sub.name}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                      {cls?.name ?? '—'} · Coeff {sub.coefficient} · {sub.weeklyHours}h/sem ·{' '}
                      {teacher?.fullName ?? 'Non assigné'}
                    </div>
                  </div>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => onDeleteSubject(sub.id)}
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/60 shrink-0 cursor-pointer"
                      aria-label="Supprimer matière"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

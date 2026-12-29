import React, {useState} from 'react';
import {BookOpen, Layers, Lock, Plus, Trash2} from 'lucide-react';
import type {AppDatabase, School, SchoolClass, Subject, UserRole} from '../../types';
import {formatFCFA} from '../../utils/pdfGenerator';
import {
  PRESCHOOL_CLASSES,
  PRESCHOOL_SUBJECTS,
  getEffectiveRegistrationFee,
  getTeacherClassIds,
  isPreschoolSchool,
  isStudentValidatedForClassList,
  isValidPreschoolClassName,
} from '../../utils/storage';
import {parseNumericString, sanitizeNumericString} from '../../utils/numberInput';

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
  const canEdit = role === 'secretaire';
  const canAccess = ['recteur', 'secretaire', 'enseignant'].includes(role);

  const teacherClassIds =
    role === 'enseignant'
      ? getTeacherClassIds(linkedTeacherId, activeSchool.id, db.subjects, db.scheduleSlots)
      : [];

  const isPreschool = isPreschoolSchool(activeSchool);

  const classes = db.classes.filter((c) => {
    const matchesSchool = isSuperAdminAllMode ? true : c.schoolId === activeSchool.id;
    if (!matchesSchool) return false;
    if (!isSuperAdminAllMode) {
      if (isPreschool && !isValidPreschoolClassName(c.name)) return false;
      if (!isPreschool && isValidPreschoolClassName(c.name)) return false;
    }
    return role === 'enseignant' ? teacherClassIds.includes(c.id) : true;
  });
  const allowedClassIds = new Set(classes.map((c) => c.id));
  const subjects = db.subjects.filter((s) => {
    const matchesSchool = isSuperAdminAllMode ? true : s.schoolId === activeSchool.id;
    if (!matchesSchool) return false;
    if (!isSuperAdminAllMode && isPreschool && !allowedClassIds.has(s.classId)) return false;
    return role === 'enseignant' ? s.teacherId === linkedTeacherId : true;
  });
  const teachers = db.teachers.filter((t) =>
    isSuperAdminAllMode ? true : t.schoolId === activeSchool.id
  );

  // Class form
  const [cName, setCName] = useState('');
  const [cLevel, setCLevel] = useState(isPreschool ? 'Préscolaire' : 'Secondaire');
  const [cCap, setCCap] = useState<string>('');
  const [cFee, setCFee] = useState<string>('');
  const [cRegFee, setCRegFee] = useState('');

  // Subject form
  const [sName, setSName] = useState('');
  const [sClassId, setSClassId] = useState(classes[0]?.id ?? '');
  const [sCoeff, setSCoeff] = useState<string>('');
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
      capacity: parseNumericString(cCap, isPreschool ? 30 : 40),
      annualFee: parseNumericString(cFee, 0),
      registrationFee: cRegFee.trim() === '' ? undefined : parseNumericString(cRegFee, 0),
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
      coefficient: parseNumericString(sCoeff, 1),
      weeklyHours: Number(sHours) || 2,
      teacherId: sTeacherId || teachers[0]?.id || '',
    });
    setSName('');
  };

  const handleSeedPreschoolSections = () => {
    const ts = Date.now();
    PRESCHOOL_CLASSES.forEach((secName, idx) => {
      const exists = classes.some(
        (c) => c.name.trim().toLowerCase() === secName.toLowerCase()
      );
      if (!exists) {
        onSaveClass({
          id: `c-pre-${ts}-${idx}`,
          schoolId: activeSchool.id,
          name: secName,
          level: 'Préscolaire',
          capacity: 30,
          annualFee: 100000,
          registrationFee: 5000,
        });
      }
    });
  };

  const handleSeedPreschoolSubjects = () => {
    const targetCls = classes.find((c) => c.id === sClassId) ?? classes[0];
    if (!targetCls) return;
    const ts = Date.now();
    PRESCHOOL_SUBJECTS.forEach((subName, idx) => {
      const exists = subjects.some(
        (s) =>
          s.classId === targetCls.id &&
          s.name.trim().toLowerCase() === subName.toLowerCase()
      );
      if (!exists) {
        onSaveSubject({
          id: `sub-pre-${ts}-${idx}`,
          schoolId: targetCls.schoolId,
          classId: targetCls.id,
          name: subName,
          coefficient: 1,
          weeklyHours: 3,
          teacherId: sTeacherId || teachers[0]?.id || '',
        });
      }
    });
  };

  if (!canAccess) {
    return (
      <div className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-8 text-center space-y-2">
        <Lock className="w-8 h-8 text-[#FACC15] mx-auto" />
        <p className="text-sm font-semibold text-[#FFFFFF]">
          L'accès aux classes et matières est réservé au Recteur / Directeur et aux Enseignants.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#FFFFFF]">
            {role === 'enseignant'
              ? isPreschool
                ? 'Mes Sections & Activités'
                : 'Mes Classes & Matières'
              : isPreschool
              ? 'Sections & Matières Préscolaires'
              : 'Classes & Matières'}
          </h2>
          <p className="text-xs text-[#CBD5E1]">
            {isPreschool
              ? 'Petite Section, Moyenne Section, Grande Section · Éveil, Chant, Dessin, Jeux, Langage, Motricité'
              : role === 'enseignant'
              ? 'Classes attribuées et matières enseignées'
              : 'Organisation pédagogique, coefficients et frais annuels'}
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-[#000000] self-start">
          <button
            type="button"
            onClick={() => setSubTab('classes')}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              subTab === 'classes'
                ? 'bg-[#000000] text-[#FACC15]'
                : 'text-[#CBD5E1] hover:text-[#FACC15]'
            }`}
          >
            Classes ({classes.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('subjects')}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              subTab === 'subjects'
                ? 'bg-[#000000] text-[#FACC15]'
                : 'text-[#CBD5E1] hover:text-[#FACC15]'
            }`}
          >
            Matières ({subjects.length})
          </button>
        </div>
      </div>

      {subTab === 'classes' ? (
        <div className="space-y-5">
          {canEdit && isPreschool && (
            <div className="bg-[#111111] rounded-2xl border border-[#D4AF37] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-[#CBD5E1]">
                <div className="font-bold text-[#FACC15]">Sections Préscolaire proposées</div>
                <div className="mt-0.5">
                  Petite Section · Moyenne Section · Grande Section
                </div>
              </div>
              <button
                type="button"
                onClick={handleSeedPreschoolSections}
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-[#FACC15] text-[#000000] text-xs font-bold hover:bg-[#EAB308] cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Ajouter les 3 sections</span>
              </button>
            </div>
          )}

          {canEdit && (
            <form
              onSubmit={handleAddClass}
              className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
            >
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                  {isPreschool ? 'Nom de la section *' : 'Nom de la classe *'}
                </label>
                <input
                  type="text"
                  required
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  placeholder={isPreschool ? 'Ex. Petite Section' : 'Ex. Seconde S'}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                  Cycle / Niveau
                </label>
                <input
                  type="text"
                  value={cLevel}
                  onChange={(e) => setCLevel(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                  Capacité max
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={cCap}
                  placeholder={isPreschool ? 'Ex. 30' : 'Ex. 40'}
                  onChange={(e) => setCCap(sanitizeNumericString(e.target.value))}
                  onFocus={(e) => { if (e.target.value === '0') setCCap(''); }}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/50 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                  Scolarité (FCFA)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={cFee}
                  placeholder={isPreschool ? 'Ex. 100000' : 'Ex. 250000'}
                  onChange={(e) => setCFee(sanitizeNumericString(e.target.value))}
                  onFocus={(e) => { if (e.target.value === '0') setCFee(''); }}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/50 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                  Inscription (FCFA)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={cRegFee}
                  onChange={(e) => setCRegFee(sanitizeNumericString(e.target.value))}
                  onFocus={(e) => { if (e.target.value === '0') setCRegFee(''); }}
                  placeholder="Défaut"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/50 tabular-nums"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-xl bg-[#000000] text-[#FACC15] font-bold text-sm hover:bg-[#1A1A1A] cursor-pointer"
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
                  className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-5 flex flex-col justify-between space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <Layers className="w-4 h-4 text-[#FACC15]" />
                        <h3 className="font-bold text-base text-[#FFFFFF]">{cls.name}</h3>
                      </div>
                      <p className="text-xs text-[#CBD5E1] mt-1">{cls.level}</p>
                    </div>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => onDeleteClass(cls.id)}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-red-400 hover:bg-red-950/60 cursor-pointer"
                        aria-label="Supprimer classe"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="pt-3 border-t border-[#D4AF37]/50 flex flex-col gap-1.5 text-xs tabular-nums">
                    <div className="flex items-center justify-between">
                      <span className="text-[#CBD5E1]">
                        Effectif définitif :{' '}
                        <strong className="text-[#FFFFFF]">{validatedCount}</strong> / {cls.capacity}
                        {pendingCount > 0 && (
                          <span className="ml-1.5 text-[#FACC15] font-semibold">
                            (+{pendingCount} en attente)
                          </span>
                        )}
                      </span>
                      {role !== 'enseignant' && (
                        <span className="font-bold text-[#FFFFFF]">
                          {formatFCFA(cls.annualFee)}
                        </span>
                      )}
                    </div>
                    {role !== 'enseignant' && (
                      <div className="flex items-center justify-between text-[#CBD5E1]">
                        <span>Frais d'inscription</span>
                        <span className="font-semibold text-[#FFFFFF]">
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
          {canEdit && isPreschool && classes.length > 0 && (
            <div className="bg-[#111111] rounded-2xl border border-[#D4AF37] p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-[#CBD5E1]">
                  <div className="font-bold text-[#FACC15]">Matières adaptées Préscolaire</div>
                  <div className="mt-0.5">
                    Éveil · Chant · Dessin · Jeux · Langage · Motricité
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSeedPreschoolSubjects}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-[#FACC15] text-[#000000] text-xs font-bold hover:bg-[#EAB308] cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Ajouter les 6 matières adaptées</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {PRESCHOOL_SUBJECTS.map((subName) => (
                  <button
                    key={subName}
                    type="button"
                    onClick={() => setSName(subName)}
                    className="px-3 py-1.5 rounded-lg border border-[#D4AF37]/60 bg-[#000000] text-xs font-semibold text-[#FACC15] hover:bg-[#1A1A1A] cursor-pointer"
                  >
                    + {subName}
                  </button>
                ))}
              </div>
            </div>
          )}

          {canEdit && (
            <form
              onSubmit={handleAddSubject}
              className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
            >
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                  Intitulé de la matière *
                </label>
                <input
                  type="text"
                  required
                  value={sName}
                  onChange={(e) => setSName(e.target.value)}
                  placeholder={isPreschool ? 'Ex. Éveil, Chant, Dessin...' : 'Ex. Histoire-Géographie'}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                  Classe
                </label>
                <select
                  value={sClassId || classes[0]?.id || ''}
                  onChange={(e) => setSClassId(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#D4AF37]/50 text-sm bg-[#111111] text-[#FFFFFF]"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                  Coefficient
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={sCoeff}
                  placeholder="Ex. 3"
                  onChange={(e) => setSCoeff(sanitizeNumericString(e.target.value))}
                  onFocus={(e) => { if (e.target.value === '0') setSCoeff(''); }}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/50 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                  Enseignant
                </label>
                <select
                  value={sTeacherId || teachers[0]?.id || ''}
                  onChange={(e) => setSTeacherId(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#D4AF37]/50 text-sm bg-[#111111] text-[#FFFFFF]"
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
                className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-xl bg-[#000000] text-[#FACC15] font-bold text-sm hover:bg-[#1A1A1A] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Ajouter</span>
              </button>
            </form>
          )}

          <div className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 divide-y divide-[#D4AF37]/25">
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
                      <BookOpen className="w-4 h-4 text-[#FACC15] shrink-0" />
                      <span className="font-semibold text-sm text-[#FFFFFF] truncate">
                        {sub.name}
                      </span>
                    </div>
                    <div className="text-xs text-[#CBD5E1] mt-1 tabular-nums">
                      {cls?.name ?? '—'} · Coeff {sub.coefficient} · {sub.weeklyHours}h/sem ·{' '}
                      {teacher?.fullName ?? 'Non assigné'}
                    </div>
                  </div>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => onDeleteSubject(sub.id)}
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-red-400 hover:bg-red-950/60 shrink-0 cursor-pointer"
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

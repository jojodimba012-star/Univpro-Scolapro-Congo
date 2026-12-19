import React, {useState} from 'react';
import {Edit3, Plus, Search, Trash2, Upload, User, X} from 'lucide-react';
import type {AppDatabase, School, Student, UserRole} from '../../types';
import {formatFCFA} from '../../utils/pdfGenerator';
import {getTeacherClassIds} from '../../utils/storage';

interface StudentsViewProps {
  db: AppDatabase;
  activeSchool: School;
  isSuperAdminAllMode: boolean;
  role: UserRole;
  linkedStudentId?: string;
  linkedTeacherId?: string;
  onSaveStudent: (student: Student) => void;
  onDeleteStudent: (studentId: string) => void;
}

export const StudentsView: React.FC<StudentsViewProps> = ({
  db,
  activeSchool,
  isSuperAdminAllMode,
  role,
  linkedStudentId,
  linkedTeacherId,
  onSaveStudent,
  onDeleteStudent,
}) => {
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const canEdit = ['recteur', 'secretaire'].includes(role);
  const showTuitionInfo = !['enseignant', 'secretaire'].includes(role);

  const teacherClassIds =
    role === 'enseignant'
      ? getTeacherClassIds(linkedTeacherId, activeSchool.id, db.subjects, db.scheduleSlots)
      : [];

  const scopedClasses = db.classes.filter((c) => {
    const matchesSchool = isSuperAdminAllMode ? true : c.schoolId === activeSchool.id;
    if (role === 'enseignant') {
      return matchesSchool && teacherClassIds.includes(c.id);
    }
    return matchesSchool;
  });

  const scopedStudents = db.students.filter((s) => {
    if (role === 'etudiant' && linkedStudentId) {
      return s.id === linkedStudentId;
    }
    const matchesSchool = isSuperAdminAllMode ? true : s.schoolId === activeSchool.id;
    if (role === 'enseignant' && !teacherClassIds.includes(s.classId)) {
      return false;
    }
    const matchesClass = classFilter === 'all' ? true : s.classId === classFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      `${s.firstName} ${s.lastName} ${s.matricule}`.toLowerCase().includes(q);
    return matchesSchool && matchesClass && matchesSearch;
  });

  // Form state
  const [schoolId, setSchoolId] = useState(activeSchool.id);
  const [matricule, setMatricule] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState<'M' | 'F' | ''>('');
  const [birthDate, setBirthDate] = useState('2007-01-15');
  const [classId, setClassId] = useState('');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [totalFeeDue, setTotalFeeDue] = useState(250000);
  const [totalFeePaid, setTotalFeePaid] = useState(0);
  const [photo, setPhoto] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState('');

  const openCreateModal = () => {
    const targetSchool = db.schools.find((s) => s.id === activeSchool.id) ?? db.schools[0];
    const firstClass = db.classes.find((c) => c.schoolId === targetSchool.id);
    setEditingStudent(null);
    setSchoolId(targetSchool.id);
    setMatricule(
      `${targetSchool.logoText}-2026-${String(db.students.length + 1).padStart(3, '0')}`
    );
    setFirstName('');
    setLastName('');
    setGender('');
    setBirthDate('2008-03-15');
    setClassId(firstClass?.id ?? '');
    setParentName('');
    setParentPhone('+242 06 ');
    setTotalFeeDue(firstClass?.annualFee ?? 200000);
    setTotalFeePaid(0);
    setPhoto(undefined);
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (st: Student) => {
    setEditingStudent(st);
    setSchoolId(st.schoolId);
    setMatricule(st.matricule);
    setFirstName(st.firstName);
    setLastName(st.lastName);
    setGender(st.gender);
    setFormError('');
    setBirthDate(st.birthDate);
    setClassId(st.classId);
    setParentName(st.parentName);
    setParentPhone(st.parentPhone);
    setTotalFeeDue(st.totalFeeDue);
    setTotalFeePaid(st.totalFeePaid);
    setPhoto(st.photo);
    setIsModalOpen(true);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !classId) {
      setFormError('Veuillez remplir le nom, le prénom et la classe.');
      return;
    }
    if (gender !== 'M' && gender !== 'F') {
      setFormError('Veuillez sélectionner le sexe / genre (Masculin ou Féminin).');
      return;
    }
    onSaveStudent({
      id: editingStudent?.id ?? `st-${Date.now()}`,
      schoolId,
      matricule: matricule.trim(),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      gender,
      birthDate,
      classId,
      photo,
      parentName: parentName.trim() || 'Parent / Tuteur',
      parentPhone: parentPhone.trim() || '+242',
      totalFeeDue: Number(totalFeeDue) || 0,
      totalFeePaid: Number(totalFeePaid) || 0,
      enrollmentDate: editingStudent?.enrollmentDate ?? new Date().toISOString().slice(0, 10),
      status: 'Actif',
      registrationStatus: editingStudent?.registrationStatus,
    });
    setFormError('');
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#0A1931] dark:text-white">
            {role === 'enseignant' ? 'Mes Élèves' : 'Gestion des Étudiants & Élèves'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {scopedStudents.length} dossier{scopedStudents.length > 1 ? 's' : ''} affiché
            {scopedStudents.length > 1 ? 's' : ''}
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#0A1931] dark:bg-[#162C52] dark:border dark:border-[#D4AF37]/50 text-[#D4AF37] text-sm font-bold hover:bg-[#12284B] dark:hover:bg-[#1E3B6E] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter un élève</span>
          </button>
        )}
      </div>

      {role !== 'etudiant' && (
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par nom, prénom ou matricule..."
              className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white dark:placeholder-slate-400 focus:outline-none focus:border-[#0A1931] dark:focus:border-[#D4AF37]"
            />
          </div>
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-[#0A1931] dark:focus:border-[#D4AF37]"
          >
            <option value="all">Toutes les classes</option>
            {scopedClasses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {scopedStudents.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
          <User className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
            Aucun élève ne correspond à votre recherche.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {scopedStudents.map((st) => {
            const cls = db.classes.find((c) => c.id === st.classId);
            const remaining = Math.max(0, st.totalFeeDue - st.totalFeePaid);
            const paidPct = st.totalFeeDue > 0 ? Math.min(100, Math.round((st.totalFeePaid / st.totalFeeDue) * 100)) : 100;
            return (
              <div
                key={st.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between space-y-4"
              >
                <div className="flex items-start gap-3.5">
                  {st.photo ? (
                    <img
                      src={st.photo}
                      alt={`${st.firstName} ${st.lastName}`}
                      className="w-14 h-14 rounded-xl object-cover border border-[#D4AF37]/50 shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-[#0A1931] dark:bg-[#162C52] dark:border dark:border-[#D4AF37]/40 text-[#D4AF37] font-bold text-base flex items-center justify-center shrink-0">
                      {st.firstName[0]}
                      {st.lastName[0]}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-bold text-base text-[#0A1931] dark:text-white truncate">
                        {st.lastName.toUpperCase()} {st.firstName}
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                          st.registrationStatus === 'En attente'
                            ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300'
                            : 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {st.registrationStatus ?? 'Validée'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      <span className="font-mono">{st.matricule}</span>
                      <span>·</span>
                      <span className="font-semibold text-[#0A1931] dark:text-slate-200">
                        {st.gender === 'F' ? 'Féminin' : 'Masculin'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                      {cls?.name ?? 'Classe non définie'} · {st.parentPhone}
                    </div>
                    {st.filiere && (
                      <div className="text-[11px] text-[#B59024] dark:text-[#D4AF37] truncate mt-0.5">
                        {st.filiere} {st.academicYear ? `(${st.academicYear})` : ''}
                      </div>
                    )}
                  </div>
                </div>

                {showTuitionInfo && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400">Scolarité payée</span>
                      <span className="font-semibold text-[#0A1931] dark:text-white tabular-nums">
                        {formatFCFA(st.totalFeePaid)} / {formatFCFA(st.totalFeeDue)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          remaining === 0 ? 'bg-emerald-600' : 'bg-[#D4AF37]'
                        }`}
                        style={{width: `${paidPct}%`}}
                      />
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className={remaining === 0 ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-amber-700 dark:text-amber-400 font-semibold'}>
                        {remaining === 0 ? 'Soldé' : `Reste : ${formatFCFA(remaining)}`}
                      </span>
                      <span className="text-slate-400 tabular-nums">{paidPct}%</span>
                    </div>
                  </div>
                )}

                {canEdit && (
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => openEditModal(st)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#0A1931] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Modifier</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteStudent(st.id)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-800 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/60 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Supprimer</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Ajout / Modification Étudiant */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="sticky top-0 bg-[#0A1931] px-6 py-4 flex items-center justify-between border-b-2 border-[#D4AF37]">
              <h3 className="text-base font-bold text-white">
                {editingStudent ? "Modifier l'étudiant" : 'Nouvel étudiant / élève'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-medium">
                  {formError}
                </div>
              )}
              {isSuperAdminAllMode && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Établissement
                  </label>
                  <select
                    value={schoolId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSchoolId(nextId);
                      const firstCls = db.classes.find((c) => c.schoolId === nextId);
                      setClassId(firstCls?.id ?? '');
                      if (firstCls) setTotalFeeDue(firstCls.annualFee);
                    }}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                  >
                    {db.schools.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.shortName}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nom de famille *
                  </label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Prénom(s) *
                  </label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <fieldset className="min-w-0">
                <legend className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Sexe / Genre *
                </legend>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      {value: 'M', label: 'Masculin'},
                      {value: 'F', label: 'Féminin'},
                    ] as const
                  ).map((option) => {
                    const selected = gender === option.value;
                    return (
                      <label
                        key={option.value}
                        className={`flex items-center justify-center gap-2 min-h-[44px] px-3 rounded-xl border text-sm font-semibold cursor-pointer select-none touch-manipulation transition-colors ${
                          selected
                            ? 'bg-[#0A1931] dark:bg-[#162C52] text-[#D4AF37] border-[#D4AF37]'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:border-[#0A1931]/50 dark:hover:border-[#D4AF37]/50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="student-gender"
                          value={option.value}
                          required
                          checked={selected}
                          onChange={() => {
                            setGender(option.value);
                            setFormError('');
                          }}
                          className="accent-[#D4AF37] w-4 h-4 shrink-0"
                        />
                        <span>{option.label}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Matricule
                  </label>
                  <input
                    type="text"
                    value={matricule}
                    onChange={(e) => setMatricule(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Classe *
                  </label>
                  <select
                    value={classId}
                    onChange={(e) => {
                      setClassId(e.target.value);
                      const cls = db.classes.find((c) => c.id === e.target.value);
                      if (cls && !editingStudent) setTotalFeeDue(cls.annualFee);
                    }}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    {db.classes
                      .filter((c) => c.schoolId === schoolId)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {role !== 'secretaire' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Scolarité annuelle (FCFA)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={totalFeeDue}
                      onChange={(e) => setTotalFeeDue(Number(e.target.value))}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Montant déjà payé (FCFA)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={totalFeePaid}
                      onChange={(e) => setTotalFeePaid(Number(e.target.value))}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white tabular-nums"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Parent / Tuteur
                  </label>
                  <input
                    type="text"
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Téléphone parent
                  </label>
                  <input
                    type="tel"
                    value={parentPhone}
                    onChange={(e) => setParentPhone(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Photo de l'élève
                </label>
                <label className="flex items-center gap-3 min-h-[46px] px-4 py-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-[#0A1931] dark:hover:border-[#D4AF37] cursor-pointer bg-slate-50 dark:bg-slate-800/80">
                  <Upload className="w-4 h-4 text-[#0A1931] dark:text-[#D4AF37]" />
                  <span className="text-xs text-slate-600 dark:text-slate-300">
                    {photo ? 'Photo chargée (cliquez pour changer)' : 'Importer une photo'}
                  </span>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] rounded-xl bg-[#0A1931] dark:bg-[#162C52] dark:border dark:border-[#D4AF37]/50 text-[#D4AF37] font-bold text-sm hover:bg-[#12284B] dark:hover:bg-[#1E3B6E] cursor-pointer"
              >
                {editingStudent ? 'Enregistrer les modifications' : "Ajouter l'élève"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

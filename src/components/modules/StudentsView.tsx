import React, {useState} from 'react';
import {
  Edit3,
  KeyRound,
  LayoutGrid,
  List,
  Lock,
  Plus,
  Search,
  ShieldBan,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
  User,
  X,
} from 'lucide-react';
import type {AppDatabase, School, Student, UserRole} from '../../types';
import {formatFCFA} from '../../utils/pdfGenerator';
import {
  getEffectiveRegistrationFee,
  getStudentRegistrationFeeInfo,
  getTeacherClassIds,
  isPreschoolSchool,
  isStudentValidatedForClassList,
  isUniversitySchool,
  isValidPreschoolClassName,
} from '../../utils/storage';
import {parseNumericString, sanitizeNumericString} from '../../utils/numberInput';

interface StudentsViewProps {
  db: AppDatabase;
  activeSchool: School;
  isSuperAdminAllMode: boolean;
  role: UserRole;
  linkedStudentId?: string;
  linkedTeacherId?: string;
  onSaveStudent: (student: Student) => void;
  onDeleteStudent: (studentId: string) => void;
  onSaveStudentAccount?: (student: Student, identifier: string, password: string) => void;
  onToggleBlockStudentAccount?: (userId: string) => void;
  isReadOnly?: boolean;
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
  onSaveStudentAccount,
  onToggleBlockStudentAccount,
  isReadOnly = false,
}) => {
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [displayMode, setDisplayMode] = useState<'table' | 'cards'>('table');
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Compte étudiant (Université / Institut uniquement — créé par la secrétaire)
  const [accountTargetStudent, setAccountTargetStudent] = useState<Student | null>(null);
  const [accountIdentifier, setAccountIdentifier] = useState('');
  const [accountPassword, setAccountPassword] = useState('');
  const [accountError, setAccountError] = useState('');

  const isPreschool = isPreschoolSchool(activeSchool);
  const canEdit = !isReadOnly && role === 'secretaire';
  const canManageStudentAccounts =
    !isReadOnly && role === 'secretaire' && isUniversitySchool(activeSchool);
  const showTuitionInfo = !['enseignant', 'secretaire'].includes(role);

  const teacherClassIds =
    role === 'enseignant'
      ? getTeacherClassIds(linkedTeacherId, activeSchool.id, db.subjects, db.scheduleSlots)
      : [];

  const scopedClasses = db.classes.filter((c) => {
    const matchesSchool = isSuperAdminAllMode ? true : c.schoolId === activeSchool.id;
    if (!matchesSchool) return false;
    if (!isSuperAdminAllMode) {
      if (isPreschool && !isValidPreschoolClassName(c.name)) return false;
      if (!isPreschool && isValidPreschoolClassName(c.name)) return false;
    }
    if (role === 'enseignant') {
      return teacherClassIds.includes(c.id);
    }
    return true;
  });
  const scopedClassIds = new Set(scopedClasses.map((c) => c.id));

  const scopedStudents = db.students.filter((s) => {
    if (role === 'etudiant' || role === 'parent') {
      return Boolean(linkedStudentId) && s.id === linkedStudentId;
    }
    const matchesSchool = isSuperAdminAllMode ? true : s.schoolId === activeSchool.id;
    if (!matchesSchool) return false;
    if (!isSuperAdminAllMode) {
      if (isPreschool && !scopedClassIds.has(s.classId)) return false;
      if (!isPreschool && (s.id.startsWith('s-pre-') || s.matricule.startsWith('PRE-'))) {
        return false;
      }
    }
    if (role === 'enseignant') {
      if (!teacherClassIds.includes(s.classId) || !isStudentValidatedForClassList(s)) {
        return false;
      }
    }
    const matchesClass = classFilter === 'all' ? true : s.classId === classFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      `${s.firstName} ${s.lastName} ${s.matricule}`.toLowerCase().includes(q);
    return matchesClass && matchesSearch;
  });

  // Form state
  const [schoolId, setSchoolId] = useState(activeSchool.id);
  const [establishmentName, setEstablishmentName] = useState('');
  const [matricule, setMatricule] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState<'M' | 'F' | ''>('');
  const [birthDate, setBirthDate] = useState('2007-01-15');
  const [classId, setClassId] = useState('');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [allergies, setAllergies] = useState('');
  const [authorizedPickup, setAuthorizedPickup] = useState('');
  const [totalFeeDue, setTotalFeeDue] = useState<string>('');
  const [totalFeePaid, setTotalFeePaid] = useState<string>('');
  const [photo, setPhoto] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState('');

  const openCreateModal = () => {
    const targetSchool = db.schools.find((s) => s.id === activeSchool.id) ?? db.schools[0];
    const firstClass = db.classes.find((c) => c.schoolId === targetSchool.id);
    setEditingStudent(null);
    setSchoolId(targetSchool.id);
    setEstablishmentName('');
    setMatricule(
      `${targetSchool.logoText}-2026-${String(db.students.length + 1).padStart(3, '0')}`
    );
    setFirstName('');
    setLastName('');
    setGender('');
    setBirthDate(isPreschoolSchool(targetSchool) ? '2022-03-15' : '2008-03-15');
    setClassId(firstClass?.id ?? '');
    setParentName('');
    setParentPhone('+242 06 ');
    setAllergies('');
    setAuthorizedPickup('');
    const defFee = firstClass?.annualFee ?? (isPreschoolSchool(targetSchool) ? 100000 : 200000);
    setTotalFeeDue(defFee > 0 ? String(defFee) : '');
    setTotalFeePaid('');
    setPhoto(undefined);
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (st: Student) => {
    setEditingStudent(st);
    setSchoolId(st.schoolId);
    setEstablishmentName(st.establishmentName ?? '');
    setMatricule(st.matricule);
    setFirstName(st.firstName);
    setLastName(st.lastName);
    setGender(st.gender);
    setFormError('');
    setBirthDate(st.birthDate);
    setClassId(st.classId);
    setParentName(st.parentName);
    setParentPhone(st.parentPhone);
    setAllergies(st.allergies ?? '');
    setAuthorizedPickup(st.authorizedPickup ?? '');
    setTotalFeeDue(st.totalFeeDue > 0 ? String(st.totalFeeDue) : '');
    setTotalFeePaid(st.totalFeePaid > 0 ? String(st.totalFeePaid) : '');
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
    if (isReadOnly) return;
    if (!firstName.trim() || !lastName.trim() || !classId) {
      setFormError('Veuillez remplir le nom, le prénom et la classe.');
      return;
    }
    if (gender !== 'M' && gender !== 'F') {
      setFormError('Veuillez sélectionner le sexe / genre (Masculin ou Féminin).');
      return;
    }
    const targetSchoolObj = db.schools.find((s) => s.id === schoolId) ?? activeSchool;
    const targetClassObj = db.classes.find((c) => c.id === classId);
    const effectiveRegFee = getEffectiveRegistrationFee(targetSchoolObj, targetClassObj);
    const isNewBySecretary = !editingStudent && role === 'secretaire';
    const nextRegDue = editingStudent
      ? editingStudent.registrationFeeDue ?? effectiveRegFee
      : effectiveRegFee;
    const nextRegPaid = editingStudent ? editingStudent.registrationFeePaid : 0;
    const nextRegStatus: Student['registrationStatus'] = editingStudent
      ? editingStudent.registrationStatus
      : isNewBySecretary
      ? 'En attente'
      : 'En attente';
    const nextStatus: Student['status'] = editingStudent
      ? editingStudent.status
      : 'En attente';

    onSaveStudent({
      id: editingStudent?.id ?? `st-${Date.now()}`,
      schoolId,
      establishmentName: establishmentName.trim() || undefined,
      matricule: matricule.trim(),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      gender,
      birthDate,
      classId,
      photo,
      parentName: parentName.trim() || 'Parent / Tuteur',
      parentPhone: parentPhone.trim() || '+242',
      allergies: allergies.trim() || undefined,
      authorizedPickup: authorizedPickup.trim() || undefined,
      totalFeeDue: parseNumericString(totalFeeDue, 0),
      totalFeePaid: parseNumericString(totalFeePaid, 0),
      enrollmentDate: editingStudent?.enrollmentDate ?? new Date().toISOString().slice(0, 10),
      status: nextStatus,
      registrationStatus: nextRegStatus,
      registrationFeeDue: nextRegDue,
      registrationFeePaid: nextRegPaid,
    });
    setFormError('');
    setIsModalOpen(false);
  };

  const openStudentAccountModal = (st: Student) => {
    const existing = db.users.find(
      (u) => u.role === 'etudiant' && u.linkedStudentId === st.id
    );
    setAccountTargetStudent(st);
    setAccountIdentifier(existing?.identifier ?? st.matricule);
    setAccountPassword(existing?.password ?? '');
    setAccountError('');
  };

  const handleSaveAccountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountTargetStudent || !onSaveStudentAccount) return;
    if (!accountIdentifier.trim() || !accountPassword.trim()) {
      setAccountError("Veuillez renseigner l'identifiant et le mot de passe.");
      return;
    }
    const duplicate = db.users.find(
      (u) =>
        u.identifier.toLowerCase() === accountIdentifier.trim().toLowerCase() &&
        u.linkedStudentId !== accountTargetStudent.id
    );
    if (duplicate) {
      setAccountError('Cet identifiant est déjà utilisé par un autre compte.');
      return;
    }
    onSaveStudentAccount(accountTargetStudent, accountIdentifier.trim(), accountPassword);
    setAccountTargetStudent(null);
    setAccountError('');
  };

  // Vue dédiée 100% LECTURE SEULE pour l'étudiant ou le parent (son propre dossier / son enfant uniquement)
  if (role === 'etudiant' || role === 'parent') {
    const myStudent = linkedStudentId
      ? db.students.find((s) => s.id === linkedStudentId)
      : undefined;
    const myClass = myStudent
      ? db.classes.find((c) => c.id === myStudent.classId)
      : undefined;

    if (!myStudent) {
      return (
        <div className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-8 text-center space-y-2">
          <Lock className="w-8 h-8 text-[#FACC15] mx-auto" />
          <p className="text-base font-semibold text-[#FFFFFF]">
            {role === 'parent'
              ? "La fiche de votre enfant n'est pas encore associée à ce compte."
              : "Votre fiche étudiante n'est pas encore associée à ce compte."}
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-2xl font-bold text-[#FFFFFF]">
            {role === 'parent' ? 'Fiche de mon Enfant' : 'Mon Profil Étudiant'}
          </h2>
          <p className="text-xs text-[#CBD5E1]">
            {role === 'parent'
              ? 'Consultation en lecture seule des informations de votre enfant'
              : 'Consultation en lecture seule de vos informations personnelles'}
          </p>
        </div>

        <div className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 overflow-hidden">
          <div className="bg-[#000000] p-6 border-b-2 border-[#D4AF37] flex flex-col sm:flex-row sm:items-center gap-4">
            {myStudent.photo ? (
              <img
                src={myStudent.photo}
                alt={`${myStudent.firstName} ${myStudent.lastName}`}
                className="w-20 h-20 rounded-2xl object-cover border-2 border-[#D4AF37] shrink-0"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-[#000000] border-2 border-[#D4AF37] text-[#FACC15] font-bold text-2xl flex items-center justify-center shrink-0">
                {myStudent.firstName[0]}
                {myStudent.lastName[0]}
              </div>
            )}
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#FACC15]">
                {myStudent.establishmentName || activeSchool.name}
              </div>
              <h3 className="text-2xl font-bold text-[#FFFFFF] mt-0.5">
                {myStudent.lastName.toUpperCase()} {myStudent.firstName}
              </h3>
              <div className="text-xs text-[#CBD5E1] font-mono mt-1">
                Matricule : {myStudent.matricule}
              </div>
            </div>
          </div>

          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#000000] border border-[#D4AF37]/50">
              <div className="text-xs font-semibold text-[#CBD5E1]">
                Classe / Filière
              </div>
              <div className="text-base font-bold text-[#FFFFFF] mt-1">
                {myClass?.name ?? 'Non définie'}
              </div>
              {myStudent.filiere && (
                <div className="text-xs text-[#FACC15] font-semibold mt-0.5">
                  {myStudent.filiere}
                </div>
              )}
            </div>

            <div className="p-4 rounded-xl bg-[#000000] border border-[#D4AF37]/50">
              <div className="text-xs font-semibold text-[#CBD5E1]">
                Établissement
              </div>
              <div className="text-base font-bold text-[#FFFFFF] mt-1">
                {myStudent.establishmentName || activeSchool.shortName}
              </div>
              <div className="text-xs text-[#CBD5E1] mt-0.5">
                Année : {myStudent.academicYear ?? '2026 - 2027'}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#000000] border border-[#D4AF37]/50">
              <div className="text-xs font-semibold text-[#CBD5E1]">
                Sexe / Date de naissance
              </div>
              <div className="text-base font-bold text-[#FFFFFF] mt-1">
                {myStudent.gender === 'F' ? 'Féminin' : 'Masculin'} · {myStudent.birthDate}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#000000] border border-[#D4AF37]/50">
              <div className="text-xs font-semibold text-[#CBD5E1]">
                Parent / Tuteur
              </div>
              <div className="text-base font-bold text-[#FFFFFF] mt-1">
                {myStudent.parentName}
              </div>
              <div className="text-xs text-[#CBD5E1] mt-0.5">
                {myStudent.parentPhone}
              </div>
            </div>
          </div>
        </div>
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
                ? 'Mes Enfants'
                : 'Mes Élèves'
              : isPreschool
              ? 'Gestion des Enfants (Préscolaire)'
              : 'Gestion des Étudiants & Élèves'}
          </h2>
          <p className="text-xs text-[#CBD5E1] tabular-nums">
            {scopedStudents.length}{' '}
            {isPreschool
              ? `enfant${scopedStudents.length > 1 ? 's' : ''} inscrit${scopedStudents.length > 1 ? 's' : ''}`
              : `dossier${scopedStudents.length > 1 ? 's' : ''} affiché${scopedStudents.length > 1 ? 's' : ''}`}
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#000000] text-[#FACC15] text-sm font-bold hover:bg-[#1A1A1A] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isPreschool ? 'Ajouter un enfant' : 'Ajouter un élève'}</span>
          </button>
        )}
      </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#CBD5E1] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par nom, prénom ou matricule..."
              className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FACC15]"
            />
          </div>
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FACC15]"
          >
            <option value="all">Toutes les classes</option>
            {scopedClasses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <div className="inline-flex p-1 rounded-xl bg-[#000000] self-start sm:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setDisplayMode('table')}
              aria-label="Affichage liste"
              className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                displayMode === 'table'
                  ? 'bg-[#000000] text-[#FACC15]'
                  : 'text-[#CBD5E1]'
              }`}
            >
              <List className="w-4 h-4" />
              <span>Liste</span>
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode('cards')}
              aria-label="Affichage cartes"
              className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                displayMode === 'cards'
                  ? 'bg-[#000000] text-[#FACC15]'
                  : 'text-[#CBD5E1]'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span>Cartes</span>
            </button>
          </div>
        </div>

      {scopedStudents.length === 0 ? (
        <div className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-10 text-center space-y-3">
          <User className="w-10 h-10 text-[#CBD5E1] mx-auto" />
          <p className="text-sm font-medium text-[#CBD5E1]">
            {isPreschool
              ? 'Aucun enfant ne correspond à votre recherche.'
              : 'Aucun élève ne correspond à votre recherche.'}
          </p>
        </div>
      ) : displayMode === 'table' ? (
        <div className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#000000] text-[#FACC15] text-xs uppercase tracking-wide">
                  <th className="py-3.5 px-4 font-bold whitespace-nowrap">
                    {isPreschool ? 'Enfant' : 'Élève / Étudiant'}
                  </th>
                  <th className="py-3.5 px-4 font-bold whitespace-nowrap">Sexe</th>
                  <th className="py-3.5 px-4 font-bold whitespace-nowrap">
                    {isPreschool ? 'Section' : 'Classe'}
                  </th>
                  {isPreschool && (
                    <>
                      <th className="py-3.5 px-4 font-bold whitespace-nowrap">Parent &amp; Téléphone</th>
                      <th className="py-3.5 px-4 font-bold whitespace-nowrap">Allergies</th>
                      <th className="py-3.5 px-4 font-bold whitespace-nowrap">Personne autorisée</th>
                    </>
                  )}
                  <th className="py-3.5 px-4 font-bold whitespace-nowrap">Inscription</th>
                  <th className="py-3.5 px-4 font-bold whitespace-nowrap">Frais d'inscription</th>
                  <th className="py-3.5 px-4 font-bold whitespace-nowrap">Statut</th>
                  {(canEdit || canManageStudentAccounts) && (
                    <th className="py-3.5 px-4 font-bold whitespace-nowrap text-right">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4AF37]/25 text-sm">
                {scopedStudents.map((st) => {
                  const cls = db.classes.find((c) => c.id === st.classId);
                  const schObj = db.schools.find((s) => s.id === st.schoolId) ?? activeSchool;
                  const regInfo = getStudentRegistrationFeeInfo(st, schObj, cls);
                  const studentAccount = canManageStudentAccounts
                    ? db.users.find(
                        (u) => u.role === 'etudiant' && u.linkedStudentId === st.id
                      )
                    : undefined;
                  return (
                    <tr
                      key={st.id}
                      className="hover:bg-[#1A1A1A] transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#FFFFFF] whitespace-nowrap">
                          {st.lastName.toUpperCase()} {st.firstName}
                        </div>
                        <div className="text-xs font-mono text-[#CBD5E1]">
                          {st.matricule}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-[#CBD5E1]">
                        {st.gender === 'F' ? 'Féminin' : 'Masculin'}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-[#CBD5E1]">
                        {cls?.name ?? '—'}
                      </td>
                      {isPreschool && (
                        <>
                          <td className="py-3.5 px-4 text-xs text-[#CBD5E1]">
                            <div className="font-semibold text-[#FFFFFF]">{st.parentName}</div>
                            <div>{st.parentPhone}</div>
                          </td>
                          <td className="py-3.5 px-4 text-xs">
                            {st.allergies ? (
                              <span className="inline-flex px-2 py-0.5 rounded-full border border-red-500/70 text-red-400 font-semibold">
                                {st.allergies}
                              </span>
                            ) : (
                              <span className="text-[#CBD5E1]">Aucune</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#FFFFFF]">
                            {st.authorizedPickup || '—'}
                          </td>
                        </>
                      )}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${
                            regInfo.paymentLabel === 'Payée'
                              ? 'bg-[#111111] text-emerald-400'
                              : regInfo.paymentLabel === 'Partielle'
                              ? 'bg-[#111111] text-[#FACC15]'
                              : 'bg-[#111111] text-red-400'
                          }`}
                        >
                          {regInfo.paymentLabel}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs tabular-nums text-[#CBD5E1]">
                        <strong>{formatFCFA(regInfo.paid)}</strong> / {formatFCFA(regInfo.due)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${
                            regInfo.isValidated
                              ? 'bg-[#111111] text-emerald-400 border border-emerald-500/70'
                              : 'bg-[#111111] text-[#FACC15] border border-[#D4AF37]'
                          }`}
                        >
                          {regInfo.isValidated ? 'Actif' : 'En attente'}
                        </span>
                      </td>
                      {(canEdit || canManageStudentAccounts) && (
                        <td className="py-3.5 px-4 whitespace-nowrap text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {canManageStudentAccounts && (
                              <button
                                type="button"
                                onClick={() => openStudentAccountModal(st)}
                                title={studentAccount ? 'Gérer identifiants' : 'Créer compte étudiant'}
                                className="inline-flex items-center gap-1 min-h-[38px] px-2.5 rounded-lg bg-[#000000] text-[#FACC15] text-xs font-semibold cursor-pointer"
                              >
                                <KeyRound className="w-3.5 h-3.5" />
                                <span className="hidden xl:inline">
                                  {studentAccount ? 'Compte' : 'Créer'}
                                </span>
                              </button>
                            )}
                            {canManageStudentAccounts && studentAccount && (
                              <button
                                type="button"
                                onClick={() => onToggleBlockStudentAccount?.(studentAccount.id)}
                                className={`inline-flex items-center gap-1 min-h-[38px] px-2.5 rounded-lg text-xs font-bold cursor-pointer ${
                                  studentAccount.blocked
                                    ? 'bg-emerald-700 text-white'
                                    : 'bg-red-600 text-white'
                                }`}
                              >
                                {studentAccount.blocked ? 'Débloquer' : 'Bloquer'}
                              </button>
                            )}
                            {canEdit && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openEditModal(st)}
                                  aria-label="Modifier"
                                  className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-[#D4AF37]/50 text-[#FFFFFF] hover:bg-[#1A1A1A] cursor-pointer"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteStudent(st.id)}
                                  aria-label="Supprimer"
                                  className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-red-500/70 text-red-400 hover:bg-red-950/60 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {scopedStudents.map((st) => {
            const cls = db.classes.find((c) => c.id === st.classId);
            const schObj = db.schools.find((s) => s.id === st.schoolId) ?? activeSchool;
            const regInfo = getStudentRegistrationFeeInfo(st, schObj, cls);
            const remaining = Math.max(0, st.totalFeeDue - st.totalFeePaid);
            const paidPct = st.totalFeeDue > 0 ? Math.min(100, Math.round((st.totalFeePaid / st.totalFeeDue) * 100)) : 100;
            return (
              <div
                key={st.id}
                className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-5 flex flex-col justify-between space-y-4"
              >
                <div className="flex items-start gap-3.5">
                  {st.photo ? (
                    <img
                      src={st.photo}
                      alt={`${st.firstName} ${st.lastName}`}
                      className="w-14 h-14 rounded-xl object-cover border border-[#D4AF37]/50 shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-[#000000] text-[#FACC15] font-bold text-base flex items-center justify-center shrink-0">
                      {st.firstName[0]}
                      {st.lastName[0]}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-bold text-base text-[#FFFFFF] truncate">
                        {st.lastName.toUpperCase()} {st.firstName}
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[13px] font-bold shrink-0 ${
                          !regInfo.isValidated
                            ? 'bg-[#111111] text-[#FACC15]'
                            : 'bg-[#111111] text-emerald-400'
                        }`}
                      >
                        {regInfo.isValidated ? 'Actif' : 'En attente'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#CBD5E1] mt-0.5">
                      <span className="font-mono">{st.matricule}</span>
                      <span>·</span>
                      <span className="font-semibold text-[#FFFFFF]">
                        {st.gender === 'F' ? 'Féminin' : 'Masculin'}
                      </span>
                    </div>
                    <div className="text-xs text-[#CBD5E1] mt-1">
                      {cls?.name ?? 'Classe non définie'} · {st.parentPhone}
                    </div>
                    {st.establishmentName && (
                      <div className="text-[13px] font-semibold text-[#FFFFFF] truncate mt-0.5">
                        {st.establishmentName}
                      </div>
                    )}
                    {st.filiere && (
                      <div className="text-[13px] text-[#FACC15] truncate mt-0.5">
                        {st.filiere} {st.academicYear ? `(${st.academicYear})` : ''}
                      </div>
                    )}
                  </div>
                </div>

                {/* Fiche enfant Préscolaire : Parent, Téléphone, Allergies, Personne autorisée */}
                {isPreschool && (
                  <div className="p-3.5 rounded-xl bg-[#000000] border border-[#D4AF37]/60 space-y-1.5 text-xs">
                    <div className="font-bold text-[#FACC15] uppercase tracking-wide text-[11px]">
                      Fiche enfant
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#CBD5E1]">Nom du parent :</span>
                      <span className="font-semibold text-[#FFFFFF] text-right">{st.parentName}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#CBD5E1]">Téléphone du parent :</span>
                      <span className="font-semibold text-[#FFFFFF] text-right">{st.parentPhone}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#CBD5E1]">Allergies :</span>
                      <span className={`font-semibold text-right ${st.allergies ? 'text-red-400' : 'text-[#FFFFFF]'}`}>
                        {st.allergies || 'Aucune signalée'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#CBD5E1]">Autorisé à récupérer :</span>
                      <span className="font-semibold text-[#FFFFFF] text-right">
                        {st.authorizedPickup || 'Non renseigné'}
                      </span>
                    </div>
                  </div>
                )}

                {/* Colonne Frais d'inscription sur chaque fiche */}
                <div className="p-3 rounded-xl bg-[#000000] border border-[#D4AF37]/50 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="text-[#CBD5E1] font-semibold">
                      Frais d'inscription
                    </div>
                    <div className="font-bold text-[#FFFFFF] tabular-nums mt-0.5">
                      {formatFCFA(regInfo.paid)} / {formatFCFA(regInfo.due)}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold shrink-0 ${
                      regInfo.paymentLabel === 'Payée'
                        ? 'bg-[#111111] text-emerald-400'
                        : regInfo.paymentLabel === 'Partielle'
                        ? 'bg-[#111111] text-[#FACC15]'
                        : 'bg-[#111111] text-red-400'
                    }`}
                  >
                    {regInfo.paymentLabel}
                  </span>
                </div>

                {showTuitionInfo && (
                  <div className="space-y-1.5 pt-2 border-t border-[#D4AF37]/50">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#CBD5E1]">Scolarité payée</span>
                      <span className="font-semibold text-[#FFFFFF] tabular-nums">
                        {formatFCFA(st.totalFeePaid)} / {formatFCFA(st.totalFeeDue)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#000000] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          remaining === 0 ? 'bg-emerald-600' : 'bg-[#FACC15]'
                        }`}
                        style={{width: `${paidPct}%`}}
                      />
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className={remaining === 0 ? 'text-emerald-400 font-semibold' : 'text-[#FACC15] font-semibold'}>
                        {remaining === 0 ? 'Soldé' : `Reste : ${formatFCFA(remaining)}`}
                      </span>
                      <span className="text-[#CBD5E1] tabular-nums">{paidPct}%</span>
                    </div>
                  </div>
                )}

                {canManageStudentAccounts && (() => {
                  const studentAccount = db.users.find(
                    (u) => u.role === 'etudiant' && u.linkedStudentId === st.id
                  );
                  return (
                    <div className="p-3.5 rounded-xl bg-[#000000] border border-[#D4AF37]/50 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#FFFFFF] flex items-center gap-1.5">
                          <KeyRound className="w-4 h-4 text-[#FACC15] shrink-0" />
                          Compte Étudiant
                        </span>
                        {studentAccount ? (
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[13px] font-bold ${
                              studentAccount.blocked
                                ? 'bg-[#111111] text-red-400'
                                : 'bg-[#111111] text-emerald-400'
                            }`}
                          >
                            {studentAccount.blocked ? (
                              <>
                                <ShieldBan className="w-3.5 h-3.5" />
                                Bloqué
                              </>
                            ) : (
                              <>
                                <ShieldCheck className="w-3.5 h-3.5" />
                                Actif
                              </>
                            )}
                          </span>
                        ) : (
                          <span className="text-[13px] text-[#CBD5E1]">
                            Non créé
                          </span>
                        )}
                      </div>

                      {studentAccount ? (
                        <div className="space-y-2">
                          <div className="text-xs font-mono text-[#CBD5E1] truncate">
                            ID : <strong>{studentAccount.identifier}</strong>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => openStudentAccountModal(st)}
                              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-1.5 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-xs font-semibold text-[#FFFFFF] hover:bg-[#1A1A1A] cursor-pointer"
                            >
                              <KeyRound className="w-3.5 h-3.5 text-[#FACC15]" />
                              <span>Identifiants</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleBlockStudentAccount?.(studentAccount.id)}
                              className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                                studentAccount.blocked
                                  ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                                  : 'bg-red-600 hover:bg-red-700 text-white'
                              }`}
                            >
                              {studentAccount.blocked ? (
                                <>
                                  <Unlock className="w-3.5 h-3.5" />
                                  <span>Débloquer</span>
                                </>
                              ) : (
                                <>
                                  <Lock className="w-3.5 h-3.5" />
                                  <span>Bloquer</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openStudentAccountModal(st)}
                          className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-3 py-2 rounded-xl bg-[#000000] text-[#FACC15] text-xs font-bold hover:bg-[#1A1A1A] cursor-pointer"
                        >
                          <KeyRound className="w-4 h-4" />
                          <span>Créer compte étudiant</span>
                        </button>
                      )}
                    </div>
                  );
                })()}

                {canEdit && (
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#D4AF37]/50">
                    <button
                      type="button"
                      onClick={() => openEditModal(st)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg border border-[#D4AF37]/50 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1A1A1A] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Modifier</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteStudent(st.id)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg border border-red-500/70 text-xs font-semibold text-red-400 hover:bg-red-950/60 cursor-pointer"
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
          className="fixed inset-0 z-[95] flex flex-col justify-end sm:justify-center items-center bg-[#000000]/85 backdrop-blur-sm p-0 sm:p-4 pb-20 sm:pb-4 overflow-hidden"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-xl max-h-[85vh] sm:max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#111111] border border-[#D4AF37]/50 shadow-2xl overflow-hidden">
            <div className="sticky top-0 z-20 bg-[#000000] px-4 sm:px-6 py-4 flex items-center justify-between border-b-2 border-[#D4AF37]">
              <h3 className="text-base font-bold text-[#FFFFFF]">
                {editingStudent
                  ? isPreschool
                    ? "Modifier la fiche enfant"
                    : "Modifier l'étudiant"
                  : isPreschool
                  ? 'Nouvel enfant (Fiche enfant)'
                  : 'Nouvel étudiant / élève'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#CBD5E1] hover:text-[#FFFFFF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 pb-32"
              style={{ WebkitOverflowScrolling: 'touch' }}
            >
              {formError && (
                <div className="p-3 rounded-xl bg-[#111111] border border-red-500/70 text-red-400 text-xs font-medium">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                  Établissement (optionnel)
                </label>
                <input
                  type="text"
                  list="student-establishments-list"
                  value={establishmentName}
                  onChange={(e) => {
                    const value = e.target.value;
                    setEstablishmentName(value);
                    if (isSuperAdminAllMode) {
                      const normalized = value.trim().toLowerCase();
                      const match = db.schools.find(
                        (s) =>
                          s.shortName.toLowerCase() === normalized ||
                          s.name.toLowerCase() === normalized
                      );
                      if (match && match.id !== schoolId) {
                        setSchoolId(match.id);
                        const firstCls = db.classes.find((c) => c.schoolId === match.id);
                        setClassId(firstCls?.id ?? '');
                        if (firstCls) setTotalFeeDue(firstCls.annualFee > 0 ? String(firstCls.annualFee) : '');
                      }
                    }
                  }}
                  placeholder={activeSchool.shortName || "Saisir le nom de l'établissement"}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
                />
                <datalist id="student-establishments-list">
                  {db.schools.map((s) => (
                    <option key={s.id} value={s.shortName}>
                      {s.name} ({s.city})
                    </option>
                  ))}
                </datalist>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                    Nom de famille *
                  </label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                    Prénom(s) *
                  </label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
                  />
                </div>
              </div>

              <fieldset className="min-w-0">
                <legend className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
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
                            ? 'bg-[#000000] text-[#FACC15] border-[#D4AF37]'
                            : 'bg-[#111111] text-[#CBD5E1] border-[#D4AF37]/50 hover:border-[#FACC15]'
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
                  <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                    Matricule
                  </label>
                  <input
                    type="text"
                    value={matricule}
                    onChange={(e) => setMatricule(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                    Classe *
                  </label>
                  <select
                    value={classId}
                    onChange={(e) => {
                      setClassId(e.target.value);
                      const cls = db.classes.find((c) => c.id === e.target.value);
                      if (cls && !editingStudent) setTotalFeeDue(cls.annualFee > 0 ? String(cls.annualFee) : '');
                    }}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 text-sm bg-[#111111] text-[#FFFFFF]"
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

              {(() => {
                const targetSch = db.schools.find((s) => s.id === schoolId) ?? activeSchool;
                const targetCls = db.classes.find((c) => c.id === classId);
                const feeAmount = editingStudent?.registrationFeeDue ?? getEffectiveRegistrationFee(targetSch, targetCls);
                const feeInfo = editingStudent
                  ? getStudentRegistrationFeeInfo(editingStudent, targetSch, targetCls)
                  : null;
                return (
                  <div className="p-3.5 rounded-xl bg-[#111111] border border-[#D4AF37] space-y-1 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#FFFFFF]">
                        Frais d'inscription :{' '}
                        <span className="tabular-nums">{formatFCFA(feeAmount)}</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#111111] text-[#FACC15] font-bold">
                        {feeInfo
                          ? feeInfo.isValidated
                            ? 'Inscription Validée'
                            : `${feeInfo.paymentLabel} — En attente`
                          : 'Inscription Non Payée / En attente de validation'}
                      </span>
                    </div>
                    {!editingStudent && (
                      <p className="text-[#CBD5E1]">
                        L'encaissement et la validation sont effectués par la Comptabilité.
                      </p>
                    )}
                  </div>
                );
              })()}

              {role !== 'secretaire' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                      Scolarité annuelle (FCFA)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={totalFeeDue}
                      placeholder="Ex. 200000"
                      onChange={(e) => setTotalFeeDue(sanitizeNumericString(e.target.value))}
                      onFocus={(e) => { if (e.target.value === '0') setTotalFeeDue(''); }}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/50 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                      Montant déjà payé (FCFA)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={totalFeePaid}
                      placeholder="Ex. 50000"
                      onChange={(e) => setTotalFeePaid(sanitizeNumericString(e.target.value))}
                      onFocus={(e) => { if (e.target.value === '0') setTotalFeePaid(''); }}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/50 tabular-nums"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                    {isPreschool ? 'Nom du parent *' : 'Parent / Tuteur'}
                  </label>
                  <input
                    type="text"
                    required={isPreschool}
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    placeholder={isPreschool ? 'Ex. Mme Grâce Mboungou' : undefined}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                    {isPreschool ? 'Téléphone du parent *' : 'Téléphone parent'}
                  </label>
                  <input
                    type="tel"
                    required={isPreschool}
                    value={parentPhone}
                    onChange={(e) => setParentPhone(e.target.value)}
                    placeholder={isPreschool ? '+242 06 ...' : undefined}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
                  />
                </div>
              </div>

              {isPreschool && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                      Allergies
                    </label>
                    <input
                      type="text"
                      value={allergies}
                      onChange={(e) => setAllergies(e.target.value)}
                      placeholder="Ex. Arachides, lait, aucune..."
                      className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                      Personne autorisée à récupérer l'enfant
                    </label>
                    <input
                      type="text"
                      value={authorizedPickup}
                      onChange={(e) => setAuthorizedPickup(e.target.value)}
                      placeholder="Ex. Tante Mireille (+242 06 ...)"
                      className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                  {isPreschool ? "Photo de l'enfant" : "Photo de l'élève"}
                </label>
                <label className="flex items-center gap-3 min-h-[46px] px-4 py-2 rounded-xl border border-dashed border-[#D4AF37]/50 hover:border-[#FACC15] cursor-pointer bg-[#000000]">
                  <Upload className="w-4 h-4 text-[#FFFFFF]" />
                  <span className="text-xs text-[#CBD5E1]">
                    {photo ? 'Photo chargée (cliquez pour changer)' : 'Importer une photo'}
                  </span>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
              </div>

              {/* Sticky footer */}
              <div className="sticky bottom-0 z-20 bg-[#000000] p-4 sm:p-6 border-t border-[#D4AF37]/40 mt-4 -mx-4 sm:-mx-6 -mb-4 sm:-mb-6 pb-6">
                <button
                  type="submit"
                  className="w-full min-h-[52px] rounded-xl bg-[#FACC15] text-[#000000] font-extrabold text-base hover:bg-[#EAB308] cursor-pointer shadow-xl flex items-center justify-center gap-2"
                >
                  <span>
                    {editingStudent
                      ? "Enregistrer les modifications"
                      : isPreschool
                      ? "Ajouter l'enfant"
                      : "Ajouter l'élève"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Création / Modification Compte Étudiant (Secrétaire — Université / Institut uniquement) */}
      {accountTargetStudent && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#000000]/80 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#111111] border border-[#D4AF37]/50 shadow-2xl overflow-hidden">
            <div className="bg-[#000000] px-6 py-4 flex items-center justify-between border-b-2 border-[#D4AF37]">
              <div>
                <h3 className="text-lg font-bold text-[#FFFFFF]">Compte Étudiant</h3>
                <p className="text-xs text-[#FACC15]">
                  {accountTargetStudent.lastName.toUpperCase()} {accountTargetStudent.firstName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAccountTargetStudent(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#CBD5E1] hover:text-[#FFFFFF] cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAccountSubmit} className="p-6 space-y-4">
              {accountError && (
                <div className="p-3 rounded-xl bg-[#111111] border border-red-500/70 text-red-400 text-xs font-medium">
                  {accountError}
                </div>
              )}

              <p className="text-xs text-[#CBD5E1]">
                Définissez l'identifiant et le mot de passe pour donner accès en lecture seule à son propre dossier.
              </p>

              <div>
                <label className="block text-sm font-semibold text-[#CBD5E1] mb-1.5">
                  Identifiant étudiant *
                </label>
                <input
                  type="text"
                  required
                  value={accountIdentifier}
                  onChange={(e) => setAccountIdentifier(e.target.value)}
                  placeholder="Ex. ISBFT-2026-001"
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-base text-[#FFFFFF] font-mono"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#CBD5E1] mb-1.5">
                  Mot de passe *
                </label>
                <input
                  type="text"
                  required
                  value={accountPassword}
                  onChange={(e) => setAccountPassword(e.target.value)}
                  placeholder="Ex. etudiant2026"
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-base text-[#FFFFFF]"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[52px] rounded-xl bg-[#000000] text-[#FACC15] font-bold text-base hover:bg-[#1A1A1A] cursor-pointer"
              >
                Enregistrer le compte étudiant
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

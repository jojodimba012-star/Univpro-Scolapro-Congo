import React, {useState} from 'react';
import {CreditCard, Edit3, KeyRound, Lock, Plus, Printer, Trash2, Unlock, X} from 'lucide-react';
import {formatDual} from '../currency';
import {addDaysISO} from '../storage';
import {ScolaRDCLogo} from './ScolaRDCLogo';
import type {
  RDCAppDatabase,
  RDCRole,
  RDCSchool,
  RDCStudent,
} from '../types';

interface StudentsViewRDCProps {
  db: RDCAppDatabase;
  school: RDCSchool;
  role: RDCRole;
  linkedStudentId?: string;
  isReadOnly?: boolean;
  onSaveStudent: (student: RDCStudent) => void;
  onDeleteStudent: (studentId: string) => void;
  onSaveStudentAccount: (student: RDCStudent, identifier: string, password: string) => void;
  onToggleBlockStudentAccount: (userId: string) => void;
}

export const StudentsViewRDC: React.FC<StudentsViewRDCProps> = ({
  db,
  school,
  role,
  linkedStudentId,
  isReadOnly = false,
  onSaveStudent,
  onDeleteStudent,
  onSaveStudentAccount,
  onToggleBlockStudentAccount,
}) => {
  const rate = db.exchangeRate;
  const schoolClasses = db.classes.filter((c) => c.schoolId === school.id);
  const students = db.students.filter((s) =>
    role === 'etudiant' ? s.id === linkedStudentId : s.schoolId === school.id
  );

  const canEdit = !isReadOnly && ['direction', 'secretaire'].includes(role);
  const canManageAccounts =
    !isReadOnly && role === 'secretaire' && school.kind === 'institut';

  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState<RDCStudent | null>(null);
  const [establishmentName, setEstablishmentName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState<'M' | 'F' | ''>('');
  const [classId, setClassId] = useState(schoolClasses[0]?.id ?? '');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('+243 ');
  const [birthDate, setBirthDate] = useState('2009-05-10');
  const [formError, setFormError] = useState('');

  // Modal compte étudiant (Institut uniquement)
  const [accStudent, setAccStudent] = useState<RDCStudent | null>(null);
  const [accId, setAccId] = useState('');
  const [accPwd, setAccPwd] = useState('');

  // Modal carte d'élève / étudiant
  const [cardStudent, setCardStudent] = useState<RDCStudent | null>(null);

  const openCreate = () => {
    setEditing(null);
    setEstablishmentName('');
    setFirstName('');
    setLastName('');
    setGender('');
    setClassId(schoolClasses[0]?.id ?? '');
    setParentName('');
    setParentPhone('+243 81 ');
    setBirthDate('2009-05-10');
    setFormError('');
    setIsOpen(true);
  };

  const openEdit = (st: RDCStudent) => {
    setEditing(st);
    setEstablishmentName(st.establishmentName ?? '');
    setFirstName(st.firstName);
    setLastName(st.lastName);
    setGender(st.gender);
    setClassId(st.classId);
    setParentName(st.parentName);
    setParentPhone(st.parentPhone);
    setBirthDate(st.birthDate);
    setFormError('');
    setIsOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;
    if (!firstName.trim() || !lastName.trim() || !classId) {
      setFormError('Veuillez renseigner le nom, le prénom et la classe.');
      return;
    }
    if (gender !== 'M' && gender !== 'F') {
      setFormError('Veuillez choisir le sexe / genre (Masculin ou Féminin).');
      return;
    }
    const cls = schoolClasses.find((c) => c.id === classId);
    const today = new Date().toISOString().slice(0, 10);
    const regDueUSD = cls?.registrationFeeUSD ?? school.registrationFeeUSD;
    const trimFeeUSD = cls?.trimesterFeeUSD ?? 120;

    onSaveStudent({
      id: editing?.id ?? `rdc-st-${Date.now()}`,
      schoolId: school.id,
      establishmentName: establishmentName.trim() || undefined,
      matricule:
        editing?.matricule ??
        `${school.logoText}-2026-${String(db.students.length + 1).padStart(3, '0')}`,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      gender,
      birthDate,
      classId,
      academicYear: editing?.academicYear ?? '2026 - 2027',
      parentName: parentName.trim() || 'Tuteur',
      parentPhone: parentPhone.trim() || '+243',
      enrollmentDate: editing?.enrollmentDate ?? today,
      registrationStatus: editing?.registrationStatus ?? 'En attente',
      registrationFeeDueUSD: editing?.registrationFeeDueUSD ?? regDueUSD,
      registrationFeePaidUSD: editing?.registrationFeePaidUSD ?? 0,
      status: editing?.status ?? 'En attente',
      quarterFees: editing?.quarterFees ?? [
        {trimester: '1er Trimestre', dueUSD: trimFeeUSD, paidUSD: 0, dueDate: addDaysISO(today, 20)},
        {trimester: '2ème Trimestre', dueUSD: trimFeeUSD, paidUSD: 0, dueDate: addDaysISO(today, 95)},
        {trimester: '3ème Trimestre', dueUSD: trimFeeUSD, paidUSD: 0, dueDate: addDaysISO(today, 175)},
      ],
    });
    setIsOpen(false);
  };

  if (role === 'etudiant') {
    const me = students[0];
    const myCls = me ? db.classes.find((c) => c.id === me.classId) : undefined;
    if (!me) {
      return (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border p-8 text-center text-sm">
          Fiche étudiante introuvable.
        </div>
      );
    }
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-md p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3.5">
            <ScolaRDCLogo size="md" />
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#0B6B4A] dark:text-[#F2B705]">
                Carte d'étudiant · ScolaRDC
              </div>
              <h2 className="text-xl font-bold text-[#0B6B4A] dark:text-white">
                Mon Profil Étudiant (Lecture seule)
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 rounded-xl bg-[#F2B705] hover:bg-[#d9a304] text-[#073B2A] text-xs font-bold cursor-pointer shrink-0 shadow-sm print:hidden"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimer ma carte</span>
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-[#F3F5F4] dark:bg-slate-800">
            <div className="text-xs text-slate-500">Nom complet</div>
            <div className="font-bold mt-0.5">{me.lastName.toUpperCase()} {me.firstName}</div>
          </div>
          <div className="p-4 rounded-xl bg-[#F3F5F4] dark:bg-slate-800">
            <div className="text-xs text-slate-500">Matricule / Sexe</div>
            <div className="font-bold mt-0.5">{me.matricule} · {me.gender === 'F' ? 'Féminin' : 'Masculin'}</div>
          </div>
          <div className="p-4 rounded-xl bg-[#F3F5F4] dark:bg-slate-800">
            <div className="text-xs text-slate-500">Classe / Filière</div>
            <div className="font-bold mt-0.5">{myCls?.name ?? '—'}</div>
          </div>
          <div className="p-4 rounded-xl bg-[#F3F5F4] dark:bg-slate-800">
            <div className="text-xs text-slate-500">Établissement</div>
            <div className="font-bold mt-0.5">{me.establishmentName || school.name}</div>
          </div>
          <div className="p-4 rounded-xl bg-[#F3F5F4] dark:bg-slate-800">
            <div className="text-xs text-slate-500">Année académique</div>
            <div className="font-bold mt-0.5">{me.academicYear}</div>
          </div>
          <div className="p-4 rounded-xl bg-[#F3F5F4] dark:bg-slate-800">
            <div className="text-xs text-slate-500">Tuteur &amp; Téléphone</div>
            <div className="font-bold mt-0.5">{me.parentName} · {me.parentPhone}</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#0B6B4A] dark:text-[#F2B705]">
            {school.kind === 'institut' ? 'Étudiants & Comptes LMD' : 'Élèves & Inscriptions'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            La secrétaire inscrit l'élève ; la comptabilité valide après paiement des frais d'inscription.
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#0B6B4A] hover:bg-[#085038] text-white text-sm font-bold shadow-sm cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4 text-[#F2B705]" />
            <span>Inscrire un {school.kind === 'institut' ? 'étudiant' : 'élève'}</span>
          </button>
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0B6B4A] text-white text-xs uppercase tracking-wide border-b-2 border-[#F2B705]">
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Nom &amp; Matricule</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Sexe</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Classe / Filière</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Frais d'inscription</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Statut</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {students.map((st) => {
                const cls = db.classes.find((c) => c.id === st.classId);
                const account = canManageAccounts
                  ? db.users.find((u) => u.role === 'etudiant' && u.linkedStudentId === st.id)
                  : undefined;
                return (
                  <tr key={st.id} className="hover:bg-[#0B6B4A]/5 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-bold text-sm text-[#0B6B4A] dark:text-white">
                        {st.lastName.toUpperCase()} {st.firstName}
                      </div>
                      <div className="font-mono text-slate-500">{st.matricule}</div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap font-semibold">
                      {st.gender === 'F' ? 'Féminin' : 'Masculin'}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div>{cls?.name ?? '—'}</div>
                      {st.establishmentName && (
                        <div className="text-[11px] text-[#0B6B4A] dark:text-[#F2B705] font-semibold">
                          {st.establishmentName}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                      <div className="font-bold">
                        {formatDual(st.registrationFeePaidUSD, rate)}
                      </div>
                      <div className="text-slate-500">
                        sur {formatDual(st.registrationFeeDueUSD, rate)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-1 rounded-full font-bold ${
                          st.registrationStatus === 'Validée'
                            ? 'bg-emerald-100 dark:bg-emerald-950/70 text-[#0B6B4A] dark:text-emerald-400'
                            : 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        {st.registrationStatus === 'Validée'
                          ? 'Actif (Validée)'
                          : 'Inscription Non Payée'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setCardStudent(st)}
                          title={school.kind === 'institut' ? 'Voir la carte étudiant' : "Voir la carte d'élève"}
                          className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-xl bg-[#F2B705] hover:bg-[#d9a304] text-[#073B2A] font-bold cursor-pointer shadow-sm transition-colors"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>Carte</span>
                        </button>
                        {canManageAccounts && (
                          <button
                            type="button"
                            onClick={() => {
                              setAccStudent(st);
                              setAccId(account?.identifier ?? st.matricule);
                              setAccPwd(account?.password ?? 'etudiant2026');
                            }}
                            className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-xl bg-[#0B6B4A] hover:bg-[#085038] text-white font-bold cursor-pointer shadow-sm"
                          >
                            <KeyRound className="w-3.5 h-3.5 text-[#F2B705]" />
                            <span>{account ? 'Compte' : 'Créer'}</span>
                          </button>
                        )}
                        {canManageAccounts && account && (
                          <button
                            type="button"
                            onClick={() => onToggleBlockStudentAccount(account.id)}
                            className={`inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-lg font-bold text-white cursor-pointer ${
                              account.blocked ? 'bg-emerald-700' : 'bg-red-600'
                            }`}
                          >
                            {account.blocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                            <span>{account.blocked ? 'Débloquer' : 'Bloquer'}</span>
                          </button>
                        )}
                        {canEdit && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEdit(st)}
                              aria-label="Modifier"
                              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteStudent(st.id)}
                              aria-label="Supprimer"
                              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-red-300 text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Inscription / Édition */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="sticky top-0 bg-[#0B6B4A] px-6 py-4 flex items-center justify-between border-b-4 border-[#F2B705]">
              <h3 className="text-base font-bold text-white">
                {editing ? 'Modifier la fiche' : 'Nouvelle inscription (ScolaRDC)'}
              </h3>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold mb-1">Établissement (optionnel)</label>
                <input
                  type="text"
                  value={establishmentName}
                  onChange={(e) => setEstablishmentName(e.target.value)}
                  placeholder={school.shortName}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Nom *</label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Prénom *</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
              </div>

              <fieldset>
                <legend className="text-xs font-bold mb-1.5">Sexe / Genre *</legend>
                <div className="grid grid-cols-2 gap-2.5">
                  {(['M', 'F'] as const).map((g) => (
                    <label
                      key={g}
                      className={`flex items-center justify-center gap-2 min-h-[44px] rounded-xl border font-bold text-sm cursor-pointer ${
                        gender === g
                          ? 'bg-[#0B6B4A] text-white border-[#F2B705] shadow-sm'
                          : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      <input
                        type="radio"
                        name="rdc-gender"
                        checked={gender === g}
                        onChange={() => setGender(g)}
                        required
                      />
                      <span>{g === 'M' ? 'Masculin' : 'Féminin'}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Classe / Filière *</label>
                  <select
                    value={classId}
                    onChange={(e) => setClassId(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  >
                    {schoolClasses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Date de naissance</label>
                  <input
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Nom du tuteur</label>
                  <input
                    type="text"
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    placeholder="Mme / M. ..."
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Téléphone tuteur (RDC)</label>
                  <input
                    type="tel"
                    value={parentPhone}
                    onChange={(e) => setParentPhone(e.target.value)}
                    placeholder="+243 81 ..."
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono"
                  />
                </div>
              </div>

              {!editing && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-800 text-xs font-semibold text-amber-900 dark:text-amber-200">
                  À la création, le statut sera <strong>« Inscription Non Payée / En attente de validation »</strong> jusqu'à encaissement par la Comptabilité.
                </div>
              )}

              <button
                type="submit"
                className="w-full min-h-[48px] rounded-xl bg-[#0B6B4A] hover:bg-[#085038] text-white font-bold text-sm shadow-sm cursor-pointer transition-colors"
              >
                Enregistrer
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Compte Étudiant (Institut uniquement) */}
      {accStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="bg-[#0B6B4A] px-6 py-4 flex items-center justify-between border-b-4 border-[#F2B705]">
              <h3 className="text-sm font-bold text-white">
                Compte étudiant — {accStudent.lastName.toUpperCase()} {accStudent.firstName}
              </h3>
              <button type="button" onClick={() => setAccStudent(null)} className="text-emerald-100 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!accId.trim() || !accPwd.trim()) return;
                onSaveStudentAccount(accStudent, accId.trim(), accPwd.trim());
                setAccStudent(null);
              }}
              className="p-6 space-y-4"
            >
              <div>
                <label className="block text-xs font-bold mb-1">Identifiant *</label>
                <input
                  type="text"
                  required
                  value={accId}
                  onChange={(e) => setAccId(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Mot de passe *</label>
                <input
                  type="text"
                  required
                  value={accPwd}
                  onChange={(e) => setAccPwd(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono"
                />
              </div>
              <button
                type="submit"
                className="w-full min-h-[46px] rounded-xl bg-[#0B6B4A] hover:bg-[#085038] text-white font-bold text-sm shadow-sm cursor-pointer"
              >
                Enregistrer le compte étudiant
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Carte d'Élève / Étudiant avec logo officiel ScolaRDC */}
      {cardStudent && (() => {
        const cardCls = db.classes.find((c) => c.id === cardStudent.classId);
        const cardTitle = school.kind === 'institut' ? "CARTE D'ÉTUDIANT" : "CARTE D'ÉLÈVE";
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
              <div className="bg-[#0B6B4A] px-5 py-3.5 flex items-center justify-between border-b-4 border-[#F2B705] print:hidden">
                <h3 className="text-sm font-bold text-white">
                  {cardTitle} — {cardStudent.lastName.toUpperCase()} {cardStudent.firstName}
                </h3>
                <button
                  type="button"
                  onClick={() => setCardStudent(null)}
                  className="text-emerald-100 hover:text-white cursor-pointer"
                  aria-label="Fermer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-5">
                <div className="rounded-2xl border-2 border-[#0B6B4A] overflow-hidden bg-white text-slate-900 shadow-md">
                  <div className="bg-[#0B6B4A] px-4 py-3.5 flex items-center gap-3.5 border-b-4 border-[#F2B705]">
                    <ScolaRDCLogo size="md" />
                    <div className="min-w-0 flex-1 text-white">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#F2B705]">
                        {cardTitle} · ScolaRDC
                      </div>
                      <div className="text-sm sm:text-base font-bold leading-tight truncate">
                        {cardStudent.establishmentName || school.name}
                      </div>
                      <div className="text-[11px] text-emerald-100 truncate">
                        {school.city} ({school.commune}), RDC · Année {cardStudent.academicYear}
                      </div>
                    </div>
                  </div>

                  <div className="p-4 space-y-3 text-xs">
                    <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
                      <div className="min-w-0">
                        <div className="text-[11px] uppercase text-slate-500 font-semibold">Nom &amp; Prénom</div>
                        <div className="text-lg font-extrabold text-[#0B6B4A] leading-tight">
                          {cardStudent.lastName.toUpperCase()} {cardStudent.firstName}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-[11px] uppercase text-slate-500 font-semibold">Matricule</div>
                        <div className="font-mono font-bold text-sm text-[#0B6B4A]">
                          {cardStudent.matricule}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="text-[11px] uppercase text-slate-500 font-semibold">Classe / Filière</div>
                        <div className="font-bold text-slate-900">{cardCls?.name ?? '—'}</div>
                      </div>
                      <div>
                        <div className="text-[11px] uppercase text-slate-500 font-semibold">Sexe / Genre</div>
                        <div className="font-bold text-slate-900">
                          {cardStudent.gender === 'F' ? 'Féminin' : 'Masculin'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] uppercase text-slate-500 font-semibold">Date de naissance</div>
                        <div className="font-bold text-slate-900">{cardStudent.birthDate}</div>
                      </div>
                      <div>
                        <div className="text-[11px] uppercase text-slate-500 font-semibold">Statut d'inscription</div>
                        <div
                          className={`font-bold ${
                            cardStudent.registrationStatus === 'Validée'
                              ? 'text-[#0B6B4A]'
                              : 'text-amber-700'
                          }`}
                        >
                          {cardStudent.registrationStatus === 'Validée' ? 'Validée' : 'En attente'}
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2 text-[11px]">
                      <div>
                        <span className="text-slate-500 font-semibold">Tuteur : </span>
                        <span className="font-bold text-slate-900">{cardStudent.parentName}</span>
                      </div>
                      <div className="font-mono font-bold text-[#0B6B4A]">{cardStudent.parentPhone}</div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 print:hidden">
                  <button
                    type="button"
                    onClick={() => setCardStudent(null)}
                    className="min-h-[42px] px-4 rounded-xl bg-[#F2B705] hover:bg-[#d9a304] text-[#073B2A] text-xs font-bold cursor-pointer shadow-sm"
                  >
                    Fermer
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#0B6B4A] hover:bg-[#085038] text-white text-xs font-bold cursor-pointer shadow-sm"
                  >
                    <Printer className="w-4 h-4 text-[#F2B705]" />
                    <span>Imprimer la carte</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

import React, {useState} from 'react';
import {CheckCircle2, Lock, Plus, Trash2, X} from 'lucide-react';
import type {AppDatabase, School, Teacher, UserRole} from '../../types';
import {formatFCFA} from '../../utils/pdfGenerator';

interface TeachersViewProps {
  db: AppDatabase;
  activeSchool: School;
  isSuperAdminAllMode: boolean;
  role: UserRole;
  onSaveTeacher: (teacher: Teacher) => void;
  onDeleteTeacher: (teacherId: string) => void;
  onToggleSalaryPaid: (teacher: Teacher) => void;
}

export const TeachersView: React.FC<TeachersViewProps> = ({
  db,
  activeSchool,
  isSuperAdminAllMode,
  role,
  onSaveTeacher,
  onDeleteTeacher,
  onToggleSalaryPaid,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [schoolId, setSchoolId] = useState(activeSchool.id);
  const [fullName, setFullName] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [phone, setPhone] = useState('+242 06 ');
  const [email, setEmail] = useState('');
  const [monthlySalary, setMonthlySalary] = useState(280000);

  const canAccess = role === 'recteur';
  const canManage = role === 'recteur';
  const canPaySalary = role === 'recteur';

  if (!canAccess) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-2">
        <Lock className="w-8 h-8 text-[#D4AF37] mx-auto" />
        <p className="text-sm font-semibold text-[#0A1931] dark:text-white">
          La gestion des enseignants et des salaires est réservée au Recteur / Directeur de l'établissement.
        </p>
      </div>
    );
  }

  const teachers = db.teachers.filter((t) =>
    isSuperAdminAllMode ? true : t.schoolId === activeSchool.id
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !specialty.trim()) return;
    onSaveTeacher({
      id: `t-${Date.now()}`,
      schoolId,
      fullName: fullName.trim(),
      specialty: specialty.trim(),
      phone: phone.trim(),
      email: email.trim() || 'enseignant@univpro.cg',
      monthlySalary: Number(monthlySalary) || 0,
      salaryPaidThisMonth: false,
      hireDate: new Date().toISOString().slice(0, 10),
    });
    setFullName('');
    setSpecialty('');
    setEmail('');
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#0A1931] dark:text-white">Gestion des Enseignants</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {teachers.length} enseignant{teachers.length > 1 ? 's' : ''} · Masse salariale :{' '}
            {formatFCFA(teachers.reduce((acc, t) => acc + t.monthlySalary, 0))} / mois
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => {
              setSchoolId(activeSchool.id);
              setIsModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#0A1931] dark:bg-[#162C52] dark:border dark:border-[#D4AF37]/50 text-[#D4AF37] text-sm font-bold hover:bg-[#12284B] dark:hover:bg-[#1E3B6E] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter un enseignant</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {teachers.map((t) => {
          const assignedSubjects = db.subjects.filter((s) => s.teacherId === t.id);
          return (
            <div
              key={t.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold text-base text-[#0A1931] dark:text-white">{t.fullName}</h3>
                  <p className="text-xs font-medium text-[#B59024] dark:text-[#D4AF37] mt-0.5">{t.specialty}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {t.phone} · {t.email}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-sm font-bold text-[#0A1931] dark:text-white tabular-nums">
                    {formatFCFA(t.monthlySalary)}
                  </div>
                  <div className="text-xs text-slate-400">Salaire / mois</div>
                </div>
              </div>

              <div className="text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                Matières attribuées :{' '}
                {assignedSubjects.length > 0
                  ? assignedSubjects.map((s) => s.name).join(' · ')
                  : 'Aucune matière assignée'}
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                    t.salaryPaidThisMonth ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {t.salaryPaidThisMonth ? 'Salaire payé ce mois' : 'Salaire en attente'}
                </span>

                <div className="flex items-center gap-2">
                  {canPaySalary && (
                    <button
                      type="button"
                      onClick={() => onToggleSalaryPaid(t)}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-[#0A1931] dark:hover:bg-[#162C52] hover:text-[#D4AF37] text-xs font-semibold text-[#0A1931] dark:text-slate-100 transition-colors cursor-pointer"
                    >
                      {t.salaryPaidThisMonth ? 'Marquer non payé' : 'Payer salaire'}
                    </button>
                  )}
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => onDeleteTeacher(t.id)}
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/60 cursor-pointer"
                      aria-label="Supprimer enseignant"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="bg-[#0A1931] px-6 py-4 flex items-center justify-between border-b-2 border-[#D4AF37]">
              <h3 className="text-base font-bold text-white">Nouvel enseignant</h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-6 space-y-4">
              {isSuperAdminAllMode && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Établissement
                  </label>
                  <select
                    value={schoolId}
                    onChange={(e) => setSchoolId(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    {db.schools.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.shortName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nom complet *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ex. M. Jean-Luc Bikou"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white dark:placeholder-slate-400"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Matière / Spécialité *
                </label>
                <input
                  type="text"
                  required
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  placeholder="Ex. Sciences Économiques"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white dark:placeholder-slate-400"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Salaire mensuel (FCFA)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={monthlySalary}
                    onChange={(e) => setMonthlySalary(Number(e.target.value))}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Téléphone
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Email professionnel
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nom@ecole.cg"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white dark:placeholder-slate-400"
                />
              </div>
              <button
                type="submit"
                className="w-full min-h-[48px] rounded-xl bg-[#0A1931] dark:bg-[#162C52] dark:border dark:border-[#D4AF37]/50 text-[#D4AF37] font-bold text-sm hover:bg-[#12284B] dark:hover:bg-[#1E3B6E] cursor-pointer"
              >
                Enregistrer l'enseignant
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

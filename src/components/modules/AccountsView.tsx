import React, {useState} from 'react';
import {KeyRound, Lock, Plus, Shield, UserPlus, Users, X} from 'lucide-react';
import {ROLE_LABELS} from '../../data/seedData';
import type {AppDatabase, School, Teacher, UserAccount, UserRole} from '../../types';

interface AccountsViewProps {
  db: AppDatabase;
  activeSchool: School;
  role: UserRole;
  onCreateStaffAccount: (user: UserAccount, newTeacher?: Teacher) => void;
}

type CreatableRole = 'secretaire' | 'comptable' | 'enseignant';

export const AccountsView: React.FC<AccountsViewProps> = ({
  db,
  activeSchool,
  role,
  onCreateStaffAccount,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [staffRole, setStaffRole] = useState<CreatableRole>('enseignant');
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [phone, setPhone] = useState('+242 06 ');
  const [error, setError] = useState('');

  if (role !== 'recteur') {
    return (
      <div className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-8 text-center space-y-2">
        <Lock className="w-8 h-8 text-[#FACC15] mx-auto" />
        <p className="text-sm font-semibold text-[#FFFFFF]">
          La création des comptes d'équipe est réservée au Recteur / Directeur de l'établissement.
        </p>
      </div>
    );
  }

  // Uniquement les comptes internes de cet établissement (jamais super_admin, jamais d'autres écoles)
  const schoolStaffUsers = db.users.filter(
    (u) =>
      u.schoolId === activeSchool.id &&
      ['recteur', 'secretaire', 'comptable', 'enseignant'].includes(u.role)
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = identifier.trim().toLowerCase();
    if (!fullName.trim() || !cleanId || !password.trim()) {
      setError('Veuillez remplir tous les champs obligatoires.');
      return;
    }
    if (db.users.some((u) => u.identifier.toLowerCase() === cleanId)) {
      setError('Cet identifiant est déjà utilisé.');
      return;
    }

    let linkedTeacherId: string | undefined;
    let newTeacher: Teacher | undefined;

    if (staffRole === 'enseignant') {
      linkedTeacherId = `t-${Date.now()}`;
      newTeacher = {
        id: linkedTeacherId,
        schoolId: activeSchool.id,
        fullName: fullName.trim(),
        specialty: specialty.trim() || 'Enseignement général',
        phone: phone.trim() || '+242 06 ',
        email: cleanId,
        monthlySalary: 250000,
        salaryPaidThisMonth: false,
        hireDate: new Date().toISOString().slice(0, 10),
      };
    }

    const newUser: UserAccount = {
      id: `u-${staffRole}-${Date.now()}`,
      schoolId: activeSchool.id,
      role: staffRole,
      fullName: fullName.trim(),
      identifier: cleanId,
      password: password.trim(),
      linkedTeacherId,
    };

    onCreateStaffAccount(newUser, newTeacher);
    setFullName('');
    setIdentifier('');
    setPassword('');
    setSpecialty('');
    setError('');
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#FFFFFF]">
            Comptes &amp; Équipe — {activeSchool.shortName}
          </h2>
          <p className="text-xs text-[#CBD5E1]">
            Créez et gérez les accès Secrétaire, Comptable et Enseignant de votre établissement
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#000000] text-[#FACC15] text-sm font-bold hover:bg-[#1A1A1A] cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Créer un compte</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {schoolStaffUsers.map((u) => (
          <div
            key={u.id}
            className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-full bg-[#000000] text-[#FACC15] text-[13px] font-bold">
                {ROLE_LABELS[u.role]}
              </span>
              <Shield className="w-4 h-4 text-[#FACC15]" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#FFFFFF]">{u.fullName}</h3>
              <p className="text-xs text-[#CBD5E1] font-mono mt-1">
                {u.identifier}
              </p>
            </div>
            <div className="pt-2 border-t border-[#D4AF37]/50 flex items-center gap-1.5 text-xs text-[#CBD5E1]">
              <KeyRound className="w-3.5 h-3.5 text-[#FACC15]" />
              <span>Mot de passe : </span>
              <span className="font-mono font-semibold">{u.password}</span>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#000000]/80 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#111111] border border-[#D4AF37]/50 shadow-2xl overflow-hidden">
            <div className="bg-[#000000] px-6 py-4 flex items-center justify-between border-b-2 border-[#D4AF37]">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#FACC15]" />
                <h3 className="text-base font-bold text-[#FFFFFF]">
                  Nouveau compte ({activeSchool.shortName})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#CBD5E1] hover:text-[#FFFFFF] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-[#111111] border border-red-500/70 text-red-400 text-xs">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Rôle *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      {id: 'secretaire', label: 'Secrétaire'},
                      {id: 'comptable', label: 'Comptable'},
                      {id: 'enseignant', label: 'Enseignant'},
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setStaffRole(opt.id)}
                      className={`min-h-[42px] px-2 rounded-xl text-xs font-bold border cursor-pointer ${
                        staffRole === opt.id
                          ? 'bg-[#000000] text-[#FACC15] border-[#D4AF37]'
                          : 'bg-[#000000] text-[#CBD5E1] border-[#D4AF37]/50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                  Nom complet *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ex. Mme Clarisse Ndinga"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
                />
              </div>

              {staffRole === 'enseignant' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                      Matière / Spécialité
                    </label>
                    <input
                      type="text"
                      value={specialty}
                      onChange={(e) => setSpecialty(e.target.value)}
                      placeholder="Ex. Mathématiques"
                      className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                      Téléphone
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                  Identifiant de connexion (email) *
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="nom@ecole.cg"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                  Mot de passe *
                </label>
                <input
                  type="text"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ex. isbft2026"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] rounded-xl bg-[#000000] text-[#FACC15] font-bold text-sm hover:bg-[#1A1A1A] cursor-pointer flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>Créer le compte</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

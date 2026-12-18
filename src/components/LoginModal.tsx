import React, {useEffect, useState} from 'react';
import {Eye, EyeOff, KeyRound, Lock, ShieldCheck, X} from 'lucide-react';
import {LOGO_EMBLEM_URL, ROLE_DESCRIPTIONS, ROLE_LABELS} from '../data/seedData';
import type {School, UserAccount, UserRole} from '../types';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  schools: School[];
  users: UserAccount[];
  defaultSchoolId?: string;
  defaultRole?: UserRole;
  onLoginSuccess: (user: UserAccount) => void;
}

const SCHOOL_ROLES: UserRole[] = [
  'recteur',
  'secretaire',
  'comptable',
  'enseignant',
  'etudiant',
];

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  schools,
  users,
  defaultSchoolId = 'isbft',
  defaultRole = 'recteur',
  onLoginSuccess,
}) => {
  const isCeoMode = defaultRole === 'super_admin';
  const [selectedRole, setSelectedRole] = useState<UserRole>(defaultRole);
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>(
    isCeoMode ? 'all' : defaultSchoolId
  );
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setSelectedRole(defaultRole);
    setSelectedSchoolId(defaultRole === 'super_admin' ? 'all' : defaultSchoolId);
    setIdentifier('');
    setPassword('');
    setError('');
  }, [isOpen, defaultRole, defaultSchoolId]);

  if (!isOpen) return null;

  const matchedDemoAccount = users.find((u) => {
    if (selectedRole === 'super_admin') return u.role === 'super_admin';
    return u.role === selectedRole && u.schoolId === selectedSchoolId;
  });

  const handleRoleSelect = (role: UserRole) => {
    setSelectedRole(role);
    setError('');
    if (selectedSchoolId === 'all') {
      setSelectedSchoolId(schools[0]?.id ?? 'isbft');
    }
  };

  const handlePrefillDemo = () => {
    if (!matchedDemoAccount) return;
    setIdentifier(matchedDemoAccount.identifier);
    setPassword(matchedDemoAccount.password);
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = identifier.trim().toLowerCase();
    const user = users.find((u) => {
      const idMatch = u.identifier.toLowerCase() === cleanId;
      const roleMatch = u.role === selectedRole;
      const schoolMatch =
        selectedRole === 'super_admin' || u.schoolId === selectedSchoolId;
      return idMatch && roleMatch && schoolMatch;
    });

    if (!user) {
      setError(
        isCeoMode
          ? 'Identifiant CEO / Super Administrateur introuvable.'
          : "Aucun compte trouvé pour ce rôle et cet identifiant dans l'établissement sélectionné."
      );
      return;
    }

    if (user.password !== password) {
      setError('Mot de passe incorrect. Veuillez réessayer.');
      return;
    }

    setError('');
    onLoginSuccess(user);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
    >
      <div className="w-full sm:max-w-lg max-h-[94vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl">
        <div className="bg-[#0A1931] px-6 py-5 flex items-center justify-between border-b-2 border-[#D4AF37]">
          <div className="flex items-center gap-3">
            <img
              src={LOGO_EMBLEM_URL}
              alt="UnivPro"
              className="w-10 h-10 rounded-xl border border-[#D4AF37]/60 object-cover"
            />
            <div>
              <h2 id="login-modal-title" className="text-lg font-bold text-white">
                {isCeoMode
                  ? 'Espace CEO - Super Administrateur'
                  : 'Connexion Établissement'}
              </h2>
              <p className="text-xs text-[#D4AF37]">UnivPro / ScolaPro Congo</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {isCeoMode ? (
            <div className="p-3.5 rounded-xl bg-[#0A1931]/5 dark:bg-[#162C52]/70 border border-[#D4AF37]/40 text-xs text-[#0A1931] dark:text-slate-100">
              Accès réservé au CEO / Super Administrateur UnivPro pour le contrôle des abonnements des écoles et instituts.
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  1. Choisissez votre rôle dans l'établissement
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {SCHOOL_ROLES.map((role) => {
                    const active = selectedRole === role;
                    return (
                      <button
                        key={role}
                        type="button"
                        onClick={() => handleRoleSelect(role)}
                        className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors text-center cursor-pointer ${
                          active
                            ? 'bg-[#0A1931] dark:bg-[#162C52] text-[#D4AF37] border-[#0A1931] dark:border-[#D4AF37]'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-[#0A1931]/50 dark:hover:border-[#D4AF37]/50'
                        }`}
                      >
                        {ROLE_LABELS[role]}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  {ROLE_DESCRIPTIONS[selectedRole]}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  2. Établissement
                </label>
                <select
                  value={selectedSchoolId}
                  onChange={(e) => {
                    setSelectedSchoolId(e.target.value);
                    setError('');
                  }}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0A1931] dark:focus:border-[#D4AF37]"
                >
                  {schools.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-medium">
              {error}
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Identifiant (Email ou Matricule)
              </label>
              <div className="relative">
                <ShieldCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Ex. recteur@isbft.cg ou ISBFT-2026-001"
                  className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white dark:placeholder-slate-400 focus:outline-none focus:border-[#0A1931] dark:focus:border-[#D4AF37]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Mot de passe
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Saisissez votre mot de passe"
                  className="w-full min-h-[44px] pl-10 pr-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white dark:placeholder-slate-400 focus:outline-none focus:border-[#0A1931] dark:focus:border-[#D4AF37]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center absolute right-0 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
                  aria-label="Afficher ou masquer le mot de passe"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {matchedDemoAccount && (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#0A1931] dark:text-white flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-[#D4AF37]" />
                  Compte de test ({ROLE_LABELS[selectedRole]})
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 font-mono truncate mt-0.5">
                  {matchedDemoAccount.identifier} · mdp : {matchedDemoAccount.password}
                </p>
              </div>
              <button
                type="button"
                onClick={handlePrefillDemo}
                className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#D4AF37]/20 text-[#0A1931] dark:text-[#D4AF37] hover:bg-[#D4AF37] dark:hover:text-[#0A1931] text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                Remplir
              </button>
            </div>
          )}

          <button
            type="submit"
            className="w-full min-h-[48px] rounded-xl bg-[#0A1931] dark:bg-[#162C52] dark:border dark:border-[#D4AF37]/50 text-[#D4AF37] font-bold text-sm hover:bg-[#12284B] dark:hover:bg-[#1E3B6E] transition-colors cursor-pointer"
          >
            Se connecter en tant que {ROLE_LABELS[selectedRole]}
          </button>
        </form>
      </div>
    </div>
  );
};

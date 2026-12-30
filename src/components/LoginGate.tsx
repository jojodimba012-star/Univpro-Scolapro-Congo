import React, { useState } from 'react';
import { Eye, EyeOff, Lock, LogIn } from 'lucide-react';
import type { AuthSession, LoginRoleChoice, ScolaProState } from '../types';
import { authenticateUser } from '../utils/auth';
import { CongoFlagBadge, UnivProShieldLogo } from './Avatar';

interface LoginGateProps {
  state: ScolaProState;
  onLoginSuccess: (session: AuthSession) => void;
}

const ROLE_OPTIONS: Array<{
  id: LoginRoleChoice;
  label: string;
  idPlaceholder: string;
  hintLabel: string;
}> = [
  {
    id: 'parent',
    label: '👨‍👩‍👦 Parent',
    idPlaceholder: 'Ex : PARENT-001',
    hintLabel: 'Numéro / Matricule parent',
  },
  {
    id: 'eleve',
    label: '🎓 Élève',
    idPlaceholder: 'Ex : ELG-2026-001',
    hintLabel: 'Matricule élève / étudiant',
  },
  {
    id: 'prof',
    label: '👨‍🏫 Prof',
    idPlaceholder: 'Ex : PROF-001',
    hintLabel: 'Matricule enseignant',
  },
  {
    id: 'admin',
    label: '🛡️ Admin',
    idPlaceholder: 'Ex : ADMIN-001',
    hintLabel: 'Identifiant direction / admin',
  },
];

export const LoginGate: React.FC<LoginGateProps> = ({ state, onLoginSuccess }) => {
  const [roleChoice, setRoleChoice] = useState<LoginRoleChoice>('parent');
  const [identifier, setIdentifier] = useState('');
  const [secretCode, setSecretCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [error, setError] = useState('');

  const activeRoleMeta =
    ROLE_OPTIONS.find((r) => r.id === roleChoice) || ROLE_OPTIONS[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const session = authenticateUser(roleChoice, identifier, secretCode, state);
    if (!session) {
      setError("Code incorrect, contactez l'école");
      return;
    }
    setError('');
    onLoginSuccess(session);
  };

  return (
    <div className="univpro-watermark flex min-h-screen flex-col items-center justify-center bg-[#05070B] px-4 py-8 text-slate-100">
      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border-2 border-[#FFD700]/45 bg-[#081226] p-6 shadow-2xl shadow-black/70 sm:p-7">
        {/* Logo UnivPro — ScolaPro Congo */}
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center gap-3">
            <UnivProShieldLogo className="h-14 w-14" />
            <CongoFlagBadge className="h-6 w-9" />
          </div>
          <p className="mt-3 text-[22px] font-extrabold leading-tight tracking-tight text-white">
            Univ<span className="text-[#FFD700]">Pro</span> — ScolaPro Congo
          </p>
          <div className="mt-3 flex items-center justify-center gap-2 text-[#FFD700]">
            <Lock className="h-5 w-5 shrink-0" />
            <h1 className="text-[24px] font-extrabold leading-tight">Connexion</h1>
          </div>
          <p className="mt-2 max-w-sm text-[16px] leading-relaxed text-slate-200">
            Entrez votre code pour accéder à votre espace privé
          </p>
        </div>

        {/* 4 boutons de rôle */}
        <div className="mt-6 grid grid-cols-2 gap-2.5">
          {ROLE_OPTIONS.map((opt) => {
            const active = roleChoice === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setRoleChoice(opt.id);
                  setError('');
                }}
                className={`flex min-h-[54px] items-center justify-center rounded-2xl border-2 px-3 py-3 text-[17px] font-extrabold transition ${
                  active
                    ? 'border-[#FFD700] bg-[#FFD700] text-[#05070B] shadow-lg'
                    : 'border-[#FFD700]/35 bg-[#05070B] text-white hover:border-[#FFD700]/75 hover:bg-[#0D1E3E]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Formulaire privé Numéro / Matricule + Code secret */}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="login-identifier"
              className="mb-1.5 block text-[16px] font-bold text-[#FFD700]"
            >
              Numéro / Matricule
            </label>
            <input
              id="login-identifier"
              type="text"
              autoComplete="username"
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                if (error) setError('');
              }}
              placeholder={activeRoleMeta.idPlaceholder}
              className="w-full rounded-xl border border-[#FFD700]/35 bg-[#05070B] px-4 py-3.5 text-[16px] font-semibold text-white placeholder:text-slate-500 focus:border-[#FFD700] focus:outline-none"
            />
            <p className="mt-1 text-[14px] text-slate-400">
              {activeRoleMeta.hintLabel}
            </p>
          </div>

          <div>
            <label
              htmlFor="login-secret"
              className="mb-1.5 block text-[16px] font-bold text-[#FFD700]"
            >
              Code secret / Mot de passe
            </label>
            <div className="relative">
              <input
                id="login-secret"
                type={showCode ? 'text' : 'password'}
                autoComplete="current-password"
                value={secretCode}
                onChange={(e) => {
                  setSecretCode(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Entrez votre code secret"
                className="w-full rounded-xl border border-[#FFD700]/35 bg-[#05070B] py-3.5 pl-4 pr-12 text-[16px] font-semibold text-white placeholder:text-slate-500 focus:border-[#FFD700] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowCode((v) => !v)}
                aria-label={showCode ? 'Masquer le code' : 'Afficher le code'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-[#FFD700]"
              >
                {showCode ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/60 bg-red-950/70 px-4 py-3 text-center text-[16px] font-extrabold text-red-300"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FFD700] py-4 text-[18px] font-extrabold text-[#05070B] shadow-lg transition hover:bg-[#FFE44D] active:scale-[0.99]"
          >
            <LogIn className="h-5 w-5" />
            <span>Se connecter</span>
          </button>
        </form>

        <p className="mt-6 border-t border-white/10 pt-4 text-center text-[14px] text-slate-400">
          Accès strictement réservé aux membres autorisés
        </p>
      </div>
    </div>
  );
};

import React, {useEffect, useMemo, useState} from 'react';
import {
  Baby,
  Building2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import {LOGO_EMBLEM_URL, ROLE_DESCRIPTIONS, ROLE_LABELS} from '../data/seedData';
import type {School, UserAccount, UserRole} from '../types';
import {
  PRESCHOOL_CLASSES,
  isPreschoolSchool,
  isRdcText,
  isUniversitySchool,
} from '../utils/storage';

type LoginEstablishmentType = 'ecole' | 'universite' | 'prescolaire';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  schools: School[];
  users: UserAccount[];
  defaultSchoolId?: string;
  defaultRole?: UserRole;
  customEstablishments?: string[];
  onLoginSuccess: (user: UserAccount, customEstablishmentName?: string) => void;
}

interface EstablishmentSuggestion {
  label: string;
  schoolId?: string;
}

const ECOLE_ROLES: UserRole[] = [
  'recteur',
  'secretaire',
  'enseignant',
  'comptable',
];

const PRESCOLAIRE_ROLES: UserRole[] = [
  'recteur',
  'secretaire',
  'enseignant',
  'comptable',
  'parent',
];

const UNIVERSITE_ROLES: UserRole[] = [
  'recteur',
  'secretaire',
  'enseignant',
  'comptable',
  'etudiant',
];

function getInitialTypeForSchool(schools: School[], schoolId?: string): LoginEstablishmentType {
  if (!schoolId || schoolId === 'all') return 'ecole';
  const match = schools.find((s) => s.id === schoolId);
  if (match && isPreschoolSchool(match)) return 'prescolaire';
  if (match && isUniversitySchool(match)) return 'universite';
  return 'ecole';
}

function normalizeLabel(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  schools,
  users,
  defaultSchoolId = 'isbft',
  defaultRole = 'recteur',
  customEstablishments = [],
  onLoginSuccess,
}) => {
  const isCeoMode = defaultRole === 'super_admin';
  const [establishmentType, setEstablishmentType] = useState<LoginEstablishmentType>(() =>
    getInitialTypeForSchool(schools, defaultSchoolId)
  );
  const [selectedRole, setSelectedRole] = useState<UserRole>(defaultRole);
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>(
    isCeoMode ? 'all' : defaultSchoolId
  );
  const [establishmentInput, setEstablishmentInput] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setSelectedRole(defaultRole);
    setSelectedSchoolId(defaultRole === 'super_admin' ? 'all' : defaultSchoolId);
    setEstablishmentType(getInitialTypeForSchool(schools, defaultSchoolId));
    setEstablishmentInput('');
    setIdentifier('');
    setPassword('');
    setError('');
  }, [isOpen, defaultRole, defaultSchoolId, schools]);

  const suggestions = useMemo<EstablishmentSuggestion[]>(() => {
    const items: EstablishmentSuggestion[] = [];
    const seen = new Set<string>();

    const pushUnique = (label: string, schoolId?: string) => {
      if (isRdcText(label)) return;
      const key = normalizeLabel(label);
      if (!key || seen.has(key)) return;
      seen.add(key);
      items.push({label, schoolId});
    };

    if (establishmentType === 'prescolaire') {
      const petitsAnges =
        schools.find((s) => s.id === 'lespetitsanges') ??
        schools.find((s) => isPreschoolSchool(s));
      pushUnique(
        'Les Petits Anges - Brazzaville',
        petitsAnges?.id ?? 'lespetitsanges'
      );
      schools
        .filter(
          (s) =>
            isPreschoolSchool(s) &&
            s.id !== 'lespetitsanges' &&
            !isRdcText(`${s.name} ${s.city}`)
        )
        .forEach((s) => pushUnique(s.name, s.id));
    } else if (establishmentType === 'ecole') {
      const lycee = schools.find((s) => s.id === 'lycee');
      const motomoto = schools.find((s) => s.id === 'motomoto');
      pushUnique('Lycée Savorgnan de Brazza');
      pushUnique('Collège Notre-Dame du Rosaire');
      pushUnique('École Les Bourgeons');
      pushUnique('Lycée Excellence', lycee?.id ?? 'lycee');
      pushUnique('École Primaire Moto Moto', motomoto?.id ?? 'motomoto');
      schools
        .filter(
          (s) =>
            !isUniversitySchool(s) &&
            !isPreschoolSchool(s) &&
            !isRdcText(`${s.name} ${s.city}`) &&
            s.id !== 'lycee' &&
            s.id !== 'motomoto'
        )
        .forEach((s) => pushUnique(s.name, s.id));
    } else {
      const isbft = schools.find((s) => s.id === 'isbft');
      pushUnique('Université Marien Ngouabi');
      pushUnique(
        'Institut Supérieur Bilingue de Formation Technique ISBFT',
        isbft?.id ?? 'isbft'
      );
      schools
        .filter(
          (s) =>
            isUniversitySchool(s) &&
            !isRdcText(`${s.name} ${s.city}`) &&
            s.id !== 'isbft'
        )
        .forEach((s) => pushUnique(s.name, s.id));
    }

    customEstablishments.forEach((name) => {
      pushUnique(name);
    });

    return items;
  }, [establishmentType, schools, customEstablishments]);

  if (!isOpen) return null;

  const findMatchingSchool = (value: string): School | undefined => {
    const q = normalizeLabel(value);
    if (!q) return undefined;
    if (q.includes('isbft') || q.includes('institut supérieur bilingue de formation technique')) {
      return schools.find((s) => s.id === 'isbft');
    }
    if (q.includes('petits anges')) {
      return (
        schools.find((s) => s.id === 'lespetitsanges') ??
        schools.find((s) => isPreschoolSchool(s))
      );
    }
    if (q.includes('moto moto')) {
      return schools.find((s) => s.id === 'motomoto');
    }
    if (q.includes('lycée excellence') || q.includes('lycee excellence')) {
      return schools.find((s) => s.id === 'lycee');
    }
    return schools.find(
      (s) =>
        normalizeLabel(s.name) === q ||
        normalizeLabel(s.shortName) === q ||
        normalizeLabel(s.logoText) === q
    );
  };

  const matchedSchoolFromInput = findMatchingSchool(establishmentInput);

  const fallbackSchoolForType =
    establishmentType === 'universite'
      ? schools.find((s) => s.id === 'isbft') ?? schools.find((s) => isUniversitySchool(s)) ?? schools[0]
      : establishmentType === 'prescolaire'
      ? schools.find((s) => s.id === 'lespetitsanges') ??
        schools.find((s) => isPreschoolSchool(s)) ??
        schools[0]
      : schools.find((s) => s.id === 'lycee') ??
        schools.find((s) => !isUniversitySchool(s) && !isPreschoolSchool(s)) ??
        schools[0];

  const effectivePreviewSchoolId =
    selectedRole === 'super_admin'
      ? 'all'
      : matchedSchoolFromInput?.id ??
        (selectedSchoolId && selectedSchoolId !== 'all'
          ? selectedSchoolId
          : fallbackSchoolForType?.id ?? 'isbft');

  const matchedDemoAccount = users.find((u) => {
    if (selectedRole === 'super_admin') return u.role === 'super_admin';
    return u.role === selectedRole && u.schoolId === effectivePreviewSchoolId;
  }) ?? (selectedRole === 'parent' ? users.find((u) => u.role === 'parent') : undefined);

  const handleToggleType = (nextType: LoginEstablishmentType) => {
    setEstablishmentType(nextType);
    setEstablishmentInput('');
    setError('');
    if ((nextType === 'ecole' || nextType === 'prescolaire') && selectedRole === 'etudiant') {
      setSelectedRole('recteur');
    }
    if (nextType !== 'prescolaire' && selectedRole === 'parent') {
      setSelectedRole('recteur');
    }
    const nextFallback =
      nextType === 'universite'
        ? schools.find((s) => s.id === 'isbft') ?? schools.find((s) => isUniversitySchool(s))
        : nextType === 'prescolaire'
        ? schools.find((s) => s.id === 'lespetitsanges') ??
          schools.find((s) => isPreschoolSchool(s))
        : schools.find((s) => s.id === 'lycee') ??
          schools.find((s) => !isUniversitySchool(s) && !isPreschoolSchool(s));
    if (nextFallback) {
      setSelectedSchoolId(nextFallback.id);
    }
  };

  const handleRoleSelect = (role: UserRole) => {
    setSelectedRole(role);
    setError('');
    if (selectedSchoolId === 'all') {
      setSelectedSchoolId(fallbackSchoolForType?.id ?? schools[0]?.id ?? 'isbft');
    }
  };

  const handleSelectSuggestion = (suggestion: EstablishmentSuggestion) => {
    setEstablishmentInput(suggestion.label);
    if (suggestion.schoolId) {
      setSelectedSchoolId(suggestion.schoolId);
    }
    setError('');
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
    const trimmedEstablishment = establishmentInput.trim();
    const matchedSchool = findMatchingSchool(trimmedEstablishment);

    let user: UserAccount | undefined;

    if (selectedRole === 'super_admin') {
      user = users.find(
        (u) => u.role === 'super_admin' && u.identifier.toLowerCase() === cleanId
      );
    } else if (matchedSchool) {
      user = users.find(
        (u) =>
          u.identifier.toLowerCase() === cleanId &&
          u.role === selectedRole &&
          u.schoolId === matchedSchool.id
      );
    } else {
      // Champ Établissement vide ou nouveau nom saisi librement : on ne bloque jamais la connexion
      const matchingCandidates = users.filter(
        (u) => u.identifier.toLowerCase() === cleanId && u.role === selectedRole
      );
      user =
        matchingCandidates.find((u) => u.schoolId === selectedSchoolId) ??
        matchingCandidates[0];
    }

    if (!user) {
      setError(
        isCeoMode
          ? 'Identifiant CEO / Super Administrateur introuvable.'
          : 'Aucun compte trouvé pour ce rôle et cet identifiant.'
      );
      return;
    }

    if (user.role === 'etudiant') {
      const userSchool = schools.find((s) => s.id === user!.schoolId);
      if (
        establishmentType === 'ecole' ||
        establishmentType === 'prescolaire' ||
        (userSchool && !isUniversitySchool(userSchool))
      ) {
        setError(
          "L'accès Étudiant est réservé uniquement aux Universités et Instituts."
        );
        return;
      }
      if (user.blocked) {
        setError(
          'Ce compte étudiant est actuellement bloqué. Veuillez contacter le secrétariat.'
        );
        return;
      }
    }

    if (user.password !== password) {
      setError('Mot de passe incorrect. Veuillez réessayer.');
      return;
    }

    setError('');
    onLoginSuccess(user, trimmedEstablishment || undefined);
  };

  const getRoleDisplayLabel = (role: UserRole): string => {
    if (role === 'recteur') {
      return establishmentType === 'universite' ? 'Recteur' : 'Directeur';
    }
    return ROLE_LABELS[role];
  };

  const getRoleDisplayDescription = (role: UserRole): string => {
    if (role === 'recteur') {
      if (establishmentType === 'prescolaire') {
        return 'Direction, validation et supervision complète du préscolaire';
      }
      return establishmentType === 'ecole'
        ? "Direction, validation et supervision complète de l'école"
        : "Direction académique, validation et supervision complète de l'institut / université";
    }
    return ROLE_DESCRIPTIONS[role];
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#000000]/80 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
    >
      <div className="relative overflow-hidden flex flex-col w-full sm:max-w-xl max-h-[94vh] rounded-t-3xl sm:rounded-2xl bg-[#111111] border border-[#D4AF37] shadow-2xl">
        <div className="modal-flag-watermark" aria-hidden="true" />
        <div className="relative z-[1] overflow-y-auto flex-1">
        <div className="bg-[#000000] px-6 py-5 flex items-center justify-between gap-3 border-b border-[#D4AF37]">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={LOGO_EMBLEM_URL}
              alt="UnivPro"
              className="w-11 h-11 rounded-xl border border-[#D4AF37] object-cover shrink-0"
            />
            <div className="min-w-0">
              <h2 id="login-modal-title" className="text-xl font-bold text-[#FACC15] leading-tight">
                {isCeoMode
                  ? 'Espace CEO - Super Administrateur'
                  : 'Connexion Établissement'}
              </h2>
              <p className="text-xs text-[#CBD5E1] font-medium">
                CONGO-BRAZZAVILLE - UnivPro / ScolaPro
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] min-w-[46px] flex items-center justify-center rounded-xl text-[#FACC15] hover:bg-[#111111] shrink-0 cursor-pointer"
            aria-label="Fermer"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5">
          {isCeoMode ? (
            <div className="p-4 rounded-xl bg-[#000000] border border-[#D4AF37]/60 text-sm text-[#CBD5E1]">
              Accès réservé au CEO / Super Administrateur UnivPro pour le contrôle des abonnements des écoles et instituts.
            </div>
          ) : (
            <>
              {/* Trois gros boutons de bascule tout en haut, avant le choix du rôle */}
              <div
                className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
                role="group"
                aria-label="Type d'établissement"
              >
                <button
                  type="button"
                  aria-pressed={establishmentType === 'ecole'}
                  onClick={() => handleToggleType('ecole')}
                  className={`flex items-center justify-center gap-2 min-h-[58px] px-3 py-2.5 rounded-2xl text-sm sm:text-base font-bold border-2 transition-all cursor-pointer touch-manipulation ${
                    establishmentType === 'ecole'
                      ? 'bg-[#FACC15] text-[#000000] border-[#FACC15] shadow-md'
                      : 'bg-[#111111] text-[#FACC15] border-[#D4AF37] hover:bg-[#000000]'
                  }`}
                >
                  <Building2 className="w-5 h-5 shrink-0" />
                  <span>École</span>
                </button>
                <button
                  type="button"
                  aria-pressed={establishmentType === 'universite'}
                  onClick={() => handleToggleType('universite')}
                  className={`flex items-center justify-center gap-2 min-h-[58px] px-3 py-2.5 rounded-2xl text-sm font-bold border-2 transition-all cursor-pointer touch-manipulation leading-tight text-center ${
                    establishmentType === 'universite'
                      ? 'bg-[#FACC15] text-[#000000] border-[#FACC15] shadow-md'
                      : 'bg-[#111111] text-[#FACC15] border-[#D4AF37] hover:bg-[#000000]'
                  }`}
                >
                  <GraduationCap className="w-5 h-5 shrink-0" />
                  <span>Université / Institut</span>
                </button>
                <button
                  type="button"
                  aria-pressed={establishmentType === 'prescolaire'}
                  onClick={() => handleToggleType('prescolaire')}
                  className={`flex items-center justify-center gap-2 min-h-[58px] px-3 py-2.5 rounded-2xl text-sm sm:text-base font-bold border-2 transition-all cursor-pointer touch-manipulation ${
                    establishmentType === 'prescolaire'
                      ? 'bg-[#FACC15] text-[#000000] border-[#FACC15] shadow-md'
                      : 'bg-[#111111] text-[#FACC15] border-[#D4AF37] hover:bg-[#000000]'
                  }`}
                >
                  <Baby className="w-5 h-5 shrink-0" />
                  <span>Préscolaire</span>
                </button>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#CBD5E1] mb-2">
                  1. Choisissez votre rôle dans l'établissement
                </label>
                <div
                  className={`grid gap-2.5 ${
                    establishmentType === 'universite'
                      ? 'grid-cols-2 sm:grid-cols-3'
                      : 'grid-cols-2'
                  }`}
                >
                  {(establishmentType === 'universite'
                    ? UNIVERSITE_ROLES
                    : establishmentType === 'prescolaire'
                    ? PRESCOLAIRE_ROLES
                    : ECOLE_ROLES
                  ).map((role) => {
                    const active = selectedRole === role;
                    const isFullWidthParent =
                      establishmentType === 'prescolaire' && role === 'parent';
                    return (
                      <button
                        key={role}
                        type="button"
                        onClick={() => handleRoleSelect(role)}
                        className={`min-h-[50px] px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors text-center cursor-pointer ${
                          isFullWidthParent ? 'col-span-2' : ''
                        } ${
                          active
                            ? 'bg-[#FACC15] text-[#000000] border-[#FACC15] font-bold'
                            : 'bg-[#000000] text-[#FFFFFF] border-[#D4AF37]/50 hover:border-[#FACC15]'
                        }`}
                      >
                        {getRoleDisplayLabel(role)}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs text-[#CBD5E1]">
                  {getRoleDisplayDescription(selectedRole)}
                </p>
              </div>

              <div>
                <label
                  htmlFor="login-establishment-input"
                  className="block text-sm font-semibold text-[#CBD5E1] mb-1.5"
                >
                  2. Établissement
                </label>
                <input
                  id="login-establishment-input"
                  type="text"
                  value={establishmentInput}
                  onChange={(e) => {
                    const value = e.target.value;
                    setEstablishmentInput(value);
                    const matched = findMatchingSchool(value);
                    if (matched) {
                      setSelectedSchoolId(matched.id);
                    }
                    setError('');
                  }}
                  placeholder={
                    establishmentType === 'prescolaire'
                      ? 'Tapez le nom de votre préscolaire (ou choisissez)'
                      : establishmentType === 'ecole'
                      ? 'Tapez le nom de votre école (ou choisissez ci-dessous)'
                      : 'Tapez le nom de votre institut / université'
                  }
                  className="w-full min-h-[50px] px-4 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-base text-[#FFFFFF] placeholder-[#CBD5E1]/60 focus:outline-none focus:border-[#FACC15]"
                />
                <div className="mt-2.5 space-y-1.5">
                  <p className="text-xs font-medium text-[#CBD5E1]">
                    Suggestions (
                    {establishmentType === 'prescolaire'
                      ? 'Préscolaire'
                      : establishmentType === 'ecole'
                      ? 'École'
                      : 'Université / Institut'}
                    ) :
                  </p>
                  {suggestions.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {suggestions.map((suggestion) => {
                        const active =
                          normalizeLabel(establishmentInput) ===
                          normalizeLabel(suggestion.label);
                        return (
                          <button
                            key={suggestion.label}
                            type="button"
                            onClick={() => handleSelectSuggestion(suggestion)}
                            className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-left text-xs font-semibold transition-colors cursor-pointer touch-manipulation ${
                              active
                                ? 'bg-[#FACC15] text-[#000000] border-[#FACC15] font-bold'
                                : 'bg-transparent text-[#FACC15] border-[#D4AF37]/60 hover:bg-[#000000]'
                            }`}
                          >
                            {suggestion.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {establishmentType === 'prescolaire' && (
                    <div className="mt-2 p-3 rounded-xl bg-[#000000] border border-[#D4AF37]/60 space-y-1.5">
                      <p className="text-xs font-bold text-[#FACC15]">
                        Classes proposées automatiquement :
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {PRESCHOOL_CLASSES.map((sec) => (
                          <span
                            key={sec}
                            className="px-3 py-1 rounded-lg bg-[#111111] border border-[#D4AF37]/50 text-xs font-semibold text-[#FFFFFF]"
                          >
                            {sec}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {error && (
            <div className="p-3.5 rounded-xl bg-[#000000] border border-red-500/70 text-red-400 text-sm font-medium">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-[#CBD5E1] mb-1.5">
                Identifiant (Email ou Matricule)
              </label>
              <div className="relative">
                <ShieldCheck className="w-5 h-5 text-[#FACC15] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Ex. recteur@isbft.cg ou ISBFT-2026-001"
                  className="w-full min-h-[50px] pl-11 pr-4 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-base text-[#FFFFFF] placeholder-[#CBD5E1]/60 focus:outline-none focus:border-[#FACC15]"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#CBD5E1] mb-1.5">
                Mot de passe
              </label>
              <div className="relative">
                <Lock className="w-5 h-5 text-[#FACC15] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Saisissez votre mot de passe"
                  className="w-full min-h-[50px] pl-11 pr-12 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-base text-[#FFFFFF] placeholder-[#CBD5E1]/60 focus:outline-none focus:border-[#FACC15]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="min-h-[48px] min-w-[48px] flex items-center justify-center absolute right-0 top-1/2 -translate-y-1/2 text-[#FACC15] hover:text-[#EAB308] cursor-pointer"
                  aria-label="Afficher ou masquer le mot de passe"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
          </div>

          {matchedDemoAccount && (
            <div className="rounded-xl bg-[#000000] border border-[#D4AF37]/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#FACC15] flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-[#FACC15] shrink-0" />
                  Compte de test ({getRoleDisplayLabel(selectedRole)})
                </p>
                <p className="text-xs text-[#CBD5E1] font-mono break-all sm:truncate mt-0.5">
                  {matchedDemoAccount.identifier} · mdp : {matchedDemoAccount.password}
                </p>
              </div>
              <button
                type="button"
                onClick={handlePrefillDemo}
                className="min-h-[46px] px-4 py-2 rounded-xl bg-transparent border border-[#D4AF37] text-[#FACC15] hover:bg-[#FACC15] hover:text-[#000000] text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                Remplir
              </button>
            </div>
          )}

          <button
            type="submit"
            className="w-full min-h-[54px] rounded-xl bg-[#FACC15] text-[#000000] font-bold text-base hover:bg-[#EAB308] transition-colors cursor-pointer"
          >
            Se connecter en tant que {getRoleDisplayLabel(selectedRole)}
          </button>
        </form>
        </div>
      </div>
    </div>
  );
};

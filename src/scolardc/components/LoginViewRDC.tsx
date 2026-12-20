import React, {useState} from 'react';
import {
  Building2,
  Crown,
  GraduationCap,
  Lock,
  School as SchoolIcon,
  ShieldCheck,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import {CountryAppBar} from '../../components/CountryAppBar';
import {formatDual} from '../currency';
import {ScolaRDCLogo} from './ScolaRDCLogo';
import type {
  RDCAppDatabase,
  RDCEstablishmentKind,
  RDCRole,
  RDCUserAccount,
} from '../types';

interface LoginViewRDCProps {
  db: RDCAppDatabase;
  onLogin: (user: RDCUserAccount, typedEstablishment: string) => void;
}

const ECOLE_SUGGESTIONS = [
  'Complexe Scolaire Les Aigles de Kinshasa',
  'Lycée Sainte-Thérèse de Kinshasa',
  'Collège Boboto',
];

const INSTITUT_SUGGESTIONS = [
  'Institut Supérieur de Technologie de Kinshasa',
  'Université Protestante au Congo (UPC)',
  'ISTA Kinshasa',
];

export const LoginViewRDC: React.FC<LoginViewRDCProps> = ({db, onLogin}) => {
  const [kind, setKind] = useState<RDCEstablishmentKind>('ecole');
  const [typedSchool, setTypedSchool] = useState('');
  const [selectedRole, setSelectedRole] = useState<RDCRole>('direction');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const availableRoles: {id: RDCRole; label: string; icon: React.ComponentType<{className?: string}>}[] =
    kind === 'ecole'
      ? [
          {id: 'direction', label: 'Directeur', icon: ShieldCheck},
          {id: 'secretaire', label: 'Secrétaire', icon: UserCheck},
          {id: 'enseignant', label: 'Enseignant', icon: Users},
          {id: 'comptable', label: 'Comptable', icon: Wallet},
        ]
      : [
          {id: 'direction', label: 'Recteur', icon: ShieldCheck},
          {id: 'secretaire', label: 'Secrétaire', icon: UserCheck},
          {id: 'enseignant', label: 'Enseignant', icon: Users},
          {id: 'comptable', label: 'Comptable', icon: Wallet},
          {id: 'etudiant', label: 'Étudiant', icon: GraduationCap},
        ];

  const handleKindSwitch = (next: RDCEstablishmentKind) => {
    setKind(next);
    setTypedSchool('');
    setError('');
    if (next === 'ecole' && selectedRole === 'etudiant') {
      setSelectedRole('direction');
    }
  };

  const handleQuickDemo = (role: RDCRole) => {
    setSelectedRole(role);
    setError('');
    if (role === 'super_admin') {
      const superUser = db.users.find((u) => u.role === 'super_admin');
      if (superUser) {
        setIdentifier(superUser.identifier);
        setPassword(superUser.password);
      }
      return;
    }
    const targetSchool = db.schools.find((s) => s.kind === kind) ?? db.schools[0];
    const match = db.users.find(
      (u) => u.schoolId === targetSchool.id && u.role === role
    );
    if (match) {
      setIdentifier(match.identifier);
      setPassword(match.password);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const id = identifier.trim().toLowerCase();

    if (selectedRole === 'super_admin') {
      const superUser = db.users.find(
        (u) =>
          u.role === 'super_admin' &&
          u.identifier.toLowerCase() === id &&
          u.password === password
      );
      if (!superUser) {
        setError('Identifiant ou mot de passe Super Admin (Pasteur Josué) incorrect.');
        return;
      }
      onLogin(superUser, '');
      return;
    }

    const user = db.users.find(
      (u) =>
        u.role === selectedRole &&
        u.identifier.toLowerCase() === id &&
        u.password === password
    );

    if (!user) {
      setError('Identifiants invalides pour ce rôle. Utilisez un accès démo ou vérifiez votre saisie.');
      return;
    }

    const userSchool = db.schools.find((s) => s.id === user.schoolId);
    if (userSchool && userSchool.kind !== kind) {
      setError(
        kind === 'ecole'
          ? 'Ce compte appartient à une Université / Institut. Basculez sur « Université / Institut ».'
          : 'Ce compte appartient à une École. Basculez sur « École ».'
      );
      return;
    }

    if (user.role === 'etudiant' && user.blocked) {
      setError('Votre compte étudiant est bloqué. Contactez le secrétariat.');
      return;
    }

    onLogin(user, typedSchool.trim());
  };

  const suggestions = kind === 'ecole' ? ECOLE_SUGGESTIONS : INSTITUT_SUGGESTIONS;

  return (
    <div className="min-h-screen bg-[#F3F5F4] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <CountryAppBar activeApp="scolardc" />
      {/* En-tête ScolaRDC Vert Émeraude & Jaune Doré */}
      <header className="bg-[#0B6B4A] text-white border-b-4 border-[#F2B705] shadow-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <ScolaRDCLogo size="lg" />
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Scola<span className="text-[#F2B705]">RDC</span>
              </h1>
              <p className="text-xs text-emerald-100">
                Gestion Scolaire &amp; Universitaire — République Démocratique du Congo (Kinshasa)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-3.5 py-2 rounded-xl bg-white/15 border border-white/25 font-semibold tabular-nums text-white shadow-sm">
              1 USD = <strong className="text-[#F2B705]">{db.exchangeRate.toLocaleString('fr-FR')} CDF</strong>
            </span>
            <button
              type="button"
              onClick={() => handleQuickDemo('super_admin')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F2B705] text-[#073B2A] font-bold hover:bg-[#d9a304] shadow-sm cursor-pointer transition-colors"
            >
              <Crown className="w-4 h-4" />
              <span>Pasteur Josué</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Formulaire de connexion */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-md overflow-hidden">
          <div className="p-6 sm:p-8 space-y-6">
            {/* 2 Gros boutons de bascule : École / Université - Institut */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleKindSwitch('ecole')}
                className={`flex items-center justify-center gap-2.5 min-h-[58px] px-4 rounded-2xl border-2 text-sm sm:text-base font-bold transition-all cursor-pointer ${
                  kind === 'ecole'
                    ? 'bg-[#0B6B4A] text-white border-[#F2B705] shadow-md'
                    : 'bg-[#F3F5F4] dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#0B6B4A]/50'
                }`}
              >
                <SchoolIcon className={`w-5 h-5 shrink-0 ${kind === 'ecole' ? 'text-[#F2B705]' : ''}`} />
                <span>École</span>
              </button>
              <button
                type="button"
                onClick={() => handleKindSwitch('institut')}
                className={`flex items-center justify-center gap-2.5 min-h-[58px] px-4 rounded-2xl border-2 text-sm sm:text-base font-bold transition-all cursor-pointer ${
                  kind === 'institut'
                    ? 'bg-[#0B6B4A] text-white border-[#F2B705] shadow-md'
                    : 'bg-[#F3F5F4] dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#0B6B4A]/50'
                }`}
              >
                <Building2 className={`w-5 h-5 shrink-0 ${kind === 'institut' ? 'text-[#F2B705]' : ''}`} />
                <span>Université / Institut</span>
              </button>
            </div>

            {/* Champ Établissement VIDE et librement modifiable */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-[#0B6B4A] dark:text-emerald-300">
                Nom de votre établissement (optionnel, libre à saisir)
              </label>
              <input
                type="text"
                value={typedSchool}
                onChange={(e) => setTypedSchool(e.target.value)}
                placeholder={
                  kind === 'ecole'
                    ? 'Ex. Complexe Scolaire Les Aigles de Kinshasa...'
                    : 'Ex. Institut Supérieur de Technologie de Kinshasa...'
                }
                className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0B6B4A] focus:ring-2 focus:ring-[#0B6B4A]/15"
              />
              <div className="flex flex-wrap gap-1.5">
                {suggestions.map((sug) => (
                  <button
                    key={sug}
                    type="button"
                    onClick={() => setTypedSchool(sug)}
                    className="px-2.5 py-1 rounded-lg bg-[#F3F5F4] dark:bg-slate-800 hover:bg-[#0B6B4A]/10 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer transition-colors"
                  >
                    {sug}
                  </button>
                ))}
              </div>
            </div>

            {/* Choix du rôle selon École ou Université/Institut */}
            <div className="space-y-2.5">
              <div className="text-xs font-bold text-[#0B6B4A] dark:text-emerald-300">
                Choisissez votre rôle
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {availableRoles.map((r) => {
                  const Icon = r.icon;
                  const active = selectedRole === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => handleQuickDemo(r.id)}
                      className={`flex items-center gap-2 min-h-[46px] px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer shadow-sm ${
                        active
                          ? 'bg-[#0B6B4A] text-white border-[#0B6B4A]'
                          : 'bg-[#F3F5F4] dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-[#0B6B4A]'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#F2B705]' : 'text-[#0B6B4A] dark:text-emerald-400'}`} />
                      <span>{r.label}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => handleQuickDemo('super_admin')}
                  className={`flex items-center gap-2 min-h-[46px] px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer shadow-sm ${
                    selectedRole === 'super_admin'
                      ? 'bg-[#F2B705] text-[#073B2A] border-[#d9a304]'
                      : 'bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300 border-[#F2B705]/60 hover:bg-[#F2B705]/20'
                  }`}
                >
                  <Crown className="w-4 h-4 shrink-0" />
                  <span>Pasteur Josué</span>
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-semibold">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Identifiant / Email
                  </label>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Cliquez un rôle ci-dessus..."
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0B6B4A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Mot de passe
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0B6B4A]"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[52px] rounded-2xl bg-[#0B6B4A] hover:bg-[#085038] text-white font-bold text-base flex items-center justify-center gap-2 cursor-pointer shadow-md transition-colors"
              >
                <Lock className="w-4 h-4 text-[#F2B705]" />
                <span>Ouvrir l'espace ScolaRDC</span>
              </button>
            </form>
          </div>
        </section>

        {/* Tarifs ScolaRDC en USD et CDF */}
        <aside className="lg:col-span-5 space-y-4">
          <div className="bg-[#0B6B4A] text-white rounded-3xl p-6 border-2 border-[#F2B705]/70 shadow-md space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#F2B705]">
                Tarifs ScolaRDC (Essai 14 jours)
              </h2>
              <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-[#F2B705] text-[#073B2A]">
                Kinshasa
              </span>
            </div>
            <p className="text-xs text-emerald-100 leading-relaxed">
              Double monnaie native <strong className="text-white">USD &amp; CDF</strong>,
              frais par <strong className="text-white">trimestre</strong>, Mobile Money
              (<strong className="text-white">M-Pesa, Airtel, Orange</strong>),
              <strong className="text-white"> EXETAT / TENASOSP</strong> et système LMD.
            </p>

            <div className="space-y-3 text-xs tabular-nums">
              <div className="p-4 rounded-2xl bg-white/10 border border-white/15 space-y-1.5">
                <div className="font-bold text-sm text-[#F2B705]">École (Maternelle, Primaire, Secondaire)</div>
                <div>Installation : <strong>80 $ à 120 $</strong> ({formatDual(100, db.exchangeRate)} moy.)</div>
                <div>Mensuel : <strong>{formatDual(30, db.exchangeRate)}</strong></div>
                <div>Annuel : <strong>{formatDual(300, db.exchangeRate)}</strong></div>
              </div>

              <div className="p-4 rounded-2xl bg-white/10 border border-white/15 space-y-1.5">
                <div className="font-bold text-sm text-[#F2B705]">Institut / Université (LMD)</div>
                <div>Installation : <strong>150 $ à 250 $</strong> ({formatDual(200, db.exchangeRate)} moy.)</div>
                <div>Mensuel : <strong>{formatDual(50, db.exchangeRate)}</strong></div>
                <div>Annuel : <strong>{formatDual(500, db.exchangeRate)}</strong></div>
              </div>
            </div>

            <div className="pt-2 border-t border-white/15 text-xs text-emerald-100">
              Activation &amp; supervision exclusive par le{' '}
              <strong className="text-[#F2B705]">Pasteur Josué (Super Admin)</strong>.
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-4 text-xs text-slate-600 dark:text-slate-300 space-y-1">
            <div className="font-bold text-[#0B6B4A] dark:text-[#F2B705]">
              Application 100 % séparée de ScolaPro Congo-Brazzaville
            </div>
            <p>
              Les données, élèves, paiements USD/CDF et abonnements de ScolaRDC sont
              entièrement isolés de l'application du Congo-Brazzaville.
            </p>
          </div>
        </aside>
      </main>
    </div>
  );
};

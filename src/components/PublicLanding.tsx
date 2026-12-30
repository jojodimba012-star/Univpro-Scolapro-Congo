import React, { useState } from 'react';
import {
  Baby,
  BarChart3,
  Building2,
  Check,
  CheckCircle2,
  Eye,
  Film,
  FolderOpen,
  GraduationCap,
  Home,
  LogIn,
  MessageSquare,
  Moon,
  School as SchoolIcon,
  Settings,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { MEDIA } from '../data/seedData';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type {
  AuthSession,
  Classroom,
  LoginCategory,
  School,
  Student,
  UserRole,
} from '../types';
import { CongoFlagBadge, UnivProShieldLogo } from './Avatar';

interface PublicLandingProps {
  school: School;
  schools: School[];
  classes: Classroom[];
  students: Student[];
  superAdminPassword: string;
  onEnterRole: (role: UserRole, schoolId?: string, session?: AuthSession) => void;
  onResetSuperAdminPassword: (email: string, newPassword: string) => void;
  onSubmitOnlineRegistration: (data: {
    studentFirstName: string;
    studentLastName: string;
    birthDate: string;
    desiredClass: string;
    parentName: string;
    parentPhone: string;
    previousSchool: string;
    canteen: boolean;
    bus: boolean;
  }) => { duplicateWarning?: string };
  onToast: (msg: string) => void;
}

const DEMO_ACCOUNTS: Record<
  LoginCategory,
  Array<{ role: UserRole; label: string; email: string }>
> = {
  ecole: [
    { role: 'directeur', label: 'Directeur', email: 'directeur@univpro.cg' },
    { role: 'enseignant', label: 'Enseignant', email: 'enseignant@univpro.cg' },
    { role: 'parent', label: 'Parent', email: 'parent@univpro.cg' },
    { role: 'eleve', label: 'Élève', email: 'eleve@univpro.cg' },
    { role: 'comptable', label: 'Comptable', email: 'comptable@univpro.cg' },
    { role: 'secretaire', label: 'Secrétaire', email: 'secretaire@univpro.cg' },
  ],
  universite: [
    { role: 'recteur', label: 'Recteur', email: 'recteur@univpro.cg' },
    { role: 'enseignant', label: 'Enseignant', email: 'enseignant@univpro.cg' },
    { role: 'etudiant', label: 'Étudiant', email: 'etudiant@univpro.cg' },
    { role: 'comptable', label: 'Comptable', email: 'comptable@univpro.cg' },
    { role: 'secretaire', label: 'Secrétaire', email: 'secretaire@univpro.cg' },
  ],
  prescolaire: [
    { role: 'directeur', label: 'Directeur', email: 'directeur@univpro.cg' },
    { role: 'enseignant', label: 'Enseignant', email: 'enseignant@univpro.cg' },
    { role: 'parent', label: 'Parent', email: 'parent@univpro.cg' },
    { role: 'eleve', label: 'Élève', email: 'eleve@univpro.cg' },
    { role: 'comptable', label: 'Comptable', email: 'comptable@univpro.cg' },
    { role: 'secretaire', label: 'Secrétaire', email: 'secretaire@univpro.cg' },
  ],
};

const PRICING_OFFERS = [
  {
    id: 'ecole' as const,
    number: 'OFFRE 1',
    title: 'POUR LES ÉCOLES',
    subtitle: '(Primaire, Collège, Lycée)',
    install: '25 000 FCFA - une seule fois',
    training:
      "pour le Directeur, le Comptable, le Secrétaire et l'Enseignant",
    monthly: '25 000 FCFA / mois',
    quarterly: '70 000 FCFA / 3 mois',
    quarterlyOld: '75 000 FCFA',
    annual: '250 000 FCFA / an',
    annualOld: '300 000 FCFA',
  },
  {
    id: 'universite' as const,
    number: 'OFFRE 2',
    title: 'POUR LES INSTITUTS ET UNIVERSITÉS',
    subtitle: '(Instituts supérieurs & Universités)',
    install: '50 000 FCFA - une seule fois',
    training:
      "pour le Recteur, l'Enseignant, le Comptable et le Secrétaire",
    monthly: '50 000 FCFA / mois',
    quarterly: '140 000 FCFA / 3 mois',
    quarterlyOld: '150 000 FCFA',
    annual: '500 000 FCFA / an',
    annualOld: '600 000 FCFA',
  },
  {
    id: 'prescolaire' as const,
    number: 'OFFRE 3',
    title: 'POUR LES PRÉSCOLAIRES',
    subtitle: '(Petite, Moyenne & Grande Section)',
    install: '25 000 FCFA - une seule fois',
    training:
      "pour le Directeur, l'Enseignant, le Secrétaire et le Comptable",
    monthly: '20 000 FCFA / mois',
    quarterly: '55 000 FCFA / 3 mois',
    quarterlyOld: '60 000 FCFA',
    annual: '200 000 FCFA / an',
    annualOld: '240 000 FCFA',
  },
];

export const PublicLanding: React.FC<PublicLandingProps> = ({
  school,
  schools,
  classes,
  students,
  superAdminPassword,
  onEnterRole,
  onResetSuperAdminPassword,
  onSubmitOnlineRegistration,
  onToast,
}) => {
  const [videoError, setVideoError] = useState(false);
  const [brightNavy, setBrightNavy] = useState(false);

  // Modale Espace Parent Privé avec mot de passe
  const [parentAuthOpen, setParentAuthOpen] = useState(false);
  const [parentAuthMatricule, setParentAuthMatricule] = useState('ELG-2026-001');
  const [parentAuthCode, setParentAuthCode] = useState('');
  const [parentAuthError, setParentAuthError] = useState('');

  const handleParentAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const matriculeTrim = parentAuthMatricule.trim().toUpperCase();
    const codeTrim = parentAuthCode.trim();

    // Vérification du mot de passe (code secret parent 1234)
    if (codeTrim !== '1234') {
      setParentAuthError('Code incorrect, demandez votre code à l\'école');
      return;
    }

    // Recherche de l'élève correspondant dans la liste des élèves
    const foundStudent = students.find(
      (s) => s.matricule.trim().toUpperCase() === matriculeTrim
    );

    if (!foundStudent) {
      setParentAuthError('Code incorrect, demandez votre code à l\'école');
      return;
    }

    setParentAuthOpen(false);
    setParentAuthError('');

    // Session parent avec UNIQUEMENT cet élève
    const parentSession: AuthSession = {
      role: 'parent',
      identifier: foundStudent.matricule,
      displayName: foundStudent.parentName || `Parent de ${foundStudent.firstName}`,
      schoolId: foundStudent.schoolId,
      studentIds: [foundStudent.id],
      studentId: foundStudent.id,
      familyKey: `parent-prive-${foundStudent.id}`,
    };

    onEnterRole('parent', foundStudent.schoolId, parentSession);
  };

  // Modale Connexion Établissement (identique à la 2ème capture)
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginCategory, setLoginCategory] = useState<LoginCategory>('universite');
  const [selectedRole, setSelectedRole] = useState<UserRole>('recteur');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');

  // Modale Abonnement / WhatsApp ("Je veux m'abonner" / "Choisir cette offre")
  const [subOpen, setSubOpen] = useState(false);
  const [subOffer, setSubOffer] = useState('POUR LES ÉCOLES');
  const [subSchoolName, setSubSchoolName] = useState('');
  const [subPhone, setSubPhone] = useState('+242 06 ');

  // Modale Inscription en ligne Parent
  const [regOpen, setRegOpen] = useState(false);
  const [regMsg, setRegMsg] = useState<{ text: string; warn?: string } | null>(null);
  const [regForm, setRegForm] = useState({
    studentFirstName: '',
    studentLastName: '',
    birthDate: '2014-05-14',
    desiredClass: classes[0]?.name || '6ème A',
    parentName: '',
    parentPhone: '+242 06 ',
    previousSchool: '',
    canteen: true,
    bus: false,
  });

  // Modale cachée CEO ADM (Super Administrateur) — SANS bouton Remplir, mot de passe requis
  const [ceoOpen, setCeoOpen] = useState(false);
  const [ceoPassword, setCeoPassword] = useState('');
  const [ceoError, setCeoError] = useState('');
  const [ceoForgot, setCeoForgot] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryNewPwd, setRecoveryNewPwd] = useState('');

  // Installation autonome directe (iOS / Android)
  const pwa = usePWAInstall();
  const [installModal, setInstallModal] = useState<null | 'ios' | 'android'>(null);

  const handleDownloadApp = async () => {
    if (pwa.isInstalled) {
      onToast('Application déjà installée.');
      return;
    }
    if (pwa.isIOS) {
      setInstallModal('ios');
      return;
    }
    const result = await pwa.install();
    if (result === 'accepted') {
      onToast('UnivPro ScolaPro est en cours d’installation sur votre écran d’accueil !');
      return;
    }
    if (result === 'dismissed') {
      onToast('Installation annulée. Vous pouvez réessayer à tout moment.');
      return;
    }
    setInstallModal('android');
  };

  const featuredSchools = schools.filter((s) =>
    ['sch-isbft', 'sch-excellence', 'sch-motomoto', 'sch-genies', 'sch-reussite'].includes(s.id)
  );

  const openLoginModal = (cat: LoginCategory = 'universite') => {
    setLoginCategory(cat);
    const first = DEMO_ACCOUNTS[cat][0];
    setSelectedRole(first.role);
    setEmailInput('');
    setPasswordInput('');
    setLoginError('');
    setLoginOpen(true);
  };

  const handleSwitchCategory = (cat: LoginCategory) => {
    setLoginCategory(cat);
    setSelectedRole(DEMO_ACCOUNTS[cat][0].role);
    setEmailInput('');
    setPasswordInput('');
    setLoginError('');
  };

  const handleFillDemo = () => {
    const acc = DEMO_ACCOUNTS[loginCategory].find((a) => a.role === selectedRole) || DEMO_ACCOUNTS[loginCategory][0];
    setEmailInput(acc.email);
    setPasswordInput('1234');
    setLoginError('');
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim() || !passwordInput.trim()) {
      setLoginError('Veuillez saisir votre e-mail et votre mot de passe (ou cliquez sur Remplir).');
      return;
    }
    const targetSchoolId =
      loginCategory === 'universite'
        ? 'sch-isbft'
        : loginCategory === 'prescolaire'
        ? 'sch-motomoto'
        : 'sch-excellence';
    setLoginOpen(false);
    onEnterRole(selectedRole, targetSchoolId);
  };

  const handleCeoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (ceoPassword === superAdminPassword) {
      setCeoOpen(false);
      setCeoPassword('');
      setCeoError('');
      onEnterRole('super_admin', 'sch-genies');
    } else {
      setCeoError('Mot de passe incorrect.');
    }
  };

  const handleCeoRecovery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoveryEmail.trim() || recoveryNewPwd.trim().length < 4) {
      setCeoError('Indiquez un e-mail valide et un nouveau mot de passe (4 caractères min.).');
      return;
    }
    onResetSuperAdminPassword(recoveryEmail.trim(), recoveryNewPwd.trim());
    setCeoForgot(false);
    setRecoveryEmail('');
    setRecoveryNewPwd('');
    setCeoPassword('');
    setCeoError('');
    onToast('Nouveau mot de passe Super Admin enregistré.');
  };

  return (
    <div
      className={`univpro-watermark min-h-screen pb-20 text-slate-100 ${
        brightNavy ? 'bg-[#0A1931]' : 'bg-[#05070B]'
      }`}
    >
      {/* UNE SEULE BARRE EN HAUT : "UnivPro" + drapeau Congo + maison + soleil + paramètres + bouton jaune "Connexion" complet, pas coupé */}
      <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-[#05070B] px-2 py-2 sm:px-4 sm:py-2.5">
        <div className="mx-auto flex max-w-4xl flex-nowrap items-center justify-between gap-1 sm:gap-2">
          {/* Logo + UnivPro + Drapeau Congo bien visible */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <UnivProShieldLogo className="h-7 w-7 shrink-0 sm:h-10 sm:w-10" />
            <span className="whitespace-nowrap text-[17px] font-extrabold leading-none tracking-tight text-white sm:text-[21px]">
              Univ<span className="text-[#FFD700]">Pro</span>
            </span>
            <CongoFlagBadge className="ml-0.5 h-[17px] w-[25px] shrink-0 sm:ml-1 sm:h-5 sm:w-8" />
          </div>

          {/* Maison + Soleil + Paramètres + Connexion bien visible en entier */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#081226] text-slate-200 transition hover:bg-[#0F244A] hover:text-[#FFD700] sm:h-10 sm:w-10 sm:rounded-xl"
              aria-label="Accueil"
              title="Accueil"
            >
              <Home className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
            <button
              type="button"
              onClick={() => setBrightNavy((v) => !v)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#F5C518]/35 bg-[#081226] text-[#F5C518] transition hover:bg-[#0F244A] sm:h-10 sm:w-10 sm:rounded-xl"
              aria-label="Contraste"
              title="Luminosité"
            >
              {brightNavy ? (
                <Moon className="h-4 w-4 sm:h-5 sm:w-5" />
              ) : (
                <Sun className="h-4 w-4 sm:h-5 sm:w-5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => openLoginModal('ecole')}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#081226] text-slate-200 transition hover:bg-[#0F244A] hover:text-[#FFD700] sm:h-10 sm:w-10 sm:rounded-xl"
              aria-label="Paramètres"
              title="Paramètres / Connexion"
            >
              <Settings className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
            <button
              type="button"
              onClick={() => openLoginModal('universite')}
              className="inline-flex shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-[#FFD700] px-2.5 py-1.5 text-[14px] font-extrabold text-[#05070B] shadow-md transition hover:bg-[#FFE44D] sm:rounded-xl sm:px-3.5 sm:py-2 sm:text-[16px]"
              aria-label="Connexion"
              title="Connexion"
            >
              <LogIn className="h-3.5 w-3.5 shrink-0 sm:h-4.5 sm:w-4.5" />
              <span>Connexion</span>
            </button>
          </div>
        </div>
      </header>

      {/* Bannière verte Mode Hors Connexion (exactement comme la capture) */}
      <div className="bg-[#033A22] px-4 py-3 text-center text-[16px] leading-relaxed font-bold text-[#34D399]">
        Cette application fonctionne aussi sans connexion internet – Mode Hors Connexion
      </div>

      <main className="mx-auto max-w-3xl space-y-8 px-4 pt-7">
        {/* Titre Bienvenue avec blason doré */}
        <section className="flex items-center justify-center gap-3.5">
          <UnivProShieldLogo className="h-12 w-12" />
          <h1 className="text-3xl font-extrabold tracking-tight text-[#F5C518] sm:text-4xl">
            Bienvenue
          </h1>
        </section>

        {/* BLOC VIDÉO DE PRÉSENTATION — fidèle à la capture, texte UnivPro ScolaPro 100% VISIBLE */}
        <section className="overflow-hidden rounded-3xl border-2 border-[#F5C518] bg-[#081D46] shadow-2xl shadow-black/60">
          <div className="flex items-center justify-center gap-2.5 border-b border-[#F5C518]/25 bg-[#061430] px-4 py-4">
            <Film className="h-6 w-6 text-[#F5C518]" />
            <h2 className="text-[20px] font-extrabold uppercase tracking-[0.1em] text-[#F5C518] sm:text-[22px]">
              VIDÉO DE PRÉSENTATION
            </h2>
          </div>

          <div className="px-3 pb-6 pt-4 sm:px-6 sm:pt-5">
            {/* Vraie vidéo 9:16 optimisée 4G — remplit le cadre sans bandes noires ni déformation */}
            <div className="relative mx-auto aspect-[9/16] w-full max-w-[420px] overflow-hidden rounded-2xl border border-[#F5C518]/40 bg-[#0A275C] shadow-xl">
              {videoError ? (
                <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-[#081D46] px-6 text-center">
                  <UnivProShieldLogo className="h-20 w-20" />
                  <p className="text-[22px] font-extrabold tracking-tight text-white">
                    UnivPro <span className="text-[#FFD700]">ScolaPro</span>
                  </p>
                  <p className="text-[17px] font-bold text-[#FFD700]">
                    Vidéo bientôt disponible
                  </p>
                </div>
              ) : (
                <video
                  src={MEDIA.promoVideoUrl}
                  poster={MEDIA.promoPosterUrl}
                  controls
                  playsInline
                  preload="metadata"
                  onError={() => setVideoError(true)}
                  className="block h-full w-full object-cover"
                >
                  Vidéo bientôt disponible
                </video>
              )}
            </div>

            <p className="mt-5 text-center text-[22px] font-extrabold text-[#FFD700]">
              Gère ton école autrement
            </p>

            <div className="mt-5 flex justify-center">
              {pwa.isInstalled ? (
                <button
                  type="button"
                  disabled
                  className="flex w-full max-w-md items-center justify-center gap-2 rounded-2xl border-2 border-emerald-500/60 bg-[#033A22] px-6 py-4 text-center text-[18px] font-extrabold text-[#34D399]"
                >
                  <CheckCircle2 className="h-6 w-6 shrink-0" />
                  <span>Application déjà installée</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleDownloadApp}
                  className="flex w-full max-w-md items-center justify-center rounded-2xl bg-[#FFD700] px-6 py-4 text-center text-[18px] font-extrabold text-[#05070B] shadow-lg transition hover:bg-[#FFE44D] active:scale-[0.99]"
                >
                  <span>📥 Télécharger l&apos;application</span>
                </button>
              )}
            </div>

            <p className="mx-auto mt-5 max-w-xl text-center text-[17px] leading-relaxed text-slate-100">
              Découvre comment UnivPro ScolaPro gère ton école, tes élèves, tes frais, tes notes, tout en 1 clic.
            </p>
          </div>
        </section>

        {/* Bouton Inscription en ligne depuis la maison */}
        <section className="rounded-2xl border border-[#F5C518]/35 bg-[#081226] p-6 text-center">
          <h3 className="text-[22px] leading-snug font-extrabold text-[#F5C518]">
            Nouveau parent ? Inscrivez votre enfant en ligne
          </h3>
          <p className="mt-3 text-[16px] leading-relaxed text-slate-200">
            Remplissez le formulaire depuis la maison — la secrétaire valide le dossier avec vérification anti-doublon.
          </p>
          <button
            type="button"
            onClick={() => {
              setRegMsg(null);
              setRegOpen(true);
            }}
            className="mt-5 w-full rounded-xl bg-[#F5C518] px-6 py-4 text-center text-[17px] leading-snug font-extrabold text-[#05070B] hover:bg-[#FDE047] sm:w-auto"
          >
            Ouvrir le formulaire d’inscription en ligne
          </button>
        </section>

        {/* Établissements phares (ISBFT, Lycée Excellence, École Primaire Moto Moto + Les Génies + La Réussite) */}
        <section id="etablissements" className="space-y-4">
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="text-[23px] leading-tight font-extrabold text-[#F5C518] sm:text-[26px]">
              Établissements partenaires ({schools.length})
            </h2>
            <span className="text-[16px] leading-relaxed text-slate-300">
              Brazzaville · Pointe-Noire · Dolisie
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {featuredSchools.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  const cat: LoginCategory =
                    s.type === 'universite' || s.type === 'institut'
                      ? 'universite'
                      : s.type === 'prescolaire'
                      ? 'prescolaire'
                      : 'ecole';
                  setLoginCategory(cat);
                  onEnterRole(cat === 'universite' ? 'recteur' : 'directeur', s.id);
                }}
                className="overflow-hidden rounded-2xl border border-[#F5C518]/30 bg-[#081226] text-left transition hover:border-[#F5C518]"
              >
                {s.coverImage && (
                  <img
                    src={s.coverImage}
                    alt={s.name}
                    className="h-40 w-full object-cover"
                  />
                )}
                <div className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-[20px] leading-snug font-extrabold text-white">
                      {s.name}
                    </h3>
                    <span className="rounded-md bg-[#F5C518]/15 px-3 py-1 text-[19px] leading-none font-extrabold uppercase text-[#F5C518]">
                      {s.type}
                    </span>
                  </div>
                  <p className="mt-2.5 text-[16px] leading-relaxed text-slate-200">
                    {s.city} ({s.district}) · {s.studentCount} élèves/étudiants
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* NOS OFFRES / TARIFS — REPRODUCTION TEXTUELLE & VISUELLE EXACTE DES CAPTURES */}
        <section id="tarifs" className="space-y-6">
          <div className="grid grid-cols-1 gap-6">
            {PRICING_OFFERS.map((offer) => {
              const Icon =
                offer.id === 'ecole'
                  ? SchoolIcon
                  : offer.id === 'universite'
                  ? GraduationCap
                  : Baby;
              return (
                <div
                  key={offer.id}
                  className="overflow-hidden rounded-3xl border border-[#FFD700]/35 border-t-[4px] border-t-[#FFD700] bg-[#0B0D12] p-5 shadow-2xl"
                >
                  {/* En-tête Essai gratuit 14 jours - Sans payer */}
                  <div className="flex items-center gap-2.5 border-b border-white/10 pb-3.5">
                    <ShieldCheck className="h-6 w-6 shrink-0 text-[#FFD700]" />
                    <span className="text-[16px] leading-snug font-bold text-[#FFD700]">
                      Essai gratuit 14 jours - Sans payer
                    </span>
                  </div>

                  {/* Titre de l'offre + icône carrée */}
                  <div className="mt-4 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[15px] font-extrabold uppercase tracking-[0.12em] text-[#FFD700]">
                        {offer.number}
                      </p>
                      <h3 className="mt-1 text-[23px] font-extrabold uppercase leading-tight tracking-tight text-[#FFD700]">
                        {offer.title}
                      </h3>
                      <p className="mt-1.5 text-[16px] leading-relaxed text-slate-200">{offer.subtitle}</p>
                    </div>
                    <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border border-[#FFD700]/35 bg-[#050608] text-[#FFD700]">
                      <Icon className="h-7 w-7" />
                    </div>
                  </div>

                  {/* Blocs tarifaires empilés noirs à bordure fine */}
                  <div className="mt-5 space-y-3">
                    <div className="rounded-2xl border border-white/10 bg-[#050608] p-4">
                      <p className="text-[14px] font-bold uppercase tracking-[0.1em] text-slate-300">
                        INSTALLATION
                      </p>
                      <p className="mt-1.5 text-[20px] font-extrabold text-white">
                        {offer.install}
                      </p>
                    </div>

                    <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-[#050608] p-4">
                      <Check className="mt-0.5 h-6 w-6 shrink-0 text-[#FFD700]" />
                      <p className="text-[16px] leading-relaxed text-white">
                        <strong className="font-extrabold">Formation de base incluse</strong>
                        <br />
                        <span>{offer.training}</span>
                      </p>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-[#050608] p-4">
                      <p className="text-[14px] font-bold uppercase tracking-[0.1em] text-slate-300">
                        ABONNEMENT MENSUEL
                      </p>
                      <p className="mt-1.5 text-[22px] font-extrabold text-[#FFD700]">
                        {offer.monthly}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-[#050608] p-4">
                      <p className="text-[14px] font-bold uppercase tracking-[0.1em] text-slate-300">
                        ABONNEMENT TRIMESTRIEL
                      </p>
                      <p className="mt-1.5 text-[22px] font-extrabold text-[#FFD700]">
                        {offer.quarterly}
                      </p>
                      <p className="mt-1.5 text-[16px] leading-relaxed text-slate-200">
                        (au lieu de{' '}
                        <span className="text-slate-400 line-through">{offer.quarterlyOld}</span>,
                        réduction incluse)
                      </p>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-[#050608] p-4">
                      <p className="text-[14px] font-bold uppercase tracking-[0.1em] text-slate-300">
                        ABONNEMENT ANNUEL
                      </p>
                      <p className="mt-1.5 text-[22px] font-extrabold text-[#FFD700]">
                        {offer.annual}
                      </p>
                      <p className="mt-1.5 text-[16px] leading-relaxed text-slate-200">
                        (au lieu de{' '}
                        <span className="text-slate-400 line-through">{offer.annualOld}</span>,
                        réduction incluse)
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSubOffer(`${offer.number} — ${offer.title} ${offer.subtitle}`);
                      setSubOpen(true);
                    }}
                    className="mt-5 w-full rounded-2xl bg-[#FFD700] py-4 text-center text-[18px] font-extrabold text-[#05070B] transition hover:bg-[#FFE44D]"
                  >
                    Choisir cette offre
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* CARTE DIRECTEUR / RESPONSABLE — COPIE TEXTUELLE EXACTE */}
        <section className="rounded-3xl border border-[#FFD700]/30 bg-[#0B0D12] p-6 shadow-xl">
          <h2 className="text-[22px] font-extrabold leading-snug text-[#FFD700]">
            Je suis directeur / responsable - Je veux UnivPro pour mon établissement
          </h2>
          <p className="mt-3 text-[16px] leading-relaxed text-slate-200">
            UnivPro est réservé aux écoles, instituts, directeurs et responsables
            d&apos;établissements. Remplissez ce formulaire, on vous rappelle pour
            l&apos;installation et l&apos;abonnement.
          </p>
          <button
            type="button"
            onClick={() => {
              setSubOffer('Demande établissement — Installation et abonnement');
              setSubOpen(true);
            }}
            className="mt-5 inline-flex w-full items-center justify-center gap-3 rounded-2xl bg-[#FFD700] px-5 py-4 text-center text-[17px] font-extrabold text-[#05070B] transition hover:bg-[#FFE44D]"
          >
            <MessageSquare className="h-6 w-6 shrink-0" />
            <span>Remplir le formulaire établissement</span>
          </button>
        </section>

        {/* SECTION TÉLÉCHARGEMENT AUTONOME DIRECT (iOS + ANDROID) */}
        <section className="rounded-3xl border-2 border-[#FFD700]/45 bg-[#081226] p-6 text-center shadow-2xl">
          <h2 className="text-[24px] font-extrabold leading-tight text-[#FFD700] sm:text-[26px]">
            Télécharge l&apos;application
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-[16px] leading-relaxed text-white">
            Application autonome UnivPro ScolaPro - Installe-la directement sur ton téléphone, sans passer par Play Store.
          </p>

          <p className="mt-4 text-[14px] leading-relaxed text-slate-400">
            Application autonome - Pas encore sur Play Store
          </p>
        </section>

        {/* Pied de page EXACT avec "CEO ADM" presque invisible */}
        <footer className="border-t border-white/10 pb-8 pt-6 text-center">
          <div className="flex items-center justify-center gap-2 text-[14px] leading-relaxed text-slate-200">
            <SchoolIcon className="h-4.5 w-4.5 shrink-0 text-[#FFD700]" />
            <span>
              UnivPro / ScolaPro Congo — Plateforme de gestion des écoles et instituts
            </span>
          </div>
          <div className="mt-4">
            <button
              type="button"
              onClick={() => {
                setCeoPassword('');
                setCeoError('');
                setCeoForgot(false);
                setCeoOpen(true);
              }}
              className="text-[14px] tracking-wider text-slate-600/35 transition hover:text-slate-400"
            >
              CEO ADM
            </button>
          </div>
        </footer>
      </main>

      {/* UNE SEULE BARRE EN BAS : 4 boutons bien alignés : '👨‍👩‍👦 Espace Parent' en jaune or + œil + dossier + graphique */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#15171C] py-1.5 shadow-2xl">
        <div className="mx-auto flex max-w-md items-center justify-around px-2 text-slate-400">
          {/* Bouton 1 : '👨‍👩‍👦 Espace Parent' en jaune or avec mot de passe */}
          <button
            type="button"
            onClick={() => {
              setParentAuthMatricule('ELG-2026-001');
              setParentAuthCode('');
              setParentAuthError('');
              setParentAuthOpen(true);
            }}
            className="flex flex-col items-center justify-center rounded-xl bg-[#FFD700] px-3.5 py-1 text-[#05070B] shadow-lg shadow-[#FFD700]/30 transition hover:bg-[#FFE44D] active:scale-95"
            aria-label="Espace Parent"
            title="Espace Parent"
          >
            <span className="text-[17px] leading-none" role="img" aria-label="Espace Parent">
              👨‍👩‍👦
            </span>
            <span className="mt-0.5 text-[12px] font-black leading-tight text-[#05070B] whitespace-nowrap">
              Espace Parent
            </span>
          </button>

          {/* Bouton 2 : Œil (Accueil) */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex flex-col items-center justify-center p-2 text-sky-400 hover:text-[#F5C518] transition"
            aria-label="Accueil"
            title="Accueil"
          >
            <Eye className="h-6 w-6" />
          </button>

          {/* Bouton 3 : Dossier (Établissements) */}
          <a
            href="#etablissements"
            className="flex flex-col items-center justify-center p-2 text-slate-400 hover:text-[#F5C518] transition"
            aria-label="Établissements"
            title="Établissements"
          >
            <FolderOpen className="h-6 w-6" />
          </a>

          {/* Bouton 4 : Graphique (Tarifs) */}
          <a
            href="#tarifs"
            className="flex flex-col items-center justify-center p-2 text-slate-400 hover:text-[#F5C518] transition"
            aria-label="Tarifs"
            title="Tarifs"
          >
            <BarChart3 className="h-6 w-6" />
          </a>
        </div>
      </nav>

      {/* MODALE PRIVÉE ESPACE PARENT (avec mot de passe et matricule) */}
      {parentAuthOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border-2 border-[#FFD700] bg-[#0A0C10] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#FFD700]/40 bg-[#FFD700]/15 text-2xl">
                  👨‍👩‍👦
                </div>
                <div>
                  <h3 className="text-[20px] font-extrabold leading-tight text-[#FFD700]">
                    🔒 Espace Parent Privé
                  </h3>
                  <p className="text-[14px] leading-snug text-slate-300">
                    Entrez votre code parent pour voir votre enfant
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setParentAuthOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Fermer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleParentAuthSubmit} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-[14px] font-bold text-slate-200">
                  Matricule de l&apos;enfant
                </label>
                <input
                  type="text"
                  value={parentAuthMatricule}
                  onChange={(e) => setParentAuthMatricule(e.target.value)}
                  placeholder="Ex : ELG-2026-001"
                  required
                  className="w-full rounded-xl border border-white/20 bg-[#15171C] px-3.5 py-3 text-[16px] font-semibold text-white placeholder-slate-500 focus:border-[#FFD700] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[14px] font-bold text-slate-200">
                  Code secret parent
                </label>
                <input
                  type="password"
                  value={parentAuthCode}
                  onChange={(e) => setParentAuthCode(e.target.value)}
                  placeholder="Tapez le code secret (ex : 1234)"
                  required
                  className="w-full rounded-xl border border-white/20 bg-[#15171C] px-3.5 py-3 text-[16px] font-semibold text-white placeholder-slate-500 focus:border-[#FFD700] focus:outline-none"
                />
              </div>

              {parentAuthError && (
                <div className="rounded-xl border border-rose-500/50 bg-rose-950/70 p-3 text-center text-[14px] font-bold text-rose-300">
                  {parentAuthError}
                </div>
              )}

              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0F1420] px-3.5 py-2.5 text-[13px] text-slate-300">
                <span>
                  Code test : <strong className="text-[#FFD700]">ELG-2026-001</strong> / <strong className="text-[#FFD700]">1234</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setParentAuthMatricule('ELG-2026-001');
                    setParentAuthCode('1234');
                    setParentAuthError('');
                  }}
                  className="rounded-lg bg-[#FFD700]/20 px-2.5 py-1 text-[12px] font-bold text-[#FFD700] hover:bg-[#FFD700]/30"
                >
                  Remplir
                </button>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#FFD700] py-3.5 text-center text-[17px] font-extrabold text-[#05070B] shadow-lg transition hover:bg-[#FFE44D] active:scale-[0.99]"
              >
                Entrer
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODALE CONNEXION ÉTABLISSEMENT (IDENTIQUE À LA 2ÈME CAPTURE) */}
      {loginOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border border-[#F5C518]/35 bg-[#0A0C10] p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <UnivProShieldLogo className="h-11 w-11" />
                <div>
                  <h3 className="text-[22px] font-extrabold leading-tight text-[#F5C518]">
                    Connexion Établissement
                  </h3>
                  <p className="text-[14px] leading-relaxed text-slate-300">
                    CONGO-BRAZZAVILLE - UnivPro / ScolaPro
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLoginOpen(false)}
                className="rounded-lg p-1.5 text-[#F5C518] hover:bg-white/10"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {/* 3 gros boutons compartiments : École | Université / Institut | Préscolaire */}
            <div className="mt-5 space-y-2.5">
              {(
                [
                  { id: 'ecole', label: 'École', icon: Building2 },
                  { id: 'universite', label: 'Université / Institut', icon: GraduationCap },
                  { id: 'prescolaire', label: 'Préscolaire', icon: Baby },
                ] as const
              ).map((cat) => {
                const Icon = cat.icon;
                const active = loginCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleSwitchCategory(cat.id)}
                    className={`flex w-full items-center justify-center gap-2.5 rounded-2xl border py-4 text-[18px] font-extrabold transition ${
                      active
                        ? 'border-[#F5C518] bg-[#F5C518] text-[#05070B]'
                        : 'border-[#F5C518]/45 bg-[#05070B] text-[#F5C518] hover:bg-[#11192A]'
                    }`}
                  >
                    <Icon className="h-6 w-6" />
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {/* 1. Choisissez votre rôle dans l'établissement */}
            <div className="mt-5">
              <p className="mb-2.5 text-[16px] leading-relaxed font-semibold text-slate-200">
                1. Choisissez votre rôle dans l’établissement
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {DEMO_ACCOUNTS[loginCategory].map((item) => {
                  const active = selectedRole === item.role;
                  return (
                    <button
                      key={item.role}
                      type="button"
                      onClick={() => {
                        setSelectedRole(item.role);
                        setLoginError('');
                      }}
                      className={`rounded-xl border py-3 text-[17px] font-bold transition ${
                        active
                          ? 'border-[#F5C518] bg-[#F5C518] text-[#05070B]'
                          : 'border-[#F5C518]/30 bg-[#05070B] text-white hover:border-[#F5C518]/70'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Identifiants démo avec bouton "Remplir" (1234) */}
            <form onSubmit={handleLoginSubmit} className="mt-5 space-y-3 border-t border-white/10 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[14px]">
                <span className="text-slate-300">
                  Compte démo :{' '}
                  <strong className="text-[#F5C518]">
                    {DEMO_ACCOUNTS[loginCategory].find((a) => a.role === selectedRole)?.email} / 1234
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={handleFillDemo}
                  className="rounded-lg border border-[#F5C518]/50 bg-[#0A1D42] px-3.5 py-2 text-[16px] font-bold text-[#F5C518] hover:bg-[#112C5E]"
                >
                  Remplir
                </button>
              </div>

              <input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="Adresse e-mail"
                className="w-full rounded-xl border border-white/20 bg-[#05070B] px-4 py-3 text-[16px] text-white focus:border-[#F5C518] focus:outline-none"
              />
              <input
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Mot de passe"
                className="w-full rounded-xl border border-white/20 bg-[#05070B] px-4 py-3 text-[16px] text-white focus:border-[#F5C518] focus:outline-none"
              />
              {loginError && <p className="text-[15px] font-bold text-red-400">{loginError}</p>}

              <button
                type="submit"
                className="w-full rounded-xl bg-[#F5C518] py-3.5 text-[18px] font-extrabold text-[#05070B] hover:bg-[#FDE047]"
              >
                Se connecter
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODALE CACHÉE CEO ADM (Super Administrateur) — SANS bouton Remplir, mot de passe uniquement */}
      {ceoOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl border border-[#F5C518]/40 bg-[#081226] p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <UnivProShieldLogo className="h-10 w-10" />
                <div>
                  <h3 className="text-[22px] font-extrabold text-[#F5C518]">CEO ADM</h3>
                  <p className="text-[14px] text-slate-300">Connexion Super Administrateur</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCeoOpen(false)}
                className="rounded-lg p-1 text-slate-300 hover:bg-white/10"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {!ceoForgot ? (
              <form onSubmit={handleCeoSubmit} className="mt-5 space-y-3">
                <div>
                  <label className="mb-1.5 block text-[16px] font-semibold text-slate-200">
                    Mot de passe
                  </label>
                  <input
                    type="password"
                    autoFocus
                    value={ceoPassword}
                    onChange={(e) => setCeoPassword(e.target.value)}
                    placeholder="Tapez votre mot de passe"
                    className="w-full rounded-xl border border-[#F5C518]/35 bg-[#05070B] px-4 py-3 text-[16px] text-white focus:border-[#F5C518] focus:outline-none"
                  />
                </div>
                {ceoError && <p className="text-[15px] font-bold text-red-400">{ceoError}</p>}
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#F5C518] py-3.5 text-[18px] font-extrabold text-[#05070B] hover:bg-[#FDE047]"
                >
                  Entrer
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCeoForgot(true);
                    setCeoError('');
                  }}
                  className="block w-full pt-1 text-center text-[15px] font-semibold text-slate-300 hover:text-[#F5C518]"
                >
                  Mot de passe oublié ?
                </button>
              </form>
            ) : (
              <form onSubmit={handleCeoRecovery} className="mt-5 space-y-3">
                <p className="text-[15px] leading-relaxed text-slate-200">
                  Entrez votre e-mail de récupération pour définir un nouveau mot de passe.
                </p>
                <input
                  type="email"
                  required
                  value={recoveryEmail}
                  onChange={(e) => setRecoveryEmail(e.target.value)}
                  placeholder="E-mail de récupération"
                  className="w-full rounded-xl border border-white/20 bg-[#05070B] px-4 py-3 text-[16px] text-white focus:border-[#F5C518] focus:outline-none"
                />
                <input
                  type="password"
                  required
                  value={recoveryNewPwd}
                  onChange={(e) => setRecoveryNewPwd(e.target.value)}
                  placeholder="Nouveau mot de passe"
                  className="w-full rounded-xl border border-white/20 bg-[#05070B] px-4 py-3 text-[16px] text-white focus:border-[#F5C518] focus:outline-none"
                />
                {ceoError && <p className="text-[15px] font-bold text-red-400">{ceoError}</p>}
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#F5C518] py-3.5 text-[17px] font-extrabold text-[#05070B]"
                >
                  Créer le nouveau mot de passe
                </button>
                <button
                  type="button"
                  onClick={() => setCeoForgot(false)}
                  className="block w-full text-center text-[16px] font-semibold text-slate-300 hover:text-white"
                >
                  Retour
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODALE ABONNEMENT / WHATSAPP */}
      {subOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-[#F5C518]/45 bg-[#081226] p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-[22px] font-extrabold text-[#F5C518]">Je veux m’abonner</h3>
                <p className="text-[15px] leading-relaxed text-slate-200">{subOffer}</p>
              </div>
              <button
                type="button"
                onClick={() => setSubOpen(false)}
                className="rounded-lg p-1 text-slate-300 hover:bg-white/10"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <input
                value={subSchoolName}
                onChange={(e) => setSubSchoolName(e.target.value)}
                placeholder="Nom de votre école / institut / université"
                className="w-full rounded-xl border border-white/20 bg-[#05070B] px-4 py-3 text-[16px] text-white"
              />
              <input
                value={subPhone}
                onChange={(e) => setSubPhone(e.target.value)}
                placeholder="Votre numéro WhatsApp"
                className="w-full rounded-xl border border-white/20 bg-[#05070B] px-4 py-3 text-[16px] text-white"
              />
              <a
                href={`https://wa.me/242066001234?text=${encodeURIComponent(
                  `Bonjour UnivPro ScolaPro Congo, je souhaite m'abonner à l'offre : ${subOffer}. Établissement : ${subSchoolName || 'Mon école'}. Tél : ${subPhone}.`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="block w-full rounded-xl bg-[#F5C518] py-3.5 text-center text-[17px] font-extrabold text-[#05070B] hover:bg-[#FDE047]"
              >
                Envoyer ma demande sur WhatsApp
              </a>
              <button
                type="button"
                onClick={() => {
                  setSubOpen(false);
                  onToast('Demande enregistrée ! Notre équipe vous contacte rapidement.');
                }}
                className="block w-full rounded-xl border border-white/15 py-3 text-[16px] font-bold text-slate-200"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODALE INSCRIPTION EN LIGNE PARENT */}
      {regOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#F5C518]/45 bg-[#081226] p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-[22px] font-extrabold text-[#F5C518]">
                  Inscription en ligne — {school.name}
                </h3>
                <p className="text-[14px] leading-relaxed text-slate-300">
                  Détection automatique des doublons / fraudes.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRegOpen(false)}
                className="rounded-lg p-1 text-slate-300 hover:bg-white/10"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {regMsg && (
              <div
                className={`mt-4 rounded-xl border p-3.5 text-[15px] leading-relaxed font-bold ${
                  regMsg.warn
                    ? 'border-red-400 bg-red-950/60 text-red-200'
                    : 'border-emerald-400 bg-emerald-950/60 text-emerald-200'
                }`}
              >
                <p>{regMsg.text}</p>
                {regMsg.warn && <p className="mt-1">{regMsg.warn}</p>}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const res = onSubmitOnlineRegistration(regForm);
                setRegMsg({
                  text: 'Demande transmise au secrétariat.',
                  warn: res.duplicateWarning,
                });
              }}
              className="mt-4 space-y-3"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  required
                  placeholder="Prénom élève *"
                  value={regForm.studentFirstName}
                  onChange={(e) => setRegForm({ ...regForm, studentFirstName: e.target.value })}
                  className="rounded-xl border border-white/20 bg-[#05070B] px-4 py-3 text-[16px] text-white"
                />
                <input
                  required
                  placeholder="Nom élève *"
                  value={regForm.studentLastName}
                  onChange={(e) => setRegForm({ ...regForm, studentLastName: e.target.value })}
                  className="rounded-xl border border-white/20 bg-[#05070B] px-4 py-3 text-[16px] text-white"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="date"
                  value={regForm.birthDate}
                  onChange={(e) => setRegForm({ ...regForm, birthDate: e.target.value })}
                  className="rounded-xl border border-white/20 bg-[#05070B] px-4 py-3 text-[16px] text-white"
                />
                <select
                  value={regForm.desiredClass}
                  onChange={(e) => setRegForm({ ...regForm, desiredClass: e.target.value })}
                  className="rounded-xl border border-white/20 bg-[#05070B] px-4 py-3 text-[16px] text-white"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  required
                  placeholder="Nom du parent *"
                  value={regForm.parentName}
                  onChange={(e) => setRegForm({ ...regForm, parentName: e.target.value })}
                  className="rounded-xl border border-white/20 bg-[#05070B] px-4 py-3 text-[16px] text-white"
                />
                <input
                  required
                  placeholder="Téléphone"
                  value={regForm.parentPhone}
                  onChange={(e) => setRegForm({ ...regForm, parentPhone: e.target.value })}
                  className="rounded-xl border border-white/20 bg-[#05070B] px-4 py-3 text-[16px] text-white"
                />
              </div>
              <input
                placeholder="École précédente"
                value={regForm.previousSchool}
                onChange={(e) => setRegForm({ ...regForm, previousSchool: e.target.value })}
                className="w-full rounded-xl border border-white/20 bg-[#05070B] px-4 py-3 text-[16px] text-white"
              />
              <div className="flex flex-wrap gap-4 text-[16px] text-slate-200">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={regForm.canteen}
                    onChange={(e) => setRegForm({ ...regForm, canteen: e.target.checked })}
                  />
                  Cantine (500 FCFA/j)
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={regForm.bus}
                    onChange={(e) => setRegForm({ ...regForm, bus: e.target.checked })}
                  />
                  Bus (10 000 FCFA/mois)
                </label>
              </div>
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F5C518] py-3.5 text-[17px] font-extrabold text-[#05070B]"
              >
                <CheckCircle2 className="h-5 w-5" /> Envoyer l’inscription
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODALE INSTALLATION AUTONOME DIRECTE (iOS / ANDROID) */}
      {installModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-[#FFD700]/45 bg-[#081226] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[22px] font-extrabold leading-tight text-[#FFD700]">
                  {installModal === 'ios'
                    ? '🍎 Installation autonome iOS'
                    : '🤖 Installation autonome Android'}
                </h3>
                <p className="mt-1 text-[14px] leading-relaxed text-slate-300">
                  UnivPro ScolaPro — Application autonome directe
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInstallModal(null)}
                className="rounded-lg p-1 text-slate-300 hover:bg-white/10"
                aria-label="Fermer"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {installModal === 'ios' ? (
              <ol className="mt-4 space-y-3 text-[16px] leading-relaxed text-white">
                <li className="rounded-xl border border-white/10 bg-[#05070B] p-3.5">
                  <strong className="text-[#FFD700]">1.</strong> Appuie sur{' '}
                  <strong>Partager</strong> en bas (dans Safari sur iPhone).
                </li>
                <li className="rounded-xl border border-white/10 bg-[#05070B] p-3.5">
                  <strong className="text-[#FFD700]">2.</strong> Appuie sur{' '}
                  <strong>&apos;Sur l&apos;écran d&apos;accueil&apos;</strong>.
                </li>
                <li className="rounded-xl border border-white/10 bg-[#05070B] p-3.5">
                  <strong className="text-[#FFD700]">3.</strong> Appuie sur{' '}
                  <strong>Ajouter</strong>.
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-3 text-[16px] leading-relaxed text-white">
                <li className="rounded-xl border border-white/10 bg-[#05070B] p-3.5">
                  <strong className="text-[#FFD700]">1.</strong> Ouvre cette application dans{' '}
                  <strong>Chrome</strong> sur ton téléphone Android.
                </li>
                <li className="rounded-xl border border-white/10 bg-[#05070B] p-3.5">
                  <strong className="text-[#FFD700]">2.</strong> Appuie sur le menu{' '}
                  <strong>3 points (⋮)</strong> en haut à droite.
                </li>
                <li className="rounded-xl border border-white/10 bg-[#05070B] p-3.5">
                  <strong className="text-[#FFD700]">3.</strong> Appuie sur{' '}
                  <strong>&apos;Installer l&apos;application&apos;</strong> ou{' '}
                  <strong>&apos;Ajouter à l&apos;écran d&apos;accueil&apos;</strong>.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setInstallModal(null)}
              className="mt-5 w-full rounded-2xl bg-[#FFD700] py-3.5 text-center text-[17px] font-extrabold text-[#05070B] hover:bg-[#FFE44D]"
            >
              Compris
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

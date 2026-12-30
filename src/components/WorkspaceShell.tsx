import React, {useState} from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CreditCard,
  Crown,
  Eye,
  FileCheck2,
  Globe,
  GraduationCap,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Settings,
  Sun,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type {FontSizeOption} from '../hooks/useFontSize';
import type {ThemeMode} from '../hooks/useThemeMode';
import {LOGO_EMBLEM_URL, ROLE_LABELS} from '../data/seedData';
import type {
  AppDatabase,
  AttendanceRecord,
  DashboardTab,
  GradeEntry,
  OnlineApplication,
  ScheduleSlot,
  School,
  SchoolClass,
  SchoolSubscription,
  Student,
  Subject,
  Teacher,
  Transaction,
  UserAccount,
  UserRole,
} from '../types';
import {formatDateFR} from '../utils/pdfGenerator';
import {
  getSubscriptionAccessInfo,
  isPreschoolSchool,
  isUniversitySchool,
} from '../utils/storage';
import {FontSizeButton} from './FontSizeButton';
import {PWAInstallButton} from './PWAInstallButton';
import {AccountsView} from './modules/AccountsView';
import {ApplicationsSchoolsView} from './modules/ApplicationsSchoolsView';
import {AttendanceView} from './modules/AttendanceView';
import {ClassesSubjectsView} from './modules/ClassesSubjectsView';
import {DashboardView} from './modules/DashboardView';
import {FinancesView, type FinancesMode} from './modules/FinancesView';
import {GradesBulletinsView} from './modules/GradesBulletinsView';
import {ParentPreschoolDashboard} from './modules/ParentPreschoolDashboard';
import {ScheduleView} from './modules/ScheduleView';
import {StudentsView} from './modules/StudentsView';
import {SubscriptionsView} from './modules/SubscriptionsView';
import {TeachersView} from './modules/TeachersView';

interface WorkspaceShellProps {
  db: AppDatabase;
  currentUser: UserAccount;
  themeMode: ThemeMode;
  isDark: boolean;
  onSetThemeMode: (mode: ThemeMode) => void;
  onToggleLightDark: () => void;
  fontSize: FontSizeOption;
  onSetFontSize: (size: FontSizeOption) => void;
  onLogout: () => void;
  onViewPublicSite: () => void;
  onOpenNewApplication: () => void;
  onSaveStudent: (student: Student) => void;
  onDeleteStudent: (studentId: string) => void;
  onSaveTeacher: (teacher: Teacher) => void;
  onDeleteTeacher: (teacherId: string) => void;
  onToggleSalaryPaid: (teacher: Teacher) => void;
  onSaveClass: (cls: SchoolClass) => void;
  onDeleteClass: (classId: string) => void;
  onSaveSubject: (sub: Subject) => void;
  onDeleteSubject: (subjectId: string) => void;
  onAddTransaction: (tx: Transaction) => void;
  onCollectRegistrationFee: (params: {
    student: Student;
    amount: number;
    paymentMethod: Transaction['paymentMethod'];
    date: string;
  }) => {
    transaction: Transaction;
    updatedStudent: Student;
    due: number;
    paid: number;
    remaining: number;
    isValidated: boolean;
  };
  onSaveGrade: (entry: GradeEntry) => void;
  onSaveSlot: (slot: ScheduleSlot) => void;
  onDeleteSlot: (slotId: string) => void;
  onSetAttendance: (record: AttendanceRecord) => void;
  onApproveApplication: (app: OnlineApplication) => void;
  onRejectApplication: (appId: string) => void;
  onSaveSchool: (school: School) => void;
  onToggleContactStatus: (contactId: string) => void;
  onUpdateSubscription: (sub: SchoolSubscription) => void;
  onAddSubscription: (sub: SchoolSubscription) => void;
  onCreateStaffAccount: (user: UserAccount, newTeacher?: Teacher) => void;
  onSaveStudentAccount: (student: Student, identifier: string, password: string) => void;
  onToggleBlockStudentAccount: (userId: string) => void;
  onUpdateSuperAdminPassword?: (newPassword: string, newRecoveryEmail?: string) => void;
  initialTab?: DashboardTab;
}

interface NavItemConfig {
  id: DashboardTab;
  label: string;
  icon: React.ComponentType<{className?: string}>;
}

function getRoleNavItems(role: UserRole, isPreschool = false, isUniversity = false): NavItemConfig[] {
  const learnersLabel = isPreschool ? 'Enfants' : isUniversity ? 'Étudiants' : 'Élèves';
  const myLearnersLabel = isPreschool ? 'Mes Enfants' : 'Mes Élèves';
  switch (role) {
    case 'super_admin':
      // Pasteur Josué (Super Admin) : gestion des abonnements et périodes d'essai
      return [{id: 'subscriptions', label: 'Abonnements', icon: Crown}];

    case 'recteur':
      // Recteur / Directeur : tout son établissement (jamais Mon Établissement, réservé Super Admin)
      return [
        {id: 'dashboard', label: 'Tableau', icon: LayoutDashboard},
        {id: 'students', label: isPreschool ? 'Enfants' : isUniversity ? 'Étudiants' : 'Élèves', icon: GraduationCap},
        {id: 'grades', label: isPreschool ? 'Suivi & Éveil' : 'Notes & Bull.', icon: BookOpen},
        {id: 'finances', label: 'Comptabilité', icon: Wallet},
        {id: 'teachers', label: isPreschool ? 'Éducateurs' : 'Enseignants', icon: Users},
        {id: 'classes', label: isPreschool ? 'Sections & Activités' : isUniversity ? 'Cursus et matières' : 'Classes & Matières', icon: Layers},
        {id: 'schedule', label: 'Emploi du temps', icon: Calendar},
        {id: 'attendance', label: 'Présences', icon: ClipboardCheck},
        {id: 'applications', label: 'Inscriptions', icon: FileCheck2},
        {id: 'accounts', label: 'Comptes Équipe', icon: UserPlus},
      ];

    case 'secretaire':
      // Secrétaire : Inscriptions, Étudiants/Élèves, Cursus/Classes, Enseignants, Emploi du temps
      return [
        {id: 'dashboard', label: 'Tableau', icon: LayoutDashboard},
        {id: 'applications', label: 'Inscriptions', icon: FileCheck2},
        {id: 'students', label: learnersLabel, icon: GraduationCap},
        {id: 'classes', label: isPreschool ? 'Sections & Activités' : isUniversity ? 'Cursus et matières' : 'Classes & Matières', icon: Layers},
        {id: 'teachers', label: isPreschool ? 'Éducateurs' : 'Enseignants', icon: Users},
        {id: 'schedule', label: 'Emploi du temps', icon: Calendar},
      ];

    case 'comptable':
      // Comptable : UNIQUEMENT Tableau, Paiements, Recettes, Dépenses
      return [
        {id: 'dashboard', label: 'Tableau', icon: LayoutDashboard},
        {id: 'payments', label: 'Paiements', icon: CreditCard},
        {id: 'receipts', label: 'Recettes', icon: ArrowUpRight},
        {id: 'expenses', label: 'Dépenses', icon: ArrowDownRight},
      ];

    case 'enseignant':
      // Enseignant : UNIQUEMENT Tableau, Mes Classes, Mes Élèves/Enfants, Notes & Bull., Mon Emploi du temps
      return [
        {id: 'dashboard', label: 'Tableau', icon: LayoutDashboard},
        {id: 'classes', label: isPreschool ? 'Mes Sections' : 'Mes Classes', icon: Layers},
        {id: 'students', label: myLearnersLabel, icon: GraduationCap},
        {id: 'grades', label: isPreschool ? 'Suivi & Éveil' : 'Notes & Bull.', icon: BookOpen},
        {id: 'schedule', label: 'Mon Emploi du temps', icon: Calendar},
      ];

    case 'etudiant':
      return [
        {id: 'dashboard', label: 'Tableau', icon: LayoutDashboard},
        {id: 'students', label: 'Mon Profil', icon: GraduationCap},
        {id: 'grades', label: 'Notes & Bulletin', icon: BookOpen},
        {id: 'finances', label: 'Mes Paiements', icon: Wallet},
        {id: 'schedule', label: 'Emploi du temps', icon: Calendar},
        {id: 'attendance', label: 'Présences', icon: ClipboardCheck},
      ];

    case 'parent':
      return [
        {id: 'students', label: 'Mon Enfant', icon: GraduationCap},
        {id: 'grades', label: 'Suivi & Notes', icon: BookOpen},
        {id: 'finances', label: 'Paiements', icon: Wallet},
      ];
  }
}

function getMobilePrimaryTabs(role: UserRole): DashboardTab[] {
  switch (role) {
    case 'super_admin':
      return ['subscriptions'];
    case 'recteur':
      // Barre du bas : Tableau, Étudiants, Notes & Bull., Comptabilité, Plus
      return ['dashboard', 'students', 'grades', 'finances'];
    case 'secretaire':
      // Barre du bas : Tableau, Inscriptions, Étudiants, Plus
      return ['dashboard', 'applications', 'students'];
    case 'comptable':
      // Barre du bas : Tableau, Paiements, Recettes, Dépenses, Plus
      return ['dashboard', 'payments', 'receipts', 'expenses'];
    case 'enseignant':
      // Barre du bas : Tableau, Mes Classes, Notes & Bull., Plus
      return ['dashboard', 'classes', 'grades'];
    case 'etudiant':
      return ['dashboard', 'students', 'grades', 'finances'];
    case 'parent':
      return ['students', 'grades', 'finances'];
  }
}

export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  db,
  currentUser,
  themeMode,
  isDark,
  onSetThemeMode,
  onToggleLightDark,
  fontSize,
  onSetFontSize,
  onLogout,
  onViewPublicSite,
  onOpenNewApplication,
  onSaveStudent,
  onDeleteStudent,
  onSaveTeacher,
  onDeleteTeacher,
  onToggleSalaryPaid,
  onSaveClass,
  onDeleteClass,
  onSaveSubject,
  onDeleteSubject,
  onAddTransaction,
  onCollectRegistrationFee,
  onSaveGrade,
  onSaveSlot,
  onDeleteSlot,
  onSetAttendance,
  onApproveApplication,
  onRejectApplication,
  onSaveSchool,
  onToggleContactStatus,
  onUpdateSubscription,
  onAddSubscription,
  onCreateStaffAccount,
  onSaveStudentAccount,
  onToggleBlockStudentAccount,
  onUpdateSuperAdminPassword,
  initialTab = 'dashboard',
}) => {
  const role = currentUser.role;

  // Chaque utilisateur d'école est strictement verrouillé sur son propre établissement
  const activeSchool: School =
    db.schools.find((s) => s.id === currentUser.schoolId) ?? db.schools[0];
  const isPreschool = isPreschoolSchool(activeSchool);
  const isUniversity = isUniversitySchool(activeSchool);
  const allowedNavItems = getRoleNavItems(role, isPreschool, isUniversity);

  const [activeTab, setActiveTab] = useState<DashboardTab>(() => {
    if (role === 'super_admin') return 'subscriptions';
    if (role === 'parent') {
      return allowedNavItems.some((item) => item.id === initialTab) ? initialTab : 'students';
    }
    return allowedNavItems.some((item) => item.id === initialTab) ? initialTab : 'dashboard';
  });
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [allowReadOnlyView, setAllowReadOnlyView] = useState(false);

  // Vérification d'abonnement & période d'essai 14 jours
  const schoolSubscription = (db.subscriptions ?? []).find(
    (sub) => sub.schoolId === activeSchool.id
  );
  const subAccess = getSubscriptionAccessInfo(schoolSubscription);
  const isSchoolBlockedReadOnly =
    role !== 'super_admin' && subAccess.isBlockedReadOnly;
  const showBlockedOverlay = isSchoolBlockedReadOnly && !allowReadOnlyView;

  if (showBlockedOverlay) {
    return (
      <div className="min-h-screen bg-transparent flex items-center justify-center p-4">
        <div className="relative z-10 w-full max-w-md rounded-2xl bg-[#111111] border border-red-500/80 shadow-2xl overflow-hidden">
          <div className="bg-[#000000] px-6 py-5 border-b border-[#D4AF37] flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-red-600/20 border border-red-400/50 flex items-center justify-center shrink-0">
              <Lock className="w-6 h-6 text-red-400" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#FACC15]">{activeSchool.shortName}</div>
              <h2 className="text-base font-bold text-[#FFFFFF]">Mode lecture seule</h2>
            </div>
          </div>
          <div className="p-6 text-center space-y-4">
            <p className="text-base font-bold text-red-400">
              Votre période d'essai est terminée. Contactez le Pasteur Josué pour activer votre abonnement.
            </p>
            <p className="text-xs text-[#CBD5E1] leading-relaxed">
              Vous pouvez toujours consulter toutes les données de{' '}
              <strong className="text-[#FFFFFF]">{activeSchool.name}</strong> en lecture seule, mais l'ajout
              d'élèves, la saisie des notes et l'encaissement des paiements sont bloqués
              jusqu'à activation de votre abonnement.
            </p>
            <div className="flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setAllowReadOnlyView(true)}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] rounded-xl bg-[#FACC15] text-[#000000] text-sm font-bold hover:bg-[#EAB308] cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                <span>Consulter mes données (lecture seule)</span>
              </button>
              <button
                type="button"
                onClick={onViewPublicSite}
                className="w-full min-h-[44px] rounded-xl bg-transparent border border-[#D4AF37] text-sm font-semibold text-[#FACC15] hover:bg-[#000000] cursor-pointer"
              >
                Retour à l'accueil public
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="w-full min-h-[44px] rounded-xl border border-red-500/60 text-sm font-semibold text-red-400 hover:bg-red-950/60 cursor-pointer"
              >
                Se déconnecter
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Sécurité : le compartiment Étudiant est STRICTEMENT réservé aux Universités / Instituts et aux comptes non bloqués
  const isStudentBlockedOrForbidden =
    role === 'etudiant' && (!isUniversitySchool(activeSchool) || Boolean(currentUser.blocked));

  if (isStudentBlockedOrForbidden) {
    return (
      <div className="min-h-screen bg-transparent flex items-center justify-center p-4">
        <div className="relative z-10 w-full max-w-md rounded-2xl bg-[#111111] border border-red-500/80 shadow-2xl overflow-hidden">
          <div className="bg-[#000000] px-6 py-5 border-b border-[#D4AF37] flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-red-600/20 border border-red-400/50 flex items-center justify-center shrink-0">
              <Lock className="w-6 h-6 text-red-400" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#FACC15]">{activeSchool.shortName}</div>
              <h2 className="text-lg font-bold text-[#FFFFFF]">Accès refusé</h2>
            </div>
          </div>
          <div className="p-6 text-center space-y-4">
            <p className="text-base font-bold text-red-400">
              {currentUser.blocked
                ? 'Votre compte étudiant est bloqué'
                : "Compartiment Étudiant réservé aux Universités et Instituts"}
            </p>
            <p className="text-xs text-[#CBD5E1] leading-relaxed">
              {currentUser.blocked
                ? 'Veuillez contacter le secrétariat de votre établissement pour réactiver votre accès.'
                : "Dans les écoles, collèges et lycées, l'accès étudiant n'est pas autorisé."}
            </p>
            <button
              type="button"
              onClick={onLogout}
              className="w-full min-h-[48px] rounded-xl bg-[#FACC15] text-[#000000] text-sm font-bold hover:bg-[#EAB308] cursor-pointer"
            >
              Se déconnecter
            </button>
          </div>
        </div>
      </div>
    );
  }

  const effectiveTab: DashboardTab =
    role === 'super_admin'
      ? 'subscriptions'
      : allowedNavItems.some((item) => item.id === activeTab)
      ? activeTab
      : role === 'parent'
      ? 'students'
      : 'dashboard';

  const primaryIds = getMobilePrimaryTabs(role);
  const mobileBarItems = primaryIds
    .map((id) => allowedNavItems.find((item) => item.id === id))
    .filter((item): item is NavItemConfig => Boolean(item));

  const hideMobileMoreButton = role === 'parent';
  const mobileGridClass = hideMobileMoreButton
    ? 'grid-cols-3'
    : mobileBarItems.length === 1
    ? 'grid-cols-2'
    : mobileBarItems.length === 3
    ? 'grid-cols-4'
    : 'grid-cols-5';

  const navigateTo = (tab: DashboardTab) => {
    if (role === 'super_admin') {
      setActiveTab('subscriptions');
      setIsMoreOpen(false);
      return;
    }
    if (allowedNavItems.some((item) => item.id === tab)) {
      setActiveTab(tab);
    }
    setIsMoreOpen(false);
  };

  const financeMode: FinancesMode =
    effectiveTab === 'payments'
      ? 'payments'
      : effectiveTab === 'receipts'
      ? 'receipts'
      : effectiveTab === 'expenses'
      ? 'expenses'
      : 'all';

  return (
    <div className="workspace-shell min-h-screen bg-transparent text-[#FFFFFF] flex flex-col lg:flex-row transition-colors">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-72 lg:fixed lg:inset-y-0 bg-[#000000] text-[#FFFFFF] border-r border-[#D4AF37]/60 z-30">
        <div className="min-h-18 py-3 px-5 flex items-center gap-3 border-b border-[#D4AF37]/40">
          <img
            src={LOGO_EMBLEM_URL}
            alt="Logo UnivPro"
            className="w-10 h-10 rounded-xl border border-[#D4AF37] object-cover shrink-0"
          />
          <div className="min-w-0">
            <div className="font-display font-bold text-lg text-[#FFFFFF] leading-none">
              Univ<span className="text-[#FACC15]">Pro</span>
            </div>
            <div className="text-[13px] text-[#CBD5E1] truncate mt-1">
              {role === 'super_admin' ? 'Pasteur Josué · Super Admin' : ROLE_LABELS[role]}
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {allowedNavItems.map((item) => {
            const Icon = item.icon;
            const active = effectiveTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center gap-3 min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FACC15] text-[#000000] font-bold'
                    : 'text-[#CBD5E1] hover:bg-[#111111] hover:text-[#FACC15]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Menu Plus Desktop */}
        <div className="p-3 border-t border-[#D4AF37]/40 space-y-2">
          <button
            type="button"
            onClick={() => setIsMoreOpen(true)}
            className="w-full flex items-center justify-between min-h-[44px] px-3.5 py-2 rounded-xl bg-[#111111] border border-[#D4AF37]/50 hover:border-[#FACC15] text-xs font-semibold text-[#FACC15] cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <Menu className="w-4 h-4 text-[#FACC15]" />
              <span>Menu Plus &amp; App</span>
            </span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-2.5 min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold text-red-400 hover:bg-red-950/40 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 lg:pl-72 flex flex-col min-h-screen bg-transparent">
        {/* Top Header */}
        <header className="sticky top-0 z-20 min-h-16 py-2 bg-[#000000] border-b border-[#D4AF37]/60 px-3 sm:px-6 flex items-center justify-between gap-3 pt-safe">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={LOGO_EMBLEM_URL}
              alt="UnivPro"
              className="w-9 h-9 rounded-lg lg:hidden border border-[#D4AF37] object-cover shrink-0"
            />
            <div className="min-w-0">
              <div className="text-base font-bold text-[#FACC15] truncate leading-snug">
                {role === 'super_admin'
                  ? 'Pasteur Josué · Super Administrateur'
                  : activeSchool.shortName}
              </div>
              <div className="text-[13px] text-[#CBD5E1] truncate">
                {currentUser.fullName} ·{' '}
                {role === 'super_admin' ? 'Direction UnivPro' : ROLE_LABELS[role]}
              </div>
            </div>
            <FontSizeButton fontSize={fontSize} onChange={onSetFontSize} />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onViewPublicSite}
              className="hidden md:inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg bg-transparent border border-[#D4AF37] text-xs font-semibold text-[#FACC15] hover:bg-[#111111] whitespace-nowrap cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-[#FACC15]" />
              <span>Page publique</span>
            </button>

            <button
              type="button"
              onClick={onToggleLightDark}
              title={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
              aria-label={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#D4AF37] bg-transparent text-[#FACC15] hover:bg-[#111111] transition-colors cursor-pointer touch-manipulation"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setIsMoreOpen(true)}
              title="Paramètres et Plus"
              aria-label="Ouvrir les paramètres et le menu Plus"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#D4AF37] bg-transparent text-[#FACC15] hover:bg-[#111111] transition-colors cursor-pointer touch-manipulation"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Active Module Content — Strictement compartimenté par rôle */}
        <main className="workspace-main flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 pb-24 lg:pb-10">
          {role === 'super_admin' ? (
            <SubscriptionsView
              db={db}
              role={role}
              onUpdateSubscription={onUpdateSubscription}
              onAddSubscription={onAddSubscription}
              onToggleContactStatus={onToggleContactStatus}
              onUpdateSuperAdminPassword={onUpdateSuperAdminPassword}
            />
          ) : (
            <>
              {/* Bandeau permanent d'abonnement / période d'essai */}
              {schoolSubscription && (
                <div className="mb-5">
                  {isSchoolBlockedReadOnly ? (
                    <div className="rounded-2xl bg-[#111111] text-[#FFFFFF] px-4 py-3.5 border border-red-500 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start sm:items-center gap-2.5 text-sm font-bold text-red-400">
                        <AlertTriangle className="w-5 h-5 shrink-0" />
                        <span>
                          Votre période d'essai est terminée. Contactez le Pasteur Josué pour activer votre abonnement. (Mode lecture seule)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAllowReadOnlyView(false)}
                        className="shrink-0 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#FACC15] text-[#000000] text-xs font-bold hover:bg-[#EAB308] cursor-pointer"
                      >
                        Voir l'avis
                      </button>
                    </div>
                  ) : subAccess.isTrialEndingSoon ? (
                    <div className="rounded-2xl bg-[#111111] text-red-400 px-4 py-3.5 border border-red-500 flex items-center gap-2.5 text-sm font-bold">
                      <AlertTriangle className="w-5 h-5 shrink-0" />
                      <span>
                        Il vous reste {subAccess.daysRemaining} jour{subAccess.daysRemaining > 1 ? 's' : ''} d'essai, contactez le Pasteur Josué pour activer votre abonnement
                      </span>
                    </div>
                  ) : subAccess.isTrial ? (
                    <div className="rounded-2xl bg-[#111111] text-[#FACC15] px-4 py-3 border border-[#D4AF37] flex items-center gap-2.5 text-sm font-bold">
                      <Clock className="w-4 h-4 shrink-0 text-[#FACC15]" />
                      <span>
                        Essai : il vous reste {subAccess.daysRemaining} jour{subAccess.daysRemaining > 1 ? 's' : ''}
                      </span>
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-[#111111] text-emerald-400 px-4 py-3 border border-emerald-500/70 flex items-center gap-2.5 text-sm font-semibold">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                      <span>
                        Abonnement actif jusqu'au{' '}
                        <strong className="tabular-nums text-[#FACC15]">
                          {formatDateFR(subAccess.activeEndDate)}
                        </strong>
                      </span>
                    </div>
                  )}
                </div>
              )}

              {effectiveTab === 'dashboard' && role !== 'parent' && (
                <DashboardView
                  db={db}
                  currentUser={currentUser}
                  activeSchool={activeSchool}
                  isSuperAdminAllMode={false}
                  onNavigateTab={navigateTo}
                  onSelectSchoolFilter={() => {}}
                />
              )}

              {effectiveTab === 'students' &&
                (role === 'parent' ? (
                  <ParentPreschoolDashboard
                    db={db}
                    currentUser={currentUser}
                    activeSchool={activeSchool}
                    onNavigateTab={navigateTo}
                    activeSection="child"
                  />
                ) : (
                  <StudentsView
                    db={db}
                    activeSchool={activeSchool}
                    isSuperAdminAllMode={false}
                    role={role}
                    linkedStudentId={currentUser.linkedStudentId}
                    linkedTeacherId={currentUser.linkedTeacherId}
                    isReadOnly={isSchoolBlockedReadOnly}
                    onSaveStudent={onSaveStudent}
                    onDeleteStudent={onDeleteStudent}
                    onSaveStudentAccount={onSaveStudentAccount}
                    onToggleBlockStudentAccount={onToggleBlockStudentAccount}
                  />
                ))}

              {effectiveTab === 'teachers' && (
                <TeachersView
                  db={db}
                  activeSchool={activeSchool}
                  isSuperAdminAllMode={false}
                  role={role}
                  onSaveTeacher={onSaveTeacher}
                  onDeleteTeacher={onDeleteTeacher}
                  onToggleSalaryPaid={onToggleSalaryPaid}
                />
              )}

              {effectiveTab === 'classes' && (
                <ClassesSubjectsView
                  db={db}
                  activeSchool={activeSchool}
                  isSuperAdminAllMode={false}
                  role={role}
                  linkedTeacherId={currentUser.linkedTeacherId}
                  onSaveClass={onSaveClass}
                  onDeleteClass={onDeleteClass}
                  onSaveSubject={onSaveSubject}
                  onDeleteSubject={onDeleteSubject}
                />
              )}

              {(effectiveTab === 'finances' ||
                effectiveTab === 'payments' ||
                effectiveTab === 'receipts' ||
                effectiveTab === 'expenses') &&
                (role === 'parent' ? (
                  <ParentPreschoolDashboard
                    db={db}
                    currentUser={currentUser}
                    activeSchool={activeSchool}
                    onNavigateTab={navigateTo}
                    activeSection="payments"
                  />
                ) : (
                  <FinancesView
                    db={db}
                    activeSchool={activeSchool}
                    isSuperAdminAllMode={false}
                    role={role}
                    linkedStudentId={currentUser.linkedStudentId}
                    initialMode={financeMode}
                    isReadOnly={isSchoolBlockedReadOnly}
                    onAddTransaction={onAddTransaction}
                    onCollectRegistrationFee={onCollectRegistrationFee}
                  />
                ))}

              {effectiveTab === 'grades' &&
                (role === 'parent' ? (
                  <ParentPreschoolDashboard
                    db={db}
                    currentUser={currentUser}
                    activeSchool={activeSchool}
                    onNavigateTab={navigateTo}
                    activeSection="grades"
                  />
                ) : (
                  <GradesBulletinsView
                    db={db}
                    activeSchool={activeSchool}
                    isSuperAdminAllMode={false}
                    role={role}
                    linkedStudentId={currentUser.linkedStudentId}
                    linkedTeacherId={currentUser.linkedTeacherId}
                    isReadOnly={isSchoolBlockedReadOnly}
                    onSaveGrade={onSaveGrade}
                  />
                ))}

              {effectiveTab === 'schedule' && (
                <ScheduleView
                  db={db}
                  activeSchool={activeSchool}
                  isSuperAdminAllMode={false}
                  role={role}
                  linkedStudentId={currentUser.linkedStudentId}
                  linkedTeacherId={currentUser.linkedTeacherId}
                  onSaveSlot={onSaveSlot}
                  onDeleteSlot={onDeleteSlot}
                />
              )}

              {effectiveTab === 'attendance' && (
                <AttendanceView
                  db={db}
                  activeSchool={activeSchool}
                  isSuperAdminAllMode={false}
                  role={role}
                  linkedStudentId={currentUser.linkedStudentId}
                  onSetAttendance={onSetAttendance}
                />
              )}

              {effectiveTab === 'applications' && (
                <ApplicationsSchoolsView
                  mode="applications"
                  db={db}
                  activeSchool={activeSchool}
                  isSuperAdminAllMode={false}
                  role={role}
                  isReadOnly={isSchoolBlockedReadOnly}
                  onApproveApplication={onApproveApplication}
                  onRejectApplication={onRejectApplication}
                  onOpenNewApplication={onOpenNewApplication}
                  onSaveSchool={onSaveSchool}
                  onSaveClass={onSaveClass}
                  onSelectSchool={() => {}}
                />
              )}

              {effectiveTab === 'schools' && (
                <ApplicationsSchoolsView
                  mode="schools"
                  db={db}
                  activeSchool={activeSchool}
                  isSuperAdminAllMode={false}
                  role={role}
                  isReadOnly={isSchoolBlockedReadOnly}
                  onApproveApplication={onApproveApplication}
                  onRejectApplication={onRejectApplication}
                  onOpenNewApplication={onOpenNewApplication}
                  onSaveSchool={onSaveSchool}
                  onSaveClass={onSaveClass}
                  onSelectSchool={() => {}}
                />
              )}

              {effectiveTab === 'accounts' && (
                <AccountsView
                  db={db}
                  activeSchool={activeSchool}
                  role={role}
                  onCreateStaffAccount={onCreateStaffAccount}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (Android & iPhone thumb zone) */}
      <nav
        aria-label="Navigation mobile"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#000000] border-t border-[#D4AF37]/60 pb-safe"
      >
        <div className={`grid ${mobileGridClass} min-h-[70px] items-center py-1`}>
          {mobileBarItems.map((item) => {
            const Icon = item.icon;
            const active = effectiveTab === item.id && !isMoreOpen;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`flex flex-col items-center justify-center min-h-[50px] min-w-0 px-1 transition-colors cursor-pointer ${
                  active ? 'text-[#FACC15]' : 'text-[#CBD5E1]'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="text-[12px] font-semibold mt-1 truncate max-w-full">
                  {item.label}
                </span>
              </button>
            );
          })}

          {!hideMobileMoreButton && (
            <button
              type="button"
              onClick={() => setIsMoreOpen(true)}
              className={`flex flex-col items-center justify-center min-h-[50px] min-w-0 px-1 transition-colors cursor-pointer ${
                isMoreOpen ? 'text-[#FACC15]' : 'text-[#CBD5E1]'
              }`}
            >
              <Menu className="w-5 h-5 shrink-0" />
              <span className="text-[12px] font-semibold mt-1">Plus</span>
            </button>
          )}
        </div>
      </nav>

      {/* Menu "Paramètres & Plus" Bottom Sheet / Drawer */}
      {isMoreOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#000000]/80 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Paramètres et Menu Plus"
        >
          <div className="w-full sm:max-w-md max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#111111] border border-[#D4AF37] shadow-2xl">
            <div className="w-10 h-1.5 bg-[#D4AF37]/50 rounded-full mx-auto my-3 sm:hidden" />

            <div className="px-6 py-4 border-b border-[#D4AF37]/50 bg-[#000000] flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#FACC15]">
                  Paramètres &amp; Menu Plus
                </h3>
                <p className="text-xs text-[#CBD5E1]">
                  Apparence, accès autorisés &amp; installation
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsMoreOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#FACC15] hover:bg-[#111111]"
                aria-label="Fermer le menu Plus"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Apparence : Clair / Sombre / Automatique */}
              <div className="rounded-xl bg-[#000000] border border-[#D4AF37]/50 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#FACC15]">
                    Apparence
                  </span>
                  <span className="text-[13px] text-[#CBD5E1]">
                    {themeMode === 'light'
                      ? 'Mode clair'
                      : themeMode === 'dark'
                      ? 'Mode sombre'
                      : 'Automatique'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      {id: 'light', label: 'Clair', icon: Sun},
                      {id: 'dark', label: 'Sombre', icon: Moon},
                      {id: 'auto', label: 'Automatique', icon: Monitor},
                    ] as const
                  ).map((opt) => {
                    const Icon = opt.icon;
                    const active = themeMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onSetThemeMode(opt.id)}
                        className={`flex items-center justify-center gap-1.5 min-h-[42px] px-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer touch-manipulation ${
                          active
                            ? 'bg-[#FACC15] text-[#000000] border-[#FACC15] font-bold'
                            : 'bg-transparent text-[#FACC15] border-[#D4AF37]/60 hover:bg-[#111111]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Bouton Installer l'application dans le menu Plus */}
              <PWAInstallButton variant="menu" />

              <div className="grid grid-cols-2 gap-2.5">
                {allowedNavItems.map((item) => {
                  const Icon = item.icon;
                  const active = effectiveTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      className={`flex items-center gap-2.5 min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#FACC15] text-[#000000] border-[#FACC15] font-bold'
                          : 'bg-[#000000] text-[#FFFFFF] border-[#D4AF37]/50 hover:border-[#FACC15]'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#000000]' : 'text-[#FACC15]'}`} />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-[#D4AF37]/40 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsMoreOpen(false);
                    onViewPublicSite();
                  }}
                  className="w-full flex items-center justify-center gap-2 min-h-[46px] rounded-xl bg-transparent border border-[#D4AF37] text-sm font-semibold text-[#FACC15] hover:bg-[#000000] cursor-pointer"
                >
                  <Globe className="w-4 h-4 text-[#FACC15]" />
                  <span>Voir la page d'accueil publique</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsMoreOpen(false);
                    onLogout();
                  }}
                  className="w-full flex items-center justify-center gap-2 min-h-[46px] rounded-xl bg-[#000000] border border-red-500/60 text-sm font-semibold text-red-400 hover:bg-red-950/60 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Se déconnecter</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

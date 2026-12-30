import React, { useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Copy,
  CreditCard,
  DoorOpen,
  Download,
  FileBadge,
  GraduationCap,
  Home,
  LayoutGrid,
  LogOut,
  Menu,
  MessageSquare,
  RotateCcw,
  Search,
  Settings,
  Stethoscope,
  Sun,
  TrendingUp,
  Trophy,
  UserCheck,
  Users,
  Wallet,
  Wifi,
  WifiOff,
  Wrench,
  X,
} from 'lucide-react';
import type {
  AttendanceRecord,
  AuthSession,
  BehaviorNote,
  DetentionRecord,
  GradeEntry,
  HomeworkItem,
  InfirmaryRecord,
  MobileMoneyProvider,
  PaymentRecord,
  PlanCycle,
  RepairItem,
  School,
  ScolaProState,
  Student,
  TeacherEvaluation,
  TeacherSupply,
  UserRole,
} from '../types';
import { exportBackupJSON, formatFCFA } from '../utils/storage';
import { UnivProShieldLogo } from './Avatar';
import { SuperAdminView } from './modules/SuperAdminView';
import { DashboardView } from './modules/DashboardView';
import { StudentsClassesView, type StudentsSubTab } from './modules/StudentsClassesView';
import { AcademicsView, type AcademicsSubTab } from './modules/AcademicsView';
import { DisciplineHealthView } from './modules/DisciplineHealthView';
import { FinancesView, type FinancesSubTab } from './modules/FinancesView';
import { CommunicationAdminView, type CommSubTab } from './modules/CommunicationAdminView';
import { ParentPortalView, type ParentTab } from './modules/ParentPortalView';
import { SecretaryPortalView, type SecretaryTab } from './modules/SecretaryPortalView';
import { AccountantPortalView, type AccountantTab } from './modules/AccountantPortalView';
import { TeacherPortalView, type TeacherTab } from './modules/TeacherPortalView';
import { StudentPortalView, type StudentUniTab } from './modules/StudentPortalView';
import { HorizontalBarChart, PaymentDonutChart } from './Charts';

const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'CEO ADM (Super Admin)',
  recteur: 'Recteur',
  directeur: 'Directeur',
  secretaire: 'Secrétaire',
  comptable: 'Comptable',
  enseignant: 'Enseignant',
  parent: 'Parent',
  eleve: 'Élève',
  etudiant: 'Étudiant',
};

type MainTab = 'tableau' | 'eleves' | 'notes' | 'comptabilite' | 'plus';
type PlusPanel =
  | null
  | 'salles'
  | 'emploi'
  | 'profs'
  | 'chat'
  | 'inscriptions'
  | 'reparations'
  | 'concours'
  | 'infirmerie'
  | 'examens'
  | 'honneur'
  | 'fournitures'
  | 'abonnement'
  | 'multi_ecoles';

interface WorkspaceAppProps {
  role: UserRole;
  session?: AuthSession;
  state: ScolaProState;
  onChangeRole: (role: UserRole) => void;
  onBackHome: () => void;
  onResetDemo: () => void;
  onToggleOffline: () => void;
  onSyncOfflineQueue: () => void;
  onChangeSuperAdminPassword: (oldPwd: string, newPwd: string) => boolean;
  onActivatePlan: (schoolId: string, cycle: PlanCycle) => void;
  onToggleBlockSchool: (schoolId: string) => void;
  onAddSchool: (school: Omit<School, 'id'>) => void;
  onSelectActiveSchool: (schoolId: string) => void;
  onAddStudent: (student: Omit<Student, 'id' | 'matricule'>) => void;
  onDeleteStudent: (studentId: string) => void;
  onUpdateStudent: (studentId: string, patch: Partial<Student>) => void;
  onTransferStudent: (studentId: string, targetSchoolId: string, reason: string) => void;
  onAddGrade: (entry: Omit<GradeEntry, 'id'>) => void;
  onAddAttendance: (entry: Omit<AttendanceRecord, 'id'>) => void;
  onAddHomework: (item: Omit<HomeworkItem, 'id'>) => void;
  onToggleHomeworkCheck: (homeworkId: string, studentId: string) => void;
  onAddBehavior: (entry: Omit<BehaviorNote, 'id'>) => void;
  onAddInfirmary: (entry: Omit<InfirmaryRecord, 'id'>) => void;
  onAddDetention: (entry: Omit<DetentionRecord, 'id'>) => void;
  onMarkPaymentPaid: (
    paymentId: string,
    method: MobileMoneyProvider,
    reference: string
  ) => PaymentRecord | undefined;
  onAddExtraPayment: (
    studentId: string,
    category: 'cantine' | 'bus' | 'scolarite',
    label: string,
    baseAmount: number
  ) => void;
  onUpdateTeacherAdvance: (teacherId: string, advance: number) => void;
  onSendMessage: (
    text: string,
    senderRole: 'parent' | 'enseignant',
    meta?: { threadKey?: string; studentId?: string; senderName?: string }
  ) => void;
  onApproveRegistration: (regId: string) => void;
  onAddRepair: (item: Omit<RepairItem, 'id'>) => void;
  onCycleRepairStatus: (repairId: string) => void;
  onToggleTeacherLeave: (teacherId: string) => void;
  onVoteTeacher: (teacherId: string) => void;
  onAddEvaluation: (teacherId: string, evalData: Omit<TeacherEvaluation, 'id'>) => void;
  onAddTeacherSupply: (supply: Omit<TeacherSupply, 'id'>) => void;
  onToast: (msg: string) => void;
}

function formatDateFR(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export const WorkspaceApp: React.FC<WorkspaceAppProps> = (props) => {
  const { role, session, state } = props;
  const school = state.schools.find((s) => s.id === state.activeSchoolId) || state.schools[0];

  const [tab, setTab] = useState<MainTab>('tableau');
  const [notesMode, setNotesMode] = useState<'academics' | 'discipline'>('academics');
  const [academicsSub, setAcademicsSub] = useState<AcademicsSubTab>('notes');
  const [studentsSub, setStudentsSub] = useState<StudentsSubTab>('eleves');
  const [financeMode, setFinanceMode] = useState<'finances' | 'depenses'>('finances');
  const [financesSub, setFinancesSub] = useState<FinancesSubTab>('paiements');
  const [plusPanel, setPlusPanel] = useState<PlusPanel>(null);

  const [parentTab, setParentTab] = useState<ParentTab>('enfants');
  const [secretaryTab, setSecretaryTab] = useState<SecretaryTab>('dossiers');
  const [accountantTab, setAccountantTab] = useState<AccountantTab>('paiements');
  const [teacherTab, setTeacherTab] = useState<TeacherTab>('classes');
  const [studentTab, setStudentTab] = useState<StudentUniTab>('notes');

  const [selectedChildId, setSelectedChildId] = useState<string>(
    session?.studentIds?.[0] || 's-kevin'
  );

  React.useEffect(() => {
    if (session?.studentIds?.[0]) {
      setSelectedChildId(session.studentIds[0]);
    }
  }, [session]);

  const [fontScale, setFontScale] = useState<0 | 1 | 2>(0);
  const [brightNavy, setBrightNavy] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [teamModalOpen, setTeamModalOpen] = useState(false);

  const dashboardRole: UserRole = role === 'recteur' ? 'directeur' : role;

  const fontClass =
    fontScale === 1 ? 'text-[106%]' : fontScale === 2 ? 'text-[112%]' : '';

  const pendingRegsCount = state.onlineRegistrations.filter((r) => r.status === 'En attente').length;

  const handleNavigate = (target: string) => {
    if (target.startsWith('plus:')) {
      const sub = target.slice(5) as PlusPanel;
      setTab('plus');
      setPlusPanel(sub);
      return;
    }
    if (target === 'notes:discipline' || target === 'discipline') {
      setTab('notes');
      setNotesMode('discipline');
      return;
    }
    if (target === 'notes:absences') {
      setTab('notes');
      setNotesMode('academics');
      setAcademicsSub('absences');
      return;
    }
    if (target === 'academics' || target === 'notes') {
      setTab('notes');
      setNotesMode('academics');
      return;
    }
    if (target === 'comptabilite:reparations') {
      setTab('comptabilite');
      setFinanceMode('depenses');
      return;
    }
    if (target === 'finances' || target === 'comptabilite') {
      setTab('comptabilite');
      setFinanceMode('finances');
      return;
    }
    if (target === 'communication') {
      setTab('plus');
      setPlusPanel('chat');
      return;
    }
    if (target === 'eleves' || target === 'students') {
      setTab('eleves');
      setStudentsSub('eleves');
      return;
    }
    setTab('tableau');
  };

  const renderCommView = (initialSubTab: CommSubTab) => (
    <div className="univpro-dark-module">
      <CommunicationAdminView
        role={dashboardRole}
        state={state}
        initialSubTab={initialSubTab}
        onSendMessage={props.onSendMessage}
        onApproveRegistration={props.onApproveRegistration}
        onAddRepair={props.onAddRepair}
        onCycleRepairStatus={props.onCycleRepairStatus}
        onToggleTeacherLeave={props.onToggleTeacherLeave}
        onVoteTeacher={props.onVoteTeacher}
        onAddEvaluation={props.onAddEvaluation}
        onAddTeacherSupply={props.onAddTeacherSupply}
        onExportBackup={() => exportBackupJSON(state)}
        onSyncOfflineQueue={props.onSyncOfflineQueue}
        onToast={props.onToast}
      />
    </div>
  );

  const teamAccounts: Array<{ role: UserRole; label: string; email: string }> =
    school.type === 'universite' || school.type === 'institut'
      ? [
          { role: 'recteur', label: 'Recteur', email: 'recteur@univpro.cg' },
          { role: 'secretaire', label: 'Secrétaire', email: 'secretaire@univpro.cg' },
          { role: 'comptable', label: 'Comptable', email: 'comptable@univpro.cg' },
          { role: 'enseignant', label: 'Enseignant', email: 'enseignant@univpro.cg' },
        ]
      : [
          { role: 'directeur', label: 'Directeur', email: 'directeur@univpro.cg' },
          { role: 'secretaire', label: 'Secrétaire', email: 'secretaire@univpro.cg' },
          { role: 'comptable', label: 'Comptable', email: 'comptable@univpro.cg' },
          { role: 'enseignant', label: 'Enseignant', email: 'enseignant@univpro.cg' },
        ];

  const bottomNavItems: Array<{
    id: MainTab;
    label: string;
    fullLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'tableau', label: 'Tableau', fullLabel: 'Tableau', icon: LayoutGrid },
    { id: 'eleves', label: 'Élèves', fullLabel: 'Élèves', icon: GraduationCap },
    { id: 'notes', label: 'Notes & B...', fullLabel: 'Notes & Bulletins', icon: BookOpen },
    { id: 'comptabilite', label: 'Comptabi...', fullLabel: 'Comptabilité', icon: Wallet },
    { id: 'plus', label: 'Plus', fullLabel: 'Plus', icon: Menu },
  ];

  const plusGroups: Array<{
    title: string;
    items: Array<{
      id: PlusPanel;
      label: string;
      desc: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: string;
    }>;
  }> = [
    {
      title: 'Gestion scolaire & pédagogie',
      items: [
        { id: 'salles', label: 'Salles de classe', desc: 'Capacités, occupation & réparations', icon: DoorOpen },
        { id: 'emploi', label: 'Emploi du temps', desc: 'Cours professeurs & créneaux', icon: Calendar },
        { id: 'fournitures', label: 'Fournitures scolaires', desc: 'Liste par classe & matériel', icon: ClipboardList },
        { id: 'examens', label: 'Examens BEPC / BAC', desc: 'Listes candidats & export PDF', icon: FileBadge },
        { id: 'honneur', label: 'Tableau d’Honneur', desc: 'Meilleurs élèves & moyennes', icon: Award },
        { id: 'infirmerie', label: 'Infirmerie, Retenues & Anniv.', desc: 'Santé, bonne conduite & rappels', icon: Stethoscope },
      ],
    },
    {
      title: 'Équipe, parents & inscriptions',
      items: [
        { id: 'inscriptions', label: 'Inscriptions en ligne', desc: 'Validation & alerte doublon', icon: UserCheck, badge: pendingRegsCount > 0 ? `${pendingRegsCount}` : undefined },
        { id: 'profs', label: 'Profs, Congés & Votes', desc: 'Évaluations, absences & meilleur prof', icon: Users },
        { id: 'chat', label: 'Chat, WhatsApp & Réunions', desc: 'Messages parents & rappel minerval', icon: MessageSquare },
        { id: 'concours', label: 'Concours Inter-écoles', desc: 'Défis & classements Congo', icon: Trophy },
      ],
    },
    {
      title: 'Travaux, abonnement & réseau',
      items: [
        { id: 'reparations', label: 'Travaux & Réparations', desc: 'Suivi bancs, tableaux & urgences', icon: Wrench },
        { id: 'abonnement', label: 'Fiche d’abonnement école', desc: `Actif jusqu’au ${formatDateFR(school.subscriptionEnd)}`, icon: CheckCircle2 },
        { id: 'multi_ecoles', label: 'Multi-écoles', desc: 'Basculer vers un autre établissement', icon: Building2 },
      ],
    },
  ];

  const renderPlusContent = () => {
    if (!plusPanel) {
      return (
        <div className="space-y-5">
          <div className="rounded-2xl border border-[#F5C518]/30 bg-[#0B0D12] p-4">
            <h2 className="text-lg font-extrabold text-[#F5C518]">Toutes les fonctionnalités</h2>
            <p className="mt-0.5 text-xs text-slate-300">
              {school.name} · {ROLE_LABELS[role]} · Cartes PDF, WhatsApp, salles, profs, travaux et mode hors-connexion.
            </p>
          </div>

          {plusGroups.map((group) => (
            <div key={group.title} className="space-y-2.5">
              <h3 className="px-1 text-xs font-extrabold uppercase tracking-wider text-[#F5C518]/85">
                {group.title}
              </h3>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPlusPanel(item.id)}
                      className="flex items-start gap-3 rounded-2xl border border-white/10 bg-[#0B0D12] p-4 text-left transition hover:border-[#F5C518]/50 hover:bg-[#0A1D42]"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#F5C518]/30 bg-[#081226] text-[#F5C518]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-bold text-white">{item.label}</span>
                          {item.badge && (
                            <span className="rounded-full bg-[#F5C518] px-2 py-0.5 text-[11px] font-extrabold text-[#05070B]">
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-400">{item.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Actions système rapides */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => {
                exportBackupJSON(state);
                props.onToast('Sauvegarde JSON téléchargée.');
              }}
              className="flex items-center justify-center gap-2 rounded-xl border border-[#F5C518]/35 bg-[#081226] px-3 py-3 text-xs font-bold text-[#F5C518] hover:bg-[#0A1D42]"
            >
              <Download className="h-4 w-4" /> Sauvegarde JSON
            </button>
            <button
              type="button"
              onClick={props.onToggleOffline}
              className="flex items-center justify-center gap-2 rounded-xl border border-emerald-500/35 bg-[#031B12] px-3 py-3 text-xs font-bold text-[#34D399]"
            >
              {state.offlineMode ? <WifiOff className="h-4 w-4" /> : <Wifi className="h-4 w-4" />}
              {state.offlineMode ? 'Mode Hors-ligne' : 'En ligne'}
            </button>
            <button
              type="button"
              onClick={props.onBackHome}
              className="col-span-2 flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0B0D12] px-3 py-3 text-xs font-bold text-slate-200 hover:bg-white/10 sm:col-span-1"
            >
              <LogOut className="h-4 w-4" /> Déconnexion
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setPlusPanel(null)}
          className="inline-flex items-center gap-2 rounded-xl border border-[#F5C518]/40 bg-[#0B0D12] px-3.5 py-2 text-xs font-bold text-[#F5C518] hover:bg-[#0A1D42]"
        >
          <ArrowLeft className="h-4 w-4" /> Retour au menu Plus
        </button>

        {plusPanel === 'salles' && (
          <div className="univpro-dark-module">
            <StudentsClassesView
              state={state}
              initialSubTab="salles"
              onAddStudent={props.onAddStudent}
              onDeleteStudent={props.onDeleteStudent}
              onUpdateStudent={props.onUpdateStudent}
              onTransferStudent={props.onTransferStudent}
              onToast={props.onToast}
            />
          </div>
        )}
        {plusPanel === 'examens' && (
          <div className="univpro-dark-module">
            <StudentsClassesView
              state={state}
              initialSubTab="examens"
              onAddStudent={props.onAddStudent}
              onDeleteStudent={props.onDeleteStudent}
              onUpdateStudent={props.onUpdateStudent}
              onTransferStudent={props.onTransferStudent}
              onToast={props.onToast}
            />
          </div>
        )}
        {plusPanel === 'honneur' && (
          <div className="univpro-dark-module">
            <StudentsClassesView
              state={state}
              initialSubTab="honneur"
              onAddStudent={props.onAddStudent}
              onDeleteStudent={props.onDeleteStudent}
              onUpdateStudent={props.onUpdateStudent}
              onTransferStudent={props.onTransferStudent}
              onToast={props.onToast}
            />
          </div>
        )}
        {plusPanel === 'emploi' && (
          <div className="univpro-dark-module">
            <AcademicsView
              state={state}
              initialSubTab="emploi"
              onAddGrade={props.onAddGrade}
              onAddAttendance={props.onAddAttendance}
              onAddHomework={props.onAddHomework}
              onToggleHomeworkCheck={props.onToggleHomeworkCheck}
              onToast={props.onToast}
            />
          </div>
        )}
        {plusPanel === 'fournitures' && (
          <div className="univpro-dark-module">
            <AcademicsView
              state={state}
              initialSubTab="fournitures"
              onAddGrade={props.onAddGrade}
              onAddAttendance={props.onAddAttendance}
              onAddHomework={props.onAddHomework}
              onToggleHomeworkCheck={props.onToggleHomeworkCheck}
              onToast={props.onToast}
            />
          </div>
        )}
        {plusPanel === 'infirmerie' && (
          <div className="univpro-dark-module">
            <DisciplineHealthView
              state={state}
              onAddBehavior={props.onAddBehavior}
              onAddInfirmary={props.onAddInfirmary}
              onAddDetention={props.onAddDetention}
              onToast={props.onToast}
            />
          </div>
        )}
        {plusPanel === 'chat' && renderCommView('chat')}
        {plusPanel === 'inscriptions' && renderCommView('inscriptions')}
        {plusPanel === 'reparations' && renderCommView('reparations')}
        {plusPanel === 'profs' && renderCommView('profs')}
        {plusPanel === 'concours' && renderCommView('concours')}
        {plusPanel === 'abonnement' && (
          <div className="rounded-2xl border border-emerald-500/40 bg-[#0B0D12] p-5 space-y-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-7 w-7 text-[#34D399]" />
              <div>
                <h2 className="text-lg font-extrabold text-white">{school.name}</h2>
                <p className="text-xs text-[#34D399]">
                  Abonnement actif jusqu&apos;au <strong className="text-[#F5C518]">{formatDateFR(school.subscriptionEnd)}</strong>
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-[#081226] p-3.5 text-sm">
                <p className="text-xs text-slate-400">Directeur / Responsable</p>
                <p className="mt-1 font-bold text-white">{school.directorName}</p>
                <p className="text-xs text-[#F5C518]">{school.directorPhone}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#081226] p-3.5 text-sm">
                <p className="text-xs text-slate-400">Installation (1 fois)</p>
                <p className="mt-1 font-extrabold text-[#F5C518]">{formatFCFA(school.installPrice)}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#081226] p-3.5 text-sm">
                <p className="text-xs text-slate-400">Formules d&apos;abonnement</p>
                <p className="mt-1 text-xs text-slate-200">Mensuel : <strong className="text-[#F5C518]">{formatFCFA(school.monthlyFee)}</strong></p>
                <p className="text-xs text-slate-200">Trimestriel : <strong className="text-[#F5C518]">{formatFCFA(school.quarterlyFee)}</strong></p>
                <p className="text-xs text-slate-200">Annuel : <strong className="text-[#F5C518]">{formatFCFA(school.annualFee)}</strong></p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#081226] p-3.5 text-sm">
                <p className="text-xs text-slate-400">Effectifs déclarés</p>
                <p className="mt-1 font-bold text-white">
                  {school.studentCount} élève(s) · {school.teacherCount} enseignant(s)
                </p>
                <p className="text-xs text-slate-400">{school.city} · {school.district}</p>
              </div>
            </div>
          </div>
        )}
        {plusPanel === 'multi_ecoles' && (
          <div className="space-y-3">
            <h2 className="text-base font-extrabold text-[#F5C518]">
              Établissements UnivPro — ScolaPro Congo ({state.schools.length})
            </h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {state.schools.map((s) => {
                const active = s.id === state.activeSchoolId;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      props.onSelectActiveSchool(s.id);
                      setPlusPanel(null);
                      setTab('tableau');
                      props.onToast(`Établissement actif : ${s.name}`);
                    }}
                    className={`rounded-2xl border p-4 text-left transition ${
                      active
                        ? 'border-[#F5C518] bg-[#0A1D42]'
                        : 'border-white/10 bg-[#0B0D12] hover:border-[#F5C518]/45'
                    }`}
                  >
                    <p className="text-sm font-extrabold text-white">{s.name}</p>
                    <p className="text-xs text-[#F5C518]">{s.city} · {s.type}</p>
                    <p className="mt-1 text-[11px] text-slate-400">{s.directorName}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderIsolatedHeader = (title: string, subtitle: string) => (
    <header className="no-print sticky top-0 z-30 border-b border-white/10 bg-[#07090D] px-3 py-3 sm:px-5">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <UnivProShieldLogo className="h-11 w-11 shrink-0" />
          <div className="min-w-0">
            <h1 className="truncate text-[20px] font-extrabold leading-tight text-[#FFD700] sm:text-[22px]">
              {title}
            </h1>
            <p className="truncate text-[14px] leading-snug text-slate-300">{subtitle}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFontScale((prev) => ((prev + 1) % 3) as 0 | 1 | 2)}
            className="inline-flex h-11 items-center gap-1 rounded-xl border border-[#FFD700]/45 bg-[#0C0F16] px-2.5 text-[#FFD700] transition hover:bg-[#171C28]"
            aria-label="Taille du texte"
            title="Ajuster la taille du texte"
          >
            <Search className="h-4.5 w-4.5" />
            <span className="text-[14px] font-bold">A</span>
            <span className="text-[17px] font-extrabold">A</span>
          </button>
          <button
            type="button"
            onClick={() => setBrightNavy((v) => !v)}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#FFD700]/45 bg-[#0C0F16] text-[#FFD700] transition hover:bg-[#171C28]"
            aria-label="Luminosité"
            title="Basculer le contraste bleu nuit / noir"
          >
            <Sun className="h-5.5 w-5.5" />
          </button>
          <button
            type="button"
            onClick={props.onBackHome}
            className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#FFD700]/45 bg-[#0C0F16] px-3 text-[15px] font-bold text-[#FFD700] transition hover:bg-[#171C28]"
            aria-label="Se déconnecter"
            title="Se déconnecter"
          >
            <LogOut className="h-5 w-5" />
            <span className="hidden sm:inline">Déconnexion</span>
          </button>
        </div>
      </div>
    </header>
  );

  // 1. SUPER ADMIN / CEO ADM — STRICTEMENT ABONNEMENTS UNIVPRO UNIQUEMENT
  if (role === 'super_admin') {
    return (
      <div
        className={`univpro-watermark flex min-h-screen flex-col text-slate-100 ${
          brightNavy ? 'bg-[#0A1931]' : 'bg-[#05070B]'
        } ${fontClass}`}
      >
        {renderIsolatedHeader('UnivPro — CEO ADM', 'Abonnements uniquement')}
        <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-3 pb-12 pt-4 sm:px-5">
          <SuperAdminView
            schools={state.schools}
            superAdminPassword={state.superAdminPassword}
            onChangeSuperAdminPassword={props.onChangeSuperAdminPassword}
            onActivatePlan={props.onActivatePlan}
            onToggleBlockSchool={props.onToggleBlockSchool}
            onAddSchool={props.onAddSchool}
            onToast={props.onToast}
          />
        </main>
      </div>
    );
  }

  // 2. COMPARTIMENT ÉLÈVE / ÉTUDIANT — COMME AVANT (Notes, Devoirs, Emploi du temps, Paiements)
  if (role === 'eleve' || role === 'etudiant') {
    const studentId = session?.studentId || (role === 'etudiant' ? 's-emmanuel' : 's-kevin');
    const myRecord = state.students.find((st) => st.id === studentId) || state.students[0];
    const studentSchool =
      state.schools.find((s) => s.id === myRecord.schoolId) || school;
    const isUni = studentSchool.type === 'universite' || studentSchool.type === 'institut';
    const studentNav: Array<{ id: StudentUniTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
      { id: 'notes', label: 'Notes', icon: BookOpen },
      { id: 'devoirs', label: 'Devoirs', icon: ClipboardList },
      { id: 'emploi', label: 'Emploi', icon: Calendar },
      { id: 'paiements', label: 'Paiements', icon: CreditCard },
    ];
    return (
      <div
        className={`univpro-watermark flex min-h-screen flex-col text-slate-100 ${
          brightNavy ? 'bg-[#0A1931]' : 'bg-[#05070B]'
        } ${fontClass}`}
      >
        {renderIsolatedHeader(
          studentSchool.name,
          `${isUni ? 'Espace Étudiant' : 'Espace Élève'} · ${myRecord.firstName} ${myRecord.lastName}`
        )}
        <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-3 pb-28 pt-4 sm:px-5">
          <StudentPortalView
            tab={studentTab}
            state={state}
            studentId={myRecord.id}
            onMarkPaymentPaid={props.onMarkPaymentPaid}
            onToast={props.onToast}
          />
        </main>
        <nav className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0A0B0E]/95 backdrop-blur-md">
          <div className="mx-auto grid max-w-5xl grid-cols-4 items-center py-2">
            {studentNav.map((item) => {
              const Icon = item.icon;
              const active = studentTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setStudentTab(item.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`flex min-w-0 flex-col items-center justify-center gap-1 px-1 py-1 transition ${
                    active ? 'text-[#FFD700]' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="h-6 w-6 shrink-0" />
                  <span className={`max-w-full truncate text-[14px] leading-tight sm:text-[14px] ${active ? 'font-extrabold text-[#FFD700]' : 'font-semibold'}`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    );
  }

  // 3. PARENT — STRICTEMENT SES PROPRES ENFANTS UNIQUEMENT
  if (role === 'parent') {
    const parentNav: Array<{ id: ParentTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
      { id: 'enfants', label: 'Mes Enfants', icon: Users },
      { id: 'notes', label: 'Notes', icon: BookOpen },
      { id: 'paiements', label: 'Paiements', icon: CreditCard },
      { id: 'devoirs', label: 'Devoirs', icon: ClipboardList },
      { id: 'chat', label: 'Chat', icon: MessageSquare },
    ];
    const isSingleChild = Boolean(session?.studentIds && session.studentIds.length === 1);
    const parentSubtitle = isSingleChild
      ? 'ESPACE PARENT · MON ENFANT'
      : 'ESPACE PARENT · MES ENFANTS UNIQUEMENT';

    return (
      <div
        className={`univpro-watermark flex min-h-screen flex-col text-slate-100 ${
          brightNavy ? 'bg-[#0A1931]' : 'bg-[#05070B]'
        } ${fontClass}`}
      >
        {renderIsolatedHeader(school.name, parentSubtitle)}
        <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-3 pb-28 pt-4 sm:px-5">
          <ParentPortalView
            tab={parentTab}
            state={state}
            selectedChildId={selectedChildId}
            allowedStudentIds={session?.studentIds}
            familyKey={session?.familyKey || (isSingleChild ? undefined : 'fam-moukala')}
            parentName={session?.displayName || 'M. Roger Moukala'}
            onSelectChild={setSelectedChildId}
            onMarkPaymentPaid={props.onMarkPaymentPaid}
            onSendMessage={props.onSendMessage}
            onToast={props.onToast}
          />
        </main>
        <nav className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0A0B0E]/95 backdrop-blur-md">
          <div className="mx-auto grid max-w-5xl grid-cols-5 items-center py-2">
            {parentNav.map((item) => {
              const Icon = item.icon;
              const active = parentTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setParentTab(item.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`flex min-w-0 flex-col items-center justify-center gap-1 px-1 py-1 transition ${
                    active ? 'text-[#FFD700]' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="h-6 w-6 shrink-0" />
                  <span className={`max-w-full truncate text-[14px] leading-tight sm:text-[14px] ${active ? 'font-extrabold text-[#FFD700]' : 'font-semibold'}`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    );
  }

  // 4. SECRÉTAIRE — STRICTEMENT INSCRIPTIONS, DOSSIERS, EXAMENS & TROMBINOSCOPE
  if (role === 'secretaire') {
    const secretaryNav: Array<{ id: SecretaryTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
      { id: 'dossiers', label: 'Dossiers', icon: Users },
      { id: 'inscriptions', label: 'Inscriptions', icon: UserCheck },
      { id: 'examens', label: 'Examens', icon: FileBadge },
      { id: 'trombi', label: 'Photos', icon: GraduationCap },
    ];
    return (
      <div
        className={`univpro-watermark flex min-h-screen flex-col text-slate-100 ${
          brightNavy ? 'bg-[#0A1931]' : 'bg-[#05070B]'
        } ${fontClass}`}
      >
        {renderIsolatedHeader(school.name, 'Espace Secrétaire')}
        <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-3 pb-28 pt-4 sm:px-5">
          <SecretaryPortalView
            tab={secretaryTab}
            state={state}
            onApproveRegistration={props.onApproveRegistration}
            onUpdateStudent={props.onUpdateStudent}
            onTransferStudent={props.onTransferStudent}
            onToast={props.onToast}
          />
        </main>
        <nav className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0A0B0E]/95 backdrop-blur-md">
          <div className="mx-auto grid max-w-5xl grid-cols-4 items-center py-2">
            {secretaryNav.map((item) => {
              const Icon = item.icon;
              const active = secretaryTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSecretaryTab(item.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`flex min-w-0 flex-col items-center justify-center gap-1 px-1 py-1 transition ${
                    active ? 'text-[#FFD700]' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="h-6 w-6 shrink-0" />
                  <span className={`max-w-full truncate text-[14px] leading-tight sm:text-[14px] ${active ? 'font-extrabold text-[#FFD700]' : 'font-semibold'}`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    );
  }

  // 5. COMPTABLE — STRICTEMENT FINANCES, CANTINE/BUS, SALAIRES & STATS
  if (role === 'comptable') {
    const accountantNav: Array<{ id: AccountantTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
      { id: 'paiements', label: 'Paiements', icon: CreditCard },
      { id: 'cantine_bus', label: 'Cantine/Bus', icon: Wallet },
      { id: 'salaires', label: 'Salaires', icon: Users },
      { id: 'stats', label: 'Stats', icon: TrendingUp },
    ];
    return (
      <div
        className={`univpro-watermark flex min-h-screen flex-col text-slate-100 ${
          brightNavy ? 'bg-[#0A1931]' : 'bg-[#05070B]'
        } ${fontClass}`}
      >
        {renderIsolatedHeader(school.name, 'Espace Comptable')}
        <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-3 pb-28 pt-4 sm:px-5">
          <AccountantPortalView
            tab={accountantTab}
            state={state}
            onMarkPaymentPaid={props.onMarkPaymentPaid}
            onAddExtraPayment={props.onAddExtraPayment}
            onUpdateTeacherAdvance={props.onUpdateTeacherAdvance}
            onToast={props.onToast}
          />
        </main>
        <nav className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0A0B0E]/95 backdrop-blur-md">
          <div className="mx-auto grid max-w-5xl grid-cols-4 items-center py-2">
            {accountantNav.map((item) => {
              const Icon = item.icon;
              const active = accountantTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setAccountantTab(item.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`flex min-w-0 flex-col items-center justify-center gap-1 px-1 py-1 transition ${
                    active ? 'text-[#FFD700]' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="h-6 w-6 shrink-0" />
                  <span className={`max-w-full truncate text-[14px] leading-tight sm:text-[14px] ${active ? 'font-extrabold text-[#FFD700]' : 'font-semibold'}`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    );
  }

  // 6. ENSEIGNANT — STRICTEMENT SES CLASSES, SES NOTES, SES DEVOIRS, SON EMPLOI & SON PROFIL
  if (role === 'enseignant') {
    const teacherNav: Array<{ id: TeacherTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
      { id: 'classes', label: 'Classes', icon: Users },
      { id: 'notes', label: 'Notes', icon: BookOpen },
      { id: 'devoirs', label: 'Devoirs', icon: ClipboardList },
      { id: 'emploi', label: 'Emploi', icon: Calendar },
      { id: 'profil', label: 'Profil', icon: MessageSquare },
    ];
    return (
      <div
        className={`univpro-watermark flex min-h-screen flex-col text-slate-100 ${
          brightNavy ? 'bg-[#0A1931]' : 'bg-[#05070B]'
        } ${fontClass}`}
      >
        {renderIsolatedHeader(school.name, 'Espace Professeur · Mes classes')}
        <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-3 pb-28 pt-4 sm:px-5">
          <TeacherPortalView
            tab={teacherTab}
            state={state}
            teacherId={session?.teacherId || 't-paul'}
            onAddGrade={props.onAddGrade}
            onAddAttendance={props.onAddAttendance}
            onAddHomework={props.onAddHomework}
            onToggleHomeworkCheck={props.onToggleHomeworkCheck}
            onToggleTeacherLeave={props.onToggleTeacherLeave}
            onSendMessage={props.onSendMessage}
            onToast={props.onToast}
          />
        </main>
        <nav className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0A0B0E]/95 backdrop-blur-md">
          <div className="mx-auto grid max-w-5xl grid-cols-5 items-center py-2">
            {teacherNav.map((item) => {
              const Icon = item.icon;
              const active = teacherTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTeacherTab(item.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`flex min-w-0 flex-col items-center justify-center gap-1 px-1 py-1 transition ${
                    active ? 'text-[#FFD700]' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="h-6 w-6 shrink-0" />
                  <span className={`max-w-full truncate text-[14px] leading-tight sm:text-[14px] ${active ? 'font-extrabold text-[#FFD700]' : 'font-semibold'}`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    );
  }


  // 8. DIRECTEUR / RECTEUR — SEUL RÔLE QUI VOIT TOUT DANS SON ÉTABLISSEMENT
  return (
    <div
      className={`univpro-watermark flex min-h-screen flex-col text-slate-100 ${
        brightNavy ? 'bg-[#0A1931]' : 'bg-[#05070B]'
      } ${fontClass}`}
    >
      {/* Barre supérieure noire EXACTEMENT comme la capture Directeur */}
      <header className="no-print sticky top-0 z-30 border-b border-white/10 bg-[#07090D] px-3 py-3 sm:px-5">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <UnivProShieldLogo className="h-11 w-11 shrink-0" />
            <div className="min-w-0">
              <h1 className="truncate text-[20px] font-extrabold leading-tight text-[#FFD700] sm:text-[22px]">
                {school.name}
              </h1>
              <p className="truncate text-[14px] leading-snug text-slate-300">
                {school.directorName} · {ROLE_LABELS[role]}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Bouton zoom police [🔍 A A] */}
            <button
              type="button"
              onClick={() => setFontScale((prev) => ((prev + 1) % 3) as 0 | 1 | 2)}
              className="inline-flex h-11 items-center gap-1 rounded-xl border border-[#FFD700]/45 bg-[#0C0F16] px-2.5 text-[#FFD700] transition hover:bg-[#171C28]"
              aria-label="Taille du texte"
              title="Ajuster la taille du texte"
            >
              <Search className="h-4.5 w-4.5" />
              <span className="text-[14px] font-bold">A</span>
              <span className="text-[17px] font-extrabold">A</span>
            </button>

            {/* Bouton contraste [☀️] */}
            <button
              type="button"
              onClick={() => setBrightNavy((v) => !v)}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#FFD700]/45 bg-[#0C0F16] text-[#FFD700] transition hover:bg-[#171C28]"
              aria-label="Luminosité"
              title="Basculer le contraste bleu nuit / noir"
            >
              <Sun className="h-5.5 w-5.5" />
            </button>

            {/* Bouton paramètres [⚙️] */}
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#FFD700]/45 bg-[#0C0F16] text-[#FFD700] transition hover:bg-[#171C28]"
              aria-label="Paramètres"
              title="Paramètres et établissement"
            >
              <Settings className="h-5.5 w-5.5" />
            </button>

            {/* Bouton Déconnexion [➡️] */}
            <button
              type="button"
              onClick={props.onBackHome}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#FFD700]/45 bg-[#0C0F16] text-[#FFD700] transition hover:bg-[#171C28]"
              aria-label="Se déconnecter"
              title="Se déconnecter"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Corps principal */}
      <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-3 pb-28 pt-4 sm:px-5">
        {state.offlineMode && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-950/60 px-4 py-2.5 text-xs font-semibold text-amber-200">
            <span>
              Mode hors-connexion actif ({state.offlineQueue.length} action(s) en attente).
            </span>
            <button
              type="button"
              onClick={props.onSyncOfflineQueue}
              className="rounded-md bg-[#F5C518] px-2.5 py-1 text-[11px] font-extrabold text-[#05070B]"
            >
              Synchroniser
            </button>
          </div>
        )}

        {/* Onglet 1 : TABLEAU */}
        {tab === 'tableau' && (
          <div className="space-y-4">
            <DashboardView
              role={dashboardRole}
              state={state}
              selectedChildId={selectedChildId}
              onSelectChild={setSelectedChildId}
              onNavigate={handleNavigate}
              onToggleTeacherLeave={props.onToggleTeacherLeave}
              onOpenTeamModal={() => setTeamModalOpen(true)}
            />
          </div>
        )}

        {/* Onglet 2 : ÉLÈVES / ÉTUDIANTS */}
        {tab === 'eleves' && (
          <div className="univpro-dark-module">
            <StudentsClassesView
              state={state}
              initialSubTab={studentsSub}
              onAddStudent={props.onAddStudent}
              onDeleteStudent={props.onDeleteStudent}
              onUpdateStudent={props.onUpdateStudent}
              onTransferStudent={props.onTransferStudent}
              onToast={props.onToast}
            />
          </div>
        )}

        {/* Onglet 3 : NOTES & BULLETINS (+ Discipline, Retenue, Bonne Conduite & Anniversaires) */}
        {tab === 'notes' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setNotesMode('academics')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                  notesMode === 'academics'
                    ? 'bg-[#F5C518] text-[#05070B]'
                    : 'border border-[#F5C518]/30 bg-[#0B0D12] text-slate-200 hover:text-[#F5C518]'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" /> Notes, Bulletins, Devoirs &amp; Emploi
              </button>
              <button
                type="button"
                onClick={() => setNotesMode('discipline')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                  notesMode === 'discipline'
                    ? 'bg-[#F5C518] text-[#05070B]'
                    : 'border border-[#F5C518]/30 bg-[#0B0D12] text-slate-200 hover:text-[#F5C518]'
                }`}
              >
                <Stethoscope className="h-3.5 w-3.5" /> Discipline, Retenues &amp; Anniversaires
              </button>
            </div>

            <div className="univpro-dark-module">
              {notesMode === 'academics' ? (
                <AcademicsView
                  state={state}
                  initialSubTab={academicsSub}
                  onAddGrade={props.onAddGrade}
                  onAddAttendance={props.onAddAttendance}
                  onAddHomework={props.onAddHomework}
                  onToggleHomeworkCheck={props.onToggleHomeworkCheck}
                  onToast={props.onToast}
                />
              ) : (
                <DisciplineHealthView
                  state={state}
                  onAddBehavior={props.onAddBehavior}
                  onAddInfirmary={props.onAddInfirmary}
                  onAddDetention={props.onAddDetention}
                  onToast={props.onToast}
                />
              )}
            </div>
          </div>
        )}

        {/* Onglet 4 : COMPTABILITÉ (+ Dépenses / Travaux / Livres profs & Graphiques) */}
        {tab === 'comptabilite' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setFinanceMode('finances');
                  setFinancesSub('paiements');
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                  financeMode === 'finances'
                    ? 'bg-[#F5C518] text-[#05070B]'
                    : 'border border-[#F5C518]/30 bg-[#0B0D12] text-slate-200 hover:text-[#F5C518]'
                }`}
              >
                <CreditCard className="h-3.5 w-3.5" /> Recettes, Mobile Money &amp; Salaires
              </button>
              <button
                type="button"
                onClick={() => setFinanceMode('depenses')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                  financeMode === 'depenses'
                    ? 'bg-[#F5C518] text-[#05070B]'
                    : 'border border-[#F5C518]/30 bg-[#0B0D12] text-slate-200 hover:text-[#F5C518]'
                }`}
              >
                <Wrench className="h-3.5 w-3.5" /> Dépenses, Travaux &amp; Graphiques
              </button>
            </div>

            {financeMode === 'finances' ? (
              <div className="univpro-dark-module">
                <FinancesView
                  state={state}
                  initialSubTab={financesSub}
                  onMarkPaymentPaid={props.onMarkPaymentPaid}
                  onAddExtraPayment={props.onAddExtraPayment}
                  onUpdateTeacherAdvance={props.onUpdateTeacherAdvance}
                  onToast={props.onToast}
                />
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 univpro-dark-module">
                  <PaymentDonutChart
                    paid={50}
                    unpaid={10}
                    title="Répartition paiements (50 payés / 10 impayés)"
                  />
                  <HorizontalBarChart
                    title="Dépenses travaux & fonctionnement"
                    subtitle="Suivi en FCFA"
                    items={state.repairs.slice(0, 4).map((r) => ({
                      label: r.title.slice(0, 14),
                      value: Math.max(1, Math.round(r.estimatedCost / 10000)),
                      highlight: r.urgency === 'Urgent',
                    }))}
                  />
                </div>
                {renderCommView('reparations')}
              </div>
            )}
          </div>
        )}

        {/* Onglet 5 : PLUS (Toutes les autres fonctionnalités) */}
        {tab === 'plus' && renderPlusContent()}
      </main>

      {/* BARRE INFÉRIEURE NOIRE FIXE — LES 5 RUBRIQUES EXACTES TOUJOURS VISIBLES */}
      <nav
        className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0A0B0E]/95 backdrop-blur-md"
        aria-label="Navigation principale Directeur"
      >
        <div className="mx-auto grid max-w-5xl grid-cols-5 items-center py-2">
          {bottomNavItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  if (item.id === 'plus') setPlusPanel(null);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                title={item.fullLabel}
                className={`flex min-w-0 flex-col items-center justify-center gap-1 px-1 py-1 transition ${
                  active ? 'text-[#FFD700]' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Icon className="h-6 w-6 shrink-0" />
                <span
                  className={`max-w-full truncate text-[14px] leading-tight sm:text-[14px] ${
                    active ? 'font-extrabold text-[#FFD700]' : 'font-semibold text-slate-300'
                  }`}
                >
                  <span className="sm:hidden">{item.label}</span>
                  <span className="hidden sm:inline">{item.fullLabel}</span>
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modale Comptes Équipe */}
      {teamModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#F5C518]/45 bg-[#0B0D12] p-5 text-white shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-[#F5C518]">Comptes Équipe</h2>
                <p className="text-xs text-slate-400">
                  {school.name} · Bascule rapide ou copie des identifiants (1234)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTeamModalOpen(false)}
                className="rounded-lg p-1 text-[#F5C518] hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-2.5">
              {teamAccounts.map((acc) => (
                <div
                  key={acc.role}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#081226] p-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white">{acc.label}</p>
                    <p className="truncate text-xs text-slate-400">{acc.email} · 1234</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(acc.email).catch(() => {});
                        props.onToast(`E-mail copié : ${acc.email}`);
                      }}
                      className="rounded-lg border border-white/15 p-2 text-slate-300 hover:text-[#F5C518]"
                      title="Copier e-mail"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        props.onChangeRole(acc.role);
                        setTeamModalOpen(false);
                        props.onToast(`Espace ${acc.label} ouvert.`);
                      }}
                      className="rounded-lg bg-[#F5C518] px-3 py-1.5 text-xs font-extrabold text-[#05070B]"
                    >
                      Ouvrir
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modale Paramètres [⚙️] */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-[#F5C518]/45 bg-[#0B0D12] p-5 text-white shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#F5C518]">Paramètres</h2>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="rounded-lg p-1 text-[#F5C518] hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">Établissement actif</label>
              <select
                value={state.activeSchoolId}
                onChange={(e) => {
                  props.onSelectActiveSchool(e.target.value);
                  setSettingsOpen(false);
                }}
                className="w-full rounded-xl border border-[#F5C518]/35 bg-[#081226] px-3 py-2.5 text-sm font-bold text-[#F5C518]"
              >
                {state.schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.city})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={props.onToggleOffline}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/35 bg-[#031B12] py-2.5 text-xs font-bold text-[#34D399]"
              >
                {state.offlineMode ? <WifiOff className="h-4 w-4" /> : <Wifi className="h-4 w-4" />}
                {state.offlineMode ? 'Hors-ligne' : 'En ligne'}
              </button>
              <button
                type="button"
                onClick={() => {
                  exportBackupJSON(state);
                  props.onToast('Sauvegarde JSON exportée.');
                }}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[#F5C518]/35 bg-[#081226] py-2.5 text-xs font-bold text-[#F5C518]"
              >
                <Download className="h-4 w-4" /> Sauvegarde
              </button>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  props.onBackHome();
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#F5C518] py-2.5 text-xs font-extrabold text-[#05070B]"
              >
                <LogOut className="h-4 w-4" /> Se déconnecter
              </button>
              <button
                type="button"
                onClick={() => {
                  props.onResetDemo();
                  setSettingsOpen(false);
                }}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-bold text-slate-300 hover:bg-white/10"
                title="Réinitialiser la démo"
              >
                <RotateCcw className="h-4 w-4" /> Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, {useEffect, useState} from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  Crown,
  Eye,
  GraduationCap,
  LayoutDashboard,
  Lock,
  LogOut,
  Moon,
  Settings,
  Sun,
  Wallet,
} from 'lucide-react';
import {CountryAppBar} from '../components/CountryAppBar';
import {FontSizeButtonRDC} from './components/FontSizeButtonRDC';
import {FinancesViewRDC} from './components/FinancesViewRDC';
import {GradesExamsViewRDC} from './components/GradesExamsViewRDC';
import {LoginViewRDC} from './components/LoginViewRDC';
import {ScolaRDCLogo} from './components/ScolaRDCLogo';
import {SettingsViewRDC} from './components/SettingsViewRDC';
import {StudentsViewRDC} from './components/StudentsViewRDC';
import {SubscriptionsViewRDC} from './components/SubscriptionsViewRDC';
import {
  formatDateFR,
  formatDual,
  getQuarterRemainingUSD,
  getQuarterStatus,
  usdToCdf,
} from './currency';
import {
  SCOLARDC_THEME_KEY,
  getRDCSubscriptionAccess,
  loadRDCDatabase,
  loadRDCSessionUserId,
  loadRDCUserFontSize,
  saveRDCDatabase,
  saveRDCSessionUserId,
  saveRDCUserFontSize,
} from './storage';
import type {
  RDCAppDatabase,
  RDCFontSize,
  RDCGradeEntry,
  RDCRole,
  RDCSchool,
  RDCStudent,
  RDCSubscription,
  RDCTab,
  RDCTransaction,
  RDCUserAccount,
} from './types';

const FONT_PX_MAP: Record<RDCFontSize, string> = {
  petit: '14px',
  normal: '16px',
  grand: '18px',
  tres_grand: '20px',
};

function getRoleTitle(role: RDCRole, school?: RDCSchool): string {
  switch (role) {
    case 'super_admin':
      return 'Pasteur Josué · Super Admin';
    case 'direction':
      return school?.kind === 'institut' ? 'Recteur' : 'Directeur';
    case 'secretaire':
      return 'Secrétaire';
    case 'comptable':
      return 'Comptable';
    case 'enseignant':
      return 'Enseignant';
    case 'etudiant':
      return 'Étudiant';
  }
}

export default function ScolaRDCApp() {
  const [db, setDb] = useState<RDCAppDatabase>(() => loadRDCDatabase());
  const [userId, setUserId] = useState<string | null>(() => loadRDCSessionUserId());
  const [tab, setTab] = useState<RDCTab>('dashboard');
  const [allowReadOnly, setAllowReadOnly] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SCOLARDC_THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });
  const [fontSize, setFontSizeState] = useState<RDCFontSize>(() =>
    loadRDCUserFontSize(loadRDCSessionUserId())
  );

  useEffect(() => {
    document.title = 'ScolaRDC — Gestion Scolaire & Universitaire RDC';
  }, []);

  useEffect(() => {
    saveRDCDatabase(db);
  }, [db]);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(SCOLARDC_THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    document.documentElement.style.fontSize = FONT_PX_MAP[fontSize];
    return () => {
      document.documentElement.style.fontSize = '';
    };
  }, [fontSize]);

  const currentUser = db.users.find((u) => u.id === userId);

  const handleSetFontSize = (next: RDCFontSize) => {
    setFontSizeState(next);
    saveRDCUserFontSize(userId, next);
  };

  const handleLogin = (user: RDCUserAccount) => {
    setUserId(user.id);
    saveRDCSessionUserId(user.id);
    setFontSizeState(loadRDCUserFontSize(user.id));
    setAllowReadOnly(false);
    setTab(user.role === 'super_admin' ? 'subscriptions' : 'dashboard');
  };

  const handleLogout = () => {
    setUserId(null);
    saveRDCSessionUserId(null);
    setAllowReadOnly(false);
    setTab('dashboard');
  };

  if (!currentUser) {
    return <LoginViewRDC db={db} onLogin={handleLogin} />;
  }

  const school =
    db.schools.find((s) => s.id === currentUser.schoolId) ?? db.schools[0];
  const sub =
    currentUser.role !== 'super_admin'
      ? db.subscriptions.find((s) => s.schoolId === school.id)
      : undefined;
  const subAccess = getRDCSubscriptionAccess(sub);
  const isBlockedReadOnly =
    currentUser.role !== 'super_admin' && subAccess.isBlocked;

  if (isBlockedReadOnly && !allowReadOnly) {
    return (
      <div className="min-h-screen bg-[#F3F5F4] dark:bg-slate-950 flex flex-col">
        <CountryAppBar activeApp="scolardc" />
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border-2 border-red-500 shadow-2xl overflow-hidden">
            <div className="bg-[#0B6B4A] px-6 py-5 border-b-4 border-[#F2B705] flex items-center gap-3">
              <ScolaRDCLogo size="sm" />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-[#F2B705]">ScolaRDC · {school.shortName}</div>
                <h2 className="text-base font-bold text-white">Établissement bloqué</h2>
              </div>
              <div className="w-10 h-10 rounded-xl bg-red-600/25 border border-red-300/60 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5 text-red-200" />
              </div>
            </div>
            <div className="p-6 text-center space-y-4">
              <p className="text-base font-bold text-red-700 dark:text-red-400">
                Votre période d'essai est terminée. Contactez le Pasteur Josué.
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                L'ajout d'élèves, la saisie des notes et l'encaissement des paiements sont
                suspendus. Vous pouvez consulter vos données en lecture seule jusqu'à activation.
              </p>
              <div className="flex flex-col gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setAllowReadOnly(true)}
                  className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] rounded-xl bg-[#0B6B4A] hover:bg-[#085038] text-white font-bold text-sm cursor-pointer shadow-sm"
                >
                  <Eye className="w-4 h-4 text-[#F2B705]" />
                  <span>Consulter mes données (lecture seule)</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full min-h-[44px] rounded-xl bg-[#F2B705] hover:bg-[#d9a304] text-[#073B2A] text-sm font-bold cursor-pointer shadow-sm"
                >
                  Se déconnecter
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Mutations (strictement protégées en mode Bloqué)
  const handleUpdateExchangeRate = (nextRate: number) => {
    setDb((prev) => ({
      ...prev,
      exchangeRate: nextRate,
      schools: prev.schools.map((sch) => ({
        ...sch,
        registrationFeeCDF: usdToCdf(sch.registrationFeeUSD, nextRate),
      })),
    }));
  };

  const handleUpdateSubscription = (nextSub: RDCSubscription) => {
    setDb((prev) => ({
      ...prev,
      subscriptions: prev.subscriptions.map((s) => (s.id === nextSub.id ? nextSub : s)),
      schools: nextSub.schoolId
        ? prev.schools.map((sch) =>
            sch.id === nextSub.schoolId
              ? {
                  ...sch,
                  installFeePaid: nextSub.installFeePaid,
                  installFeeAmountUSD: nextSub.installFeeAmountUSD,
                }
              : sch
          )
        : prev.schools,
    }));
  };

  const handleAddSubscription = (newSub: RDCSubscription) => {
    setDb((prev) => ({
      ...prev,
      subscriptions: [newSub, ...prev.subscriptions],
    }));
  };

  const handleSaveStudent = (student: RDCStudent) => {
    if (isBlockedReadOnly) return;
    setDb((prev) => {
      const exists = prev.students.some((s) => s.id === student.id);
      return {
        ...prev,
        students: exists
          ? prev.students.map((s) => (s.id === student.id ? student : s))
          : [student, ...prev.students],
      };
    });
  };

  const handleDeleteStudent = (studentId: string) => {
    if (isBlockedReadOnly) return;
    setDb((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== studentId),
    }));
  };

  const handleSaveStudentAccount = (
    student: RDCStudent,
    identifier: string,
    password: string
  ) => {
    if (isBlockedReadOnly) return;
    setDb((prev) => {
      const existing = prev.users.find(
        (u) => u.role === 'etudiant' && u.linkedStudentId === student.id
      );
      if (existing) {
        return {
          ...prev,
          users: prev.users.map((u) =>
            u.id === existing.id ? {...u, identifier, password} : u
          ),
        };
      }
      return {
        ...prev,
        users: [
          ...prev.users,
          {
            id: `rdc-u-etu-${Date.now()}`,
            schoolId: student.schoolId,
            role: 'etudiant',
            fullName: `${student.firstName} ${student.lastName}`,
            identifier,
            password,
            linkedStudentId: student.id,
            blocked: false,
          },
        ],
      };
    });
  };

  const handleToggleBlockStudentAccount = (uid: string) => {
    if (isBlockedReadOnly) return;
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === uid ? {...u, blocked: !u.blocked} : u
      ),
    }));
  };

  const handleAddPayment = (tx: RDCTransaction, studentUpdate?: RDCStudent) => {
    if (isBlockedReadOnly) return;
    setDb((prev) => ({
      ...prev,
      transactions: [tx, ...prev.transactions],
      students: studentUpdate
        ? prev.students.map((s) => (s.id === studentUpdate.id ? studentUpdate : s))
        : prev.students,
    }));
  };

  const handleSaveGrade = (entry: RDCGradeEntry) => {
    if (isBlockedReadOnly) return;
    setDb((prev) => {
      const idx = prev.grades.findIndex(
        (g) =>
          g.studentId === entry.studentId &&
          g.subjectId === entry.subjectId &&
          g.period === entry.period
      );
      return {
        ...prev,
        grades:
          idx >= 0
            ? prev.grades.map((g, i) => (i === idx ? entry : g))
            : [...prev.grades, entry],
      };
    });
  };

  const handleSaveSchool = (updated: RDCSchool) => {
    if (isBlockedReadOnly) return;
    setDb((prev) => ({
      ...prev,
      schools: prev.schools.map((s) => (s.id === updated.id ? updated : s)),
    }));
  };

  // Navigation filtrée par rôle
  const navItems: {id: RDCTab; label: string; icon: React.ComponentType<{className?: string}>}[] =
    currentUser.role === 'super_admin'
      ? [{id: 'subscriptions', label: 'Abonnements & Taux', icon: Crown}]
      : currentUser.role === 'secretaire'
      ? [
          {id: 'dashboard', label: 'Tableau', icon: LayoutDashboard},
          {id: 'students', label: school.kind === 'institut' ? 'Étudiants' : 'Élèves', icon: GraduationCap},
        ]
      : currentUser.role === 'comptable'
      ? [
          {id: 'dashboard', label: 'Tableau', icon: LayoutDashboard},
          {id: 'finances', label: 'Comptabilité USD/CDF', icon: Wallet},
        ]
      : currentUser.role === 'enseignant'
      ? [
          {id: 'dashboard', label: 'Tableau', icon: LayoutDashboard},
          {id: 'grades', label: 'Notes & Examens', icon: BookOpen},
        ]
      : currentUser.role === 'etudiant'
      ? [
          {id: 'dashboard', label: 'Tableau', icon: LayoutDashboard},
          {id: 'students', label: 'Mon Profil', icon: GraduationCap},
          {id: 'finances', label: 'Mes Paiements', icon: Wallet},
          {id: 'grades', label: 'Mes Notes', icon: BookOpen},
        ]
      : [
          {id: 'dashboard', label: 'Tableau', icon: LayoutDashboard},
          {id: 'students', label: school.kind === 'institut' ? 'Étudiants' : 'Élèves', icon: GraduationCap},
          {id: 'finances', label: 'Comptabilité', icon: Wallet},
          {id: 'grades', label: 'Examens & Notes', icon: BookOpen},
          {id: 'settings', label: 'Paramètres RDC', icon: Settings},
        ];

  const effectiveTab: RDCTab =
    currentUser.role === 'super_admin'
      ? 'subscriptions'
      : navItems.some((i) => i.id === tab)
      ? tab
      : 'dashboard';

  // KPIs tableau de bord
  const schoolStudents = db.students.filter((s) => s.schoolId === school.id);
  const lateQuarters = schoolStudents.flatMap((s) =>
    s.quarterFees.filter((q) => getQuarterStatus(q) === 'Retard')
  );
  const totalUnpaidUSD = schoolStudents
    .flatMap((s) => s.quarterFees)
    .reduce((acc, q) => acc + getQuarterRemainingUSD(q), 0);
  const totalPaidUSD = db.transactions
    .filter((t) => t.schoolId === school.id && t.type === 'recette')
    .reduce((acc, t) => acc + t.amountUSD, 0);

  return (
    <div className="min-h-screen bg-[#F3F5F4] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Sidebar Desktop - Vert Émeraude Foncé */}
      <aside className="hidden lg:flex lg:flex-col lg:w-72 lg:fixed lg:inset-y-0 bg-[#0B6B4A] text-white border-r border-[#085038] shadow-xl z-30">
        <div className="px-5 py-5 border-b border-white/15 flex items-center gap-3">
          <ScolaRDCLogo size="sm" />
          <div className="min-w-0">
            <div className="font-display font-bold text-lg leading-none text-white">
              Scola<span className="text-[#F2B705]">RDC</span>
            </div>
            <div className="text-xs text-emerald-100 truncate mt-1">
              {getRoleTitle(currentUser.role, school)}
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = effectiveTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-3 min-h-[46px] px-3.5 rounded-xl text-sm font-bold cursor-pointer transition-all ${
                  active
                    ? 'bg-[#F2B705] text-[#073B2A] shadow-md'
                    : 'text-emerald-50 hover:bg-white/12 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/15 space-y-2 text-xs">
          <div className="px-3.5 py-2.5 rounded-xl bg-white/10 text-emerald-50 tabular-nums border border-white/10">
            1 USD = <strong className="text-[#F2B705]">{db.exchangeRate.toLocaleString('fr-FR')} CDF</strong>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 min-h-[42px] px-3.5 rounded-xl text-amber-100 hover:bg-red-500/25 hover:text-white font-semibold cursor-pointer transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 lg:pl-72 flex flex-col min-h-screen">
        {/* Barre de bascule des 2 applications Congo / RDC */}
        <CountryAppBar activeApp="scolardc" />

        {/* Barre du haut ScolaRDC - Vert émeraude foncé avec logo ScolaRDC en blanc */}
        <header className="sticky top-0 z-20 min-h-16 py-2.5 bg-[#0B6B4A] text-white border-b-4 border-[#F2B705] shadow-md px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <ScolaRDCLogo size="xs" className="lg:hidden" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="hidden sm:inline-block text-xs font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/15 text-white shrink-0">
                  ScolaRDC
                </span>
                <div className="text-base font-bold text-white truncate">
                  {currentUser.role === 'super_admin' ? 'Pasteur Josué · ScolaRDC' : school.shortName}
                </div>
              </div>
              <div className="text-xs text-emerald-100 truncate">
                {currentUser.fullName} · {getRoleTitle(currentUser.role, school)}
              </div>
            </div>
            <FontSizeButtonRDC fontSize={fontSize} onChange={handleSetFontSize} />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden md:inline-block px-3 py-1.5 rounded-xl bg-white/15 border border-white/20 text-white text-xs font-bold tabular-nums">
              1 $ = <strong className="text-[#F2B705]">{db.exchangeRate.toLocaleString('fr-FR')} CDF</strong>
            </span>
            <button
              type="button"
              onClick={() => setIsDark((v) => !v)}
              aria-label="Basculer le thème"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-white/25 bg-white/15 hover:bg-white/25 text-white cursor-pointer transition-colors shadow-sm"
            >
              {isDark ? <Sun className="w-4 h-4 text-[#F2B705]" /> : <Moon className="w-4 h-4 text-white" />}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-white/25 bg-red-500/25 hover:bg-red-500/40 text-white cursor-pointer"
              aria-label="Déconnexion"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 pb-24 lg:pb-10 space-y-5">
          {/* Bandeau permanent d'abonnement / essai 14j */}
          {currentUser.role !== 'super_admin' && sub && (
            <div>
              {isBlockedReadOnly ? (
                <div className="rounded-2xl bg-red-600 text-white px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm font-bold">
                  <span className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 shrink-0" />
                    Votre période d'essai est terminée. Contactez le Pasteur Josué. (Lecture seule)
                  </span>
                  <button
                    type="button"
                    onClick={() => setAllowReadOnly(false)}
                    className="px-3 py-1 rounded-lg bg-white text-red-700 text-xs font-bold cursor-pointer shrink-0"
                  >
                    Voir l'avis
                  </button>
                </div>
              ) : subAccess.isTrialEndingSoon ? (
                <div className="rounded-2xl bg-red-600 text-white px-4 py-3.5 flex items-center gap-2.5 text-sm font-bold">
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                  <span>
                    Il vous reste {subAccess.daysRemaining} jour{subAccess.daysRemaining > 1 ? 's' : ''} d'essai, contactez le Pasteur Josué pour activer votre abonnement
                  </span>
                </div>
              ) : subAccess.isTrial ? (
                <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 px-4 py-3 border border-amber-300 dark:border-amber-800 flex items-center gap-2.5 text-sm font-bold">
                  <Clock className="w-4 h-4 shrink-0" />
                  <span>Essai : il vous reste {subAccess.daysRemaining} jours</span>
                </div>
              ) : (
                <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 px-4 py-3 border border-emerald-200 dark:border-emerald-800 flex items-center gap-2.5 text-sm font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    Abonnement actif jusqu'au <strong>{formatDateFR(subAccess.activeEndDate)}</strong>
                  </span>
                </div>
              )}
            </div>
          )}

          {effectiveTab === 'subscriptions' && currentUser.role === 'super_admin' && (
            <SubscriptionsViewRDC
              db={db}
              onUpdateExchangeRate={handleUpdateExchangeRate}
              onUpdateSubscription={handleUpdateSubscription}
              onAddSubscription={handleAddSubscription}
            />
          )}

          {effectiveTab === 'dashboard' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-2xl font-bold text-[#0B6B4A] dark:text-[#F2B705]">
                  Bienvenue, {currentUser.fullName}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {school.name} · {school.city} ({school.commune}), RDC
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow p-5">
                  <div className="text-xs text-slate-500 font-semibold">
                    {school.kind === 'institut' ? 'Étudiants' : 'Élèves'} inscrits
                  </div>
                  <div className="text-2xl font-bold text-[#0B6B4A] dark:text-white mt-1">
                    {schoolStudents.length}
                  </div>
                </div>
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow p-5">
                  <div className="text-xs text-slate-500 font-semibold">Recettes encaissées</div>
                  <div className="text-base font-bold text-[#0B6B4A] dark:text-emerald-400 mt-1">
                    {formatDual(totalPaidUSD, db.exchangeRate)}
                  </div>
                </div>
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-red-200 dark:border-red-900 shadow-sm hover:shadow-md transition-shadow p-5">
                  <div className="text-xs text-red-600 font-semibold">Trimestres en retard</div>
                  <div className="text-2xl font-bold text-red-600 mt-1">
                    {lateQuarters.length}
                  </div>
                </div>
                <div className="bg-[#0B6B4A] text-white rounded-2xl p-5 border-2 border-[#F2B705]/70 shadow-md">
                  <div className="text-xs text-[#F2B705] font-bold">Reste à percevoir</div>
                  <div className="text-base font-bold mt-1">
                    {formatDual(totalUnpaidUSD, db.exchangeRate)}
                  </div>
                </div>
              </div>
            </div>
          )}

          {effectiveTab === 'students' && (
            <StudentsViewRDC
              db={db}
              school={school}
              role={currentUser.role}
              linkedStudentId={currentUser.linkedStudentId}
              isReadOnly={isBlockedReadOnly}
              onSaveStudent={handleSaveStudent}
              onDeleteStudent={handleDeleteStudent}
              onSaveStudentAccount={handleSaveStudentAccount}
              onToggleBlockStudentAccount={handleToggleBlockStudentAccount}
            />
          )}

          {effectiveTab === 'finances' && (
            <FinancesViewRDC
              db={db}
              school={school}
              role={currentUser.role}
              linkedStudentId={currentUser.linkedStudentId}
              isReadOnly={isBlockedReadOnly}
              onAddPayment={handleAddPayment}
            />
          )}

          {effectiveTab === 'grades' && (
            <GradesExamsViewRDC
              db={db}
              school={school}
              role={currentUser.role}
              linkedStudentId={currentUser.linkedStudentId}
              isReadOnly={isBlockedReadOnly}
              onSaveGrade={handleSaveGrade}
            />
          )}

          {effectiveTab === 'settings' && (
            <SettingsViewRDC
              db={db}
              school={school}
              role={currentUser.role}
              isReadOnly={isBlockedReadOnly}
              onSaveSchool={handleSaveSchool}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#0B6B4A] border-t-2 border-[#F2B705] shadow-lg flex justify-around py-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = effectiveTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex flex-col items-center px-2 py-1 text-[11px] font-bold cursor-pointer ${
                active ? 'text-[#F2B705]' : 'text-emerald-100'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-[72px]">{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

import React, {useState} from 'react';
import {
  AlertTriangle,
  Ban,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Crown,
  Lock,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  X,
} from 'lucide-react';
import type {
  AppDatabase,
  SchoolSubscription,
  SubscriptionInstallStatus,
  SubscriptionPlanDuration,
  UserRole,
} from '../../types';
import {formatDateFR, formatFCFA} from '../../utils/pdfGenerator';
import {
  addDaysToISODate,
  addMonthsToISODate,
  computeDaysRemaining,
  getSubscriptionAccessInfo,
} from '../../utils/storage';

interface SubscriptionsViewProps {
  db: AppDatabase;
  role: UserRole;
  onUpdateSubscription: (sub: SchoolSubscription) => void;
  onAddSubscription: (sub: SchoolSubscription) => void;
  onToggleContactStatus?: (contactId: string) => void;
}

export const SubscriptionsView: React.FC<SubscriptionsViewProps> = ({
  db,
  role,
  onUpdateSubscription,
  onAddSubscription,
  onToggleContactStatus,
}) => {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isAddOpen, setIsAddOpen] = useState(false);

  // Formulaire d'ajout d'un nouvel établissement client
  const [schoolName, setSchoolName] = useState('');
  const [establishmentType, setEstablishmentType] = useState<'École' | 'Institut'>('École');
  const [directorName, setDirectorName] = useState('');
  const [phone, setPhone] = useState('+242 06 ');
  const [planDuration, setPlanDuration] = useState<SubscriptionPlanDuration>('Mensuel');
  const [studentCount, setStudentCount] = useState<number>(80);
  const [monthlyAmount, setMonthlyAmount] = useState<number>(75000);
  const [installFeeStatus, setInstallFeeStatus] =
    useState<SubscriptionInstallStatus>('Non payé');
  const [installFeeAmount, setInstallFeeAmount] = useState<number>(100000);

  if (role !== 'super_admin') {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-red-200 dark:border-red-900 p-8 text-center space-y-3">
        <Lock className="w-10 h-10 text-red-600 dark:text-red-400 mx-auto" />
        <h2 className="text-lg font-bold text-[#0A1931] dark:text-white">
          Accès réservé au Pasteur Josué (Super Administrateur)
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Seul le Pasteur Josué peut gérer et activer les abonnements UnivPro / ScolaPro.
        </p>
      </div>
    );
  }

  const subscriptions = db.subscriptions ?? [];

  const enriched = subscriptions.map((sub) => {
    const access = getSubscriptionAccessInfo(sub);
    return {
      ...sub,
      effectiveStatus: access.effectiveStatus,
      daysRemaining: access.daysRemaining,
      activeEndDate: access.activeEndDate,
      isTrial: access.isTrial,
    };
  });

  const trialList = enriched.filter((s) => s.effectiveStatus === 'En Essai');
  const expiringSoon = enriched.filter(
    (s) =>
      (s.effectiveStatus === 'Actif' || s.effectiveStatus === 'En Essai') &&
      s.daysRemaining > 0 &&
      s.daysRemaining <= 7
  );
  const expiredList = enriched.filter((s) => s.effectiveStatus === 'Expiré');
  const blockedList = enriched.filter((s) => s.effectiveStatus === 'Bloqué');

  const filtered = enriched.filter((s) => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'expiring7') {
      return (
        (s.effectiveStatus === 'Actif' || s.effectiveStatus === 'En Essai') &&
        s.daysRemaining > 0 &&
        s.daysRemaining <= 7
      );
    }
    return s.effectiveStatus === statusFilter;
  });

  const getBaseSub = (sub: SchoolSubscription): SchoolSubscription =>
    subscriptions.find((item) => item.id === sub.id) ?? sub;

  const handleActivate = (sub: SchoolSubscription, months: 1 | 12) => {
    const baseSub = getBaseSub(sub);
    const access = getSubscriptionAccessInfo(baseSub);
    const today = new Date().toISOString().slice(0, 10);
    const currentEnd = baseSub.paidEndDate || baseSub.endDate;
    const baseDate =
      access.effectiveStatus === 'Actif' && computeDaysRemaining(currentEnd) > 0
        ? currentEnd
        : today;
    const nextEnd = addMonthsToISODate(baseDate, months);
    const nextPlan: SubscriptionPlanDuration = months === 12 ? 'Annuel' : 'Mensuel';
    onUpdateSubscription({
      ...baseSub,
      planDuration: nextPlan,
      paidEndDate: nextEnd,
      endDate: nextEnd,
      status: 'Actif',
    });
  };

  const handleBlock = (sub: SchoolSubscription) => {
    const baseSub = getBaseSub(sub);
    onUpdateSubscription({
      ...baseSub,
      status: 'Bloqué',
    });
  };

  const handleUnblock = (sub: SchoolSubscription) => {
    const baseSub = getBaseSub(sub);
    const today = new Date().toISOString().slice(0, 10);
    const nextEnd = addMonthsToISODate(today, 1);
    onUpdateSubscription({
      ...baseSub,
      status: 'Actif',
      planDuration: baseSub.planDuration === 'Annuel' ? 'Annuel' : 'Mensuel',
      paidEndDate: nextEnd,
      endDate: nextEnd,
    });
  };

  const handleToggleInstallFee = (sub: SchoolSubscription) => {
    const baseSub = getBaseSub(sub);
    onUpdateSubscription({
      ...baseSub,
      installFeeStatus: baseSub.installFeeStatus === 'Payé' ? 'Non payé' : 'Payé',
    });
  };

  const handleUpdateInstallAmount = (sub: SchoolSubscription, nextAmount: number) => {
    const baseSub = getBaseSub(sub);
    onUpdateSubscription({
      ...baseSub,
      installFeeAmount: Math.max(0, nextAmount),
    });
  };

  const handleCreateSubscription = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolName.trim() || !directorName.trim() || !phone.trim()) return;
    const today = new Date().toISOString().slice(0, 10);
    const trialEnd = addDaysToISODate(today, 14);
    onAddSubscription({
      id: `sub-${Date.now()}`,
      schoolName: schoolName.trim(),
      establishmentType,
      directorName: directorName.trim(),
      phone: phone.trim(),
      planDuration,
      studentCount: Number(studentCount) || 50,
      monthlyAmount: Number(monthlyAmount) || 50000,
      installFeeStatus,
      installFeeAmount: Math.max(0, Number(installFeeAmount) || 0),
      startDate: today,
      endDate: trialEnd,
      trialStartDate: today,
      trialEndDate: trialEnd,
      status: 'En Essai',
    });
    setSchoolName('');
    setDirectorName('');
    setPhone('+242 06 ');
    setInstallFeeAmount(100000);
    setInstallFeeStatus('Non payé');
    setIsAddOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* En-tête Super Admin — Pasteur Josué */}
      <div className="bg-[#0A1931] text-white rounded-2xl p-5 sm:p-6 border-b-4 border-[#D4AF37] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D4AF37]">
            <Crown className="w-4 h-4" />
            <span>Pasteur Josué · Super Administrateur</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold mt-1">
            Abonnements &amp; Périodes d'Essai (14 jours)
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            Seul le Pasteur Josué active les abonnements (Mensuel / Annuel) et suit les frais d'installation.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#D4AF37] text-[#0A1931] text-sm font-bold hover:bg-[#E5C158] transition-colors shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Nouvel établissement (Essai 14 j)</span>
        </button>
      </div>

      {/* 3 Alertes CEO demandées */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Alerte 1 : Expirent dans 7 jours */}
        <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50/90 dark:bg-amber-950/35 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
              <Clock className="w-4 h-4 shrink-0" />
              <span>Abonnements qui expirent dans 7 jours</span>
            </h3>
            <span className="px-2 py-0.5 rounded-full bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-200 text-xs font-bold tabular-nums">
              {expiringSoon.length}
            </span>
          </div>
          {expiringSoon.length === 0 ? (
            <p className="text-xs text-amber-800/80 dark:text-amber-200/70">
              Aucun abonnement proche de l'expiration.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {expiringSoon.map((s) => (
                <li
                  key={s.id}
                  className="text-xs bg-white/80 dark:bg-slate-900/80 rounded-lg p-2 border border-amber-200 dark:border-amber-800/70 flex items-center justify-between gap-2"
                >
                  <span className="font-semibold text-[#0A1931] dark:text-white truncate">
                    {s.schoolName}
                  </span>
                  <span className="font-bold text-amber-700 dark:text-amber-400 shrink-0 tabular-nums">
                    {s.daysRemaining} j restant{s.daysRemaining > 1 ? 's' : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Alerte 2 : Abonnements expirés */}
        <div className="rounded-2xl border border-orange-300 dark:border-orange-800 bg-orange-50/90 dark:bg-orange-950/35 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-orange-900 dark:text-orange-300 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Abonnements expirés</span>
            </h3>
            <span className="px-2 py-0.5 rounded-full bg-orange-200 dark:bg-orange-900 text-orange-900 dark:text-orange-200 text-xs font-bold tabular-nums">
              {expiredList.length}
            </span>
          </div>
          {expiredList.length === 0 ? (
            <p className="text-xs text-orange-800/80 dark:text-orange-200/70">
              Aucun abonnement expiré.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {expiredList.map((s) => (
                <li
                  key={s.id}
                  className="text-xs bg-white/80 dark:bg-slate-900/80 rounded-lg p-2 border border-orange-200 dark:border-orange-800/70 flex items-center justify-between gap-2"
                >
                  <span className="font-semibold text-[#0A1931] dark:text-white truncate">
                    {s.schoolName}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleActivate(s, 1)}
                    className="px-2 py-1 rounded bg-[#0A1931] text-[#D4AF37] font-bold text-[13px] shrink-0 cursor-pointer"
                  >
                    Activer 1 mois
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Alerte 3 : Abonnements bloqués */}
        <div className="rounded-2xl border border-red-300 dark:border-red-800 bg-red-50/90 dark:bg-red-950/35 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-red-900 dark:text-red-300 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>Abonnements bloqués</span>
            </h3>
            <span className="px-2 py-0.5 rounded-full bg-red-200 dark:bg-red-900 text-red-900 dark:text-red-200 text-xs font-bold tabular-nums">
              {blockedList.length}
            </span>
          </div>
          {blockedList.length === 0 ? (
            <p className="text-xs text-red-800/80 dark:text-red-200/70">
              Aucun établissement bloqué actuellement.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {blockedList.map((s) => (
                <li
                  key={s.id}
                  className="text-xs bg-white/80 dark:bg-slate-900/80 rounded-lg p-2 border border-red-200 dark:border-red-800/70 flex items-center justify-between gap-2"
                >
                  <span className="font-semibold text-[#0A1931] dark:text-white truncate">
                    {s.schoolName}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleUnblock(s)}
                    className="px-2 py-1 rounded bg-emerald-700 text-white font-bold text-[13px] shrink-0 cursor-pointer"
                  >
                    Débloquer
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Filtres */}
      <div className="flex flex-wrap gap-2">
        {[
          {id: 'all', label: `Tous (${enriched.length})`},
          {id: 'En Essai', label: `En Essai (${trialList.length})`},
          {
            id: 'Actif',
            label: `Actifs (${enriched.filter((s) => s.effectiveStatus === 'Actif').length})`,
          },
          {id: 'expiring7', label: `Expire ≤ 7 jours (${expiringSoon.length})`},
          {id: 'Expiré', label: `Expirés (${expiredList.length})`},
          {id: 'Bloqué', label: `Bloqués (${blockedList.length})`},
        ].map((tab) => {
          const active = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0A1931] dark:bg-[#162C52] text-[#D4AF37] border-[#D4AF37]'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-[#0A1931]/40'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tableau récapitulatif rapide pour le Pasteur Josué */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0A1931] text-[#D4AF37] text-xs uppercase tracking-wide">
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Établissement</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Statut</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Jours restants</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Fin</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Installation</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap text-right">Activation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {filtered.map((sub) => {
                const st = sub.effectiveStatus;
                const badgeClass =
                  st === 'Actif'
                    ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400'
                    : st === 'En Essai'
                    ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300'
                    : st === 'Expiré'
                    ? 'bg-orange-100 dark:bg-orange-950/70 text-orange-800 dark:text-orange-300'
                    : 'bg-red-100 dark:bg-red-950/70 text-red-700 dark:text-red-400';
                return (
                  <tr
                    key={`row-${sub.id}`}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#0A1931] dark:text-white">
                        {sub.schoolName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {sub.establishmentType} · {sub.planDuration}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${badgeClass}`}>
                        {st}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap font-bold tabular-nums">
                      <span
                        className={
                          sub.daysRemaining <= 0
                            ? 'text-red-600 dark:text-red-400'
                            : sub.daysRemaining <= 3
                            ? 'text-red-600 dark:text-red-400'
                            : sub.daysRemaining <= 7
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }
                      >
                        {sub.daysRemaining > 0
                          ? `${sub.daysRemaining} jour${sub.daysRemaining > 1 ? 's' : ''}`
                          : '0 jour'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs tabular-nums text-slate-700 dark:text-slate-200">
                      {formatDateFR(sub.activeEndDate)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs tabular-nums">
                      <span
                        className={
                          sub.installFeeStatus === 'Payé'
                            ? 'font-bold text-emerald-700 dark:text-emerald-400'
                            : 'font-bold text-red-600 dark:text-red-400'
                        }
                      >
                        {sub.installFeeStatus === 'Payé' ? 'Oui' : 'Non'}
                      </span>{' '}
                      · {formatFCFA(sub.installFeeAmount ?? 0)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleActivate(sub, 1)}
                          className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0A1931] dark:bg-[#162C52] text-[#D4AF37] text-xs font-bold hover:bg-[#12284B] cursor-pointer whitespace-nowrap"
                        >
                          Activer 1 mois
                        </button>
                        <button
                          type="button"
                          onClick={() => handleActivate(sub, 12)}
                          className="min-h-[38px] px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 cursor-pointer whitespace-nowrap"
                        >
                          Activer 1 an
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Détail des établissements & frais d'installation */}
      <div className="space-y-4">
        {filtered.map((sub) => {
          const st = sub.effectiveStatus;
          const badgeClass =
            st === 'Actif'
              ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400'
              : st === 'En Essai'
              ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300'
              : st === 'Expiré'
              ? 'bg-orange-100 dark:bg-orange-950/70 text-orange-800 dark:text-orange-300'
              : 'bg-red-100 dark:bg-red-950/70 text-red-700 dark:text-red-400';

          return (
            <div
              key={sub.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4"
            >
              {/* Ligne supérieure : Nom + Type + Statut + Frais installation */}
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#0A1931] dark:bg-[#162C52] text-[#D4AF37] text-[13px] font-bold">
                      {sub.establishmentType}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[13px] font-bold ${badgeClass}`}>
                      Statut : {st}
                    </span>
                    {sub.schoolId && (
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[12px] font-semibold">
                        Connecté à UnivPro
                      </span>
                    )}
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-[#0A1931] dark:text-white">
                    {sub.schoolName}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Responsable : <strong className="text-[#0A1931] dark:text-white">{sub.directorName}</strong> ·{' '}
                    <span className="font-mono">{sub.phone}</span>
                  </p>
                </div>

                {/* Frais d'installation payés : Oui / Non + Montant */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleInstallFee(sub)}
                    className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      sub.installFeeStatus === 'Payé'
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                        : 'bg-red-50 dark:bg-red-950/50 border-red-300 dark:border-red-800 text-red-700 dark:text-red-300'
                    }`}
                    title="Cliquer pour basculer Oui / Non"
                  >
                    <span>
                      Frais d'installation payés : {sub.installFeeStatus === 'Payé' ? 'Oui' : 'Non'}
                    </span>
                  </button>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <span>Montant :</span>
                    <input
                      type="number"
                      min={0}
                      step={5000}
                      value={sub.installFeeAmount ?? 0}
                      onChange={(e) =>
                        handleUpdateInstallAmount(sub, Number(e.target.value) || 0)
                      }
                      aria-label={`Montant installation ${sub.schoolName}`}
                      className="w-32 min-h-[40px] px-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-[#0A1931] dark:text-white tabular-nums"
                    />
                  </label>
                </div>
              </div>

              {/* Grille des métriques */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-700/70 text-xs">
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Type d'abonnement</div>
                  <div className="font-bold text-[#0A1931] dark:text-white mt-0.5">
                    {sub.planDuration}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Début essai</div>
                  <div className="font-semibold text-[#0A1931] dark:text-white mt-0.5 tabular-nums">
                    {sub.trialStartDate ? formatDateFR(sub.trialStartDate) : formatDateFR(sub.startDate)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Fin essai (14 j)</div>
                  <div className="font-semibold text-[#0A1931] dark:text-white mt-0.5 tabular-nums">
                    {sub.trialEndDate ? formatDateFR(sub.trialEndDate) : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Fin abonnement payé</div>
                  <div className="font-semibold text-[#0A1931] dark:text-white mt-0.5 tabular-nums">
                    {sub.paidEndDate
                      ? formatDateFR(sub.paidEndDate)
                      : st === 'Actif'
                      ? formatDateFR(sub.endDate)
                      : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Montant installation</div>
                  <div className="font-bold text-[#B59024] dark:text-[#D4AF37] mt-0.5 tabular-nums">
                    {formatFCFA(sub.installFeeAmount ?? 0)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Jours restants</div>
                  <div
                    className={`font-bold mt-0.5 tabular-nums ${
                      sub.daysRemaining <= 0
                        ? 'text-red-600 dark:text-red-400'
                        : sub.daysRemaining <= 3
                        ? 'text-red-600 dark:text-red-400'
                        : sub.daysRemaining <= 7
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {sub.daysRemaining > 0
                      ? `${sub.daysRemaining} jour${sub.daysRemaining > 1 ? 's' : ''}`
                      : '0 jour (Terminé)'}
                  </div>
                </div>
              </div>

              {/* Boutons d'action réservés au Pasteur Josué */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleActivate(sub, 1)}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[#0A1931] dark:bg-[#162C52] text-[#D4AF37] text-xs font-bold hover:bg-[#12284B] cursor-pointer"
                >
                  <CalendarPlus className="w-4 h-4" />
                  <span>Activer 1 mois</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleActivate(sub, 12)}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Activer 1 an</span>
                </button>

                {st !== 'Bloqué' ? (
                  <button
                    type="button"
                    onClick={() => handleBlock(sub)}
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl border border-red-300 dark:border-red-800 text-red-700 dark:text-red-400 text-xs font-bold hover:bg-red-50 dark:hover:bg-red-950/60 cursor-pointer"
                  >
                    <Ban className="w-4 h-4" />
                    <span>Bloquer</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleUnblock(sub)}
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 cursor-pointer"
                  >
                    <Unlock className="w-4 h-4" />
                    <span>Débloquer (1 mois)</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleToggleInstallFee(sub)}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
                  <span>
                    Installation : {sub.installFeeStatus === 'Payé' ? 'Marquer Non' : 'Marquer Oui'}
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Demandes commerciales UnivPro (Directeurs / Responsables) */}
      {(db.contactRequests ?? []).length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#0A1931] dark:text-white">
                Demandes commerciales UnivPro (Directeurs &amp; Responsables)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Directeurs et promoteurs ayant demandé UnivPro pour leur établissement
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#0A1931] text-[#D4AF37] text-xs font-bold self-start sm:self-auto tabular-nums">
              {(db.contactRequests ?? []).filter((c) => c.status === 'Nouvelle').length} nouvelle(s)
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(db.contactRequests ?? []).map((req) => (
              <div
                key={req.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-[#0A1931] dark:text-white">
                      {req.schoolName}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
                      {req.establishmentType}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">{req.city}</span>
                    {req.estimatedStudents && (
                      <span className="text-slate-500 dark:text-slate-400">
                        · {req.estimatedStudents} élèves/étudiants
                      </span>
                    )}
                    {req.offerSummary && (
                      <span className="px-2 py-0.5 rounded-full bg-[#0A1931]/10 dark:bg-[#D4AF37]/20 text-[#0A1931] dark:text-[#D4AF37] font-semibold">
                        {req.offerSummary}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    Responsable : <strong>{req.directorName}</strong> ·{' '}
                    <span className="font-mono">{req.phone}</span>
                    {req.message ? ` — « ${req.message} »` : ''}
                  </div>
                </div>
                {onToggleContactStatus && (
                  <button
                    type="button"
                    onClick={() => onToggleContactStatus(req.id)}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold border shrink-0 cursor-pointer ${
                      req.status === 'Contacté'
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                        : 'bg-[#0A1931] text-[#D4AF37] border-[#0A1931]'
                    }`}
                  >
                    {req.status === 'Contacté' ? 'Contacté ✓' : 'Marquer contacté'}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal ajout d'un nouvel abonnement établissement */}
      {isAddOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="bg-[#0A1931] px-6 py-4 flex items-center justify-between border-b-2 border-[#D4AF37]">
              <h3 className="text-base font-bold text-white">
                Nouvel abonnement établissement
              </h3>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateSubscription} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nom de l'école / institut *
                </label>
                <input
                  type="text"
                  required
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="Ex. Groupe Scolaire Lumière"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Type *
                  </label>
                  <select
                    value={establishmentType}
                    onChange={(e) =>
                      setEstablishmentType(e.target.value as 'École' | 'Institut')
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="École">École</option>
                    <option value="Institut">Institut</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Offre choisie *
                  </label>
                  <select
                    value={planDuration}
                    onChange={(e) =>
                      setPlanDuration(e.target.value as SubscriptionPlanDuration)
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="Mensuel">Mensuel</option>
                    <option value="Annuel">Annuel</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Responsable *
                  </label>
                  <input
                    type="text"
                    required
                    value={directorName}
                    onChange={(e) => setDirectorName(e.target.value)}
                    placeholder="M. / Mme..."
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Téléphone *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Frais d'installation payés
                  </label>
                  <select
                    value={installFeeStatus}
                    onChange={(e) =>
                      setInstallFeeStatus(e.target.value as SubscriptionInstallStatus)
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="Non payé">Non</option>
                    <option value="Payé">Oui</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Montant installation (FCFA)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={installFeeAmount}
                    onChange={(e) => setInstallFeeAmount(Number(e.target.value))}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Élèves / Étudiants
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={studentCount}
                    onChange={(e) => setStudentCount(Number(e.target.value))}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Montant abonnement (FCFA)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={monthlyAmount}
                    onChange={(e) => setMonthlyAmount(Number(e.target.value))}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white tabular-nums"
                  />
                </div>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 font-semibold">
                L'établissement démarrera automatiquement en période <strong>« En Essai » de 14 jours</strong> avec toutes les fonctionnalités ouvertes.
              </div>
              <button
                type="submit"
                className="w-full min-h-[48px] rounded-xl bg-[#0A1931] dark:bg-[#162C52] dark:border dark:border-[#D4AF37]/50 text-[#D4AF37] font-bold text-sm hover:bg-[#12284B] cursor-pointer"
              >
                Créer en Essai (14 jours)
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

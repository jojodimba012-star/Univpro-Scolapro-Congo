import React, {useEffect, useRef, useState} from 'react';
import {
  AlertTriangle,
  Ban,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Crown,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  X,
} from 'lucide-react';
import type {
  AppDatabase,
  EstablishmentCategory,
  SchoolSubscription,
  SubscriptionInstallStatus,
  SubscriptionPlanDuration,
  UserRole,
} from '../../types';
import {formatDateFR, formatFCFA} from '../../utils/pdfGenerator';
import {
  addDaysToISODate,
  getSubscriptionAccessInfo,
  getTodayISODate,
} from '../../utils/storage';
import {parseNumericString, sanitizeNumericString} from '../../utils/numberInput';

interface SubscriptionsViewProps {
  db: AppDatabase;
  role: UserRole;
  onUpdateSubscription: (sub: SchoolSubscription) => void;
  onAddSubscription: (sub: SchoolSubscription) => void;
  onToggleContactStatus?: (contactId: string) => void;
  onUpdateSuperAdminPassword?: (newPassword: string, newRecoveryEmail?: string) => void;
}

interface ActivationFeedback {
  subId: string;
  schoolName: string;
  message: string;
  planLabel: SubscriptionPlanDuration;
  startDate: string;
  endDate: string;
  days: number;
}

export const SubscriptionsView: React.FC<SubscriptionsViewProps> = ({
  db,
  role,
  onUpdateSubscription,
  onAddSubscription,
  onToggleContactStatus,
  onUpdateSuperAdminPassword,
}) => {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [feedback, setFeedback] = useState<ActivationFeedback | null>(null);
  const [highlightedSubId, setHighlightedSubId] = useState<string | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const highlightTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const showActivationFeedback = (info: ActivationFeedback) => {
    setFeedback(info);
    setHighlightedSubId(info.subId);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedback(null);
    }, 6000);
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedSubId(null);
    }, 4500);
  };

  // Formulaire d'ajout d'un nouvel établissement client
  const [schoolName, setSchoolName] = useState('');
  const [establishmentType, setEstablishmentType] = useState<EstablishmentCategory>('École');
  const [directorName, setDirectorName] = useState('');
  const [phone, setPhone] = useState('+242 06 ');
  const [planDuration, setPlanDuration] = useState<SubscriptionPlanDuration>('Mensuel');
  const [studentCount, setStudentCount] = useState<string>('');
  const [monthlyAmount, setMonthlyAmount] = useState<string>('25000');
  const [installFeeStatus, setInstallFeeStatus] =
    useState<SubscriptionInstallStatus>('Non payé');
  const [installFeeAmount, setInstallFeeAmount] = useState<string>('25000');
  const [installDrafts, setInstallDrafts] = useState<Record<string, string>>({});

  // Rubrique "Changer le mot de passe" Super Administrateur
  const superAdminUser = db.users.find((u) => u.role === 'super_admin');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryEmailDraft, setRecoveryEmailDraft] = useState(
    superAdminUser?.identifier ?? 'superadmin@univpro.cg'
  );
  const [showPwdFields, setShowPwdFields] = useState(false);
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState('');

  const handleSaveSuperAdminPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError('');
    setPwdSuccess('');
    if (!superAdminUser) {
      setPwdError('Compte Super Administrateur introuvable.');
      return;
    }
    if (!oldPassword || oldPassword !== superAdminUser.password) {
      setPwdError('Ancien mot de passe incorrect.');
      return;
    }
    const trimmedNew = newPassword.trim();
    if (!trimmedNew || trimmedNew.length < 4) {
      setPwdError('Le nouveau mot de passe doit contenir au moins 4 caractères.');
      return;
    }
    if (trimmedNew !== confirmPassword.trim()) {
      setPwdError('La confirmation ne correspond pas au nouveau mot de passe.');
      return;
    }
    const trimmedEmail = recoveryEmailDraft.trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setPwdError('Adresse e-mail de récupération invalide.');
      return;
    }
    if (onUpdateSuperAdminPassword) {
      onUpdateSuperAdminPassword(trimmedNew, trimmedEmail || undefined);
    }
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPwdSuccess('Nouveau mot de passe enregistré avec succès. Il sera demandé lors de votre prochaine connexion.');
  };

  const handleEstablishmentTypeChange = (nextType: EstablishmentCategory) => {
    setEstablishmentType(nextType);
    if (nextType === 'Préscolaire') {
      setInstallFeeAmount('25000');
      setMonthlyAmount('20000');
    } else if (nextType === 'École') {
      setInstallFeeAmount('25000');
      setMonthlyAmount('25000');
    } else if (nextType === 'Institut') {
      setInstallFeeAmount('50000');
      setMonthlyAmount('50000');
    } else if (nextType === 'Université') {
      setInstallFeeAmount('50000');
      setMonthlyAmount('50000');
    }
  };

  if (role !== 'super_admin') {
    return (
      <div className="bg-[#111111] rounded-2xl border border-red-500/70 p-8 text-center space-y-3">
        <Lock className="w-10 h-10 text-red-400 mx-auto" />
        <h2 className="text-lg font-bold text-[#FFFFFF]">
          Accès réservé au Pasteur Josué (Super Administrateur)
        </h2>
        <p className="text-sm text-[#CBD5E1]">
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

  const handleActivate = (sub: SchoolSubscription, months: 1 | 3 | 12) => {
    const baseSub = getBaseSub(sub);
    const today = getTodayISODate();
    const durationDays = months === 12 ? 365 : months === 3 ? 90 : 30;
    const nextEnd = addDaysToISODate(today, durationDays);
    const nextPlan: SubscriptionPlanDuration =
      months === 12 ? 'Annuel' : months === 3 ? 'Trimestriel' : 'Mensuel';
    const message =
      months === 12
        ? 'Abonnement annuel activé pour 1 an'
        : months === 3
        ? 'Abonnement trimestriel activé pour 3 mois'
        : 'Abonnement mensuel activé pour 1 mois';

    const updatedSub: SchoolSubscription = {
      ...baseSub,
      status: 'Actif',
      planDuration: nextPlan,
      startDate: today,
      endDate: nextEnd,
      paidEndDate: nextEnd,
    };

    onUpdateSubscription(updatedSub);

    showActivationFeedback({
      subId: baseSub.id,
      schoolName: baseSub.schoolName,
      message,
      planLabel: nextPlan,
      startDate: today,
      endDate: nextEnd,
      days: durationDays,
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
    handleActivate(sub, 1);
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
    const today = getTodayISODate();
    const trialEnd = addDaysToISODate(today, 14);
    onAddSubscription({
      id: `sub-${Date.now()}`,
      schoolName: schoolName.trim(),
      establishmentType,
      directorName: directorName.trim(),
      phone: phone.trim(),
      planDuration,
      studentCount: parseNumericString(studentCount, 50),
      monthlyAmount: parseNumericString(
        monthlyAmount,
        establishmentType === 'École'
          ? 25000
          : establishmentType === 'Préscolaire'
          ? 20000
          : 50000
      ),
      installFeeStatus,
      installFeeAmount: parseNumericString(installFeeAmount, 0),
      startDate: today,
      endDate: trialEnd,
      trialStartDate: today,
      trialEndDate: trialEnd,
      status: 'En Essai',
    });
    setSchoolName('');
    setDirectorName('');
    setPhone('+242 06 ');
    setEstablishmentType('École');
    setStudentCount('');
    setMonthlyAmount('25000');
    setInstallFeeAmount('25000');
    setInstallFeeStatus('Non payé');
    setIsAddOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Notification flottante de confirmation d'activation */}
      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[120] w-[calc(100%-2rem)] max-w-xl rounded-2xl bg-emerald-700 border-2 border-emerald-300 text-white shadow-2xl px-4 py-3.5 flex items-start gap-3"
        >
          <CheckCircle2 className="w-6 h-6 text-emerald-200 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm sm:text-base font-extrabold text-white leading-snug">
              {feedback.message}
            </p>
            <p className="text-xs text-emerald-100 mt-0.5 truncate">
              {feedback.schoolName} · {feedback.planLabel} ({feedback.days} jours) · Jusqu'au{' '}
              <span className="font-bold tabular-nums">{formatDateFR(feedback.endDate)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Fermer la notification"
            className="min-h-[32px] min-w-[32px] rounded-lg flex items-center justify-center text-white/90 hover:bg-emerald-800 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* En-tête Super Admin — Pasteur Josué */}
      <div className="bg-[#000000] text-[#FFFFFF] rounded-2xl p-5 sm:p-6 border-b-4 border-[#D4AF37] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FACC15]">
            <Crown className="w-4 h-4" />
            <span>Pasteur Josué · Super Administrateur</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold mt-1">
            Abonnements &amp; Périodes d'Essai (14 jours)
          </h2>
          <p className="text-xs text-[#CBD5E1] mt-1">
            Seul le Pasteur Josué active les abonnements (Mensuel / Trimestriel / Annuel) et suit les frais d'installation en FCFA.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#FACC15] text-[#000000] text-sm font-bold hover:bg-[#EAB308] transition-colors shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Enregistrer un abonnement</span>
        </button>
      </div>

      {/* Confirmation visible également dans la page */}
      {feedback && (
        <div
          role="alert"
          className="rounded-2xl bg-emerald-700 border-2 border-emerald-400 text-white px-4 py-3 flex items-center justify-between gap-3 shadow-lg"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2 className="w-5 h-5 text-emerald-200 shrink-0" />
            <div className="text-xs sm:text-sm min-w-0">
              <span className="font-extrabold">{feedback.message}</span>
              <span className="ml-2 text-emerald-100">
                — {feedback.schoolName} (Fin : {formatDateFR(feedback.endDate)})
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-white/90 hover:text-white text-xs font-bold shrink-0 cursor-pointer"
          >
            OK
          </button>
        </div>
      )}

      {/* 3 Alertes CEO demandées */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Alerte 1 : Expirent dans 7 jours */}
        <div className="rounded-2xl border border-[#D4AF37] bg-[#111111] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-[#FACC15] flex items-center gap-1.5">
              <Clock className="w-4 h-4 shrink-0" />
              <span>Abonnements qui expirent dans 7 jours</span>
            </h3>
            <span className="px-2 py-0.5 rounded-full bg-[#111111] text-[#FACC15] text-xs font-bold tabular-nums">
              {expiringSoon.length}
            </span>
          </div>
          {expiringSoon.length === 0 ? (
            <p className="text-xs text-[#FACC15]">
              Aucun abonnement proche de l'expiration.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {expiringSoon.map((s) => (
                <li
                  key={s.id}
                  className="text-xs bg-[#111111] rounded-lg p-2 border border-[#D4AF37] flex items-center justify-between gap-2"
                >
                  <span className="font-semibold text-[#FFFFFF] truncate">
                    {s.schoolName}
                  </span>
                  <span className="font-bold text-[#FACC15] shrink-0 tabular-nums">
                    {s.daysRemaining} j restant{s.daysRemaining > 1 ? 's' : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Alerte 2 : Abonnements expirés */}
        <div className="rounded-2xl border border-orange-500/70 bg-[#111111] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-orange-400 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Abonnements expirés</span>
            </h3>
            <span className="px-2 py-0.5 rounded-full bg-[#111111] text-orange-400 text-xs font-bold tabular-nums">
              {expiredList.length}
            </span>
          </div>
          {expiredList.length === 0 ? (
            <p className="text-xs text-orange-400">
              Aucun abonnement expiré.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {expiredList.map((s) => (
                <li
                  key={s.id}
                  className="text-xs bg-[#111111] rounded-lg p-2 border border-orange-500/70 flex items-center justify-between gap-2"
                >
                  <span className="font-semibold text-[#FFFFFF] truncate">
                    {s.schoolName}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleActivate(s, 1)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#FACC15] hover:bg-[#EAB308] text-[#000000] font-bold text-[13px] shrink-0 cursor-pointer transition-colors"
                  >
                    Activer 1 mois
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Alerte 3 : Abonnements bloqués */}
        <div className="rounded-2xl border border-red-500/70 bg-[#111111] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-red-400 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>Abonnements bloqués</span>
            </h3>
            <span className="px-2 py-0.5 rounded-full bg-[#111111] text-red-400 text-xs font-bold tabular-nums">
              {blockedList.length}
            </span>
          </div>
          {blockedList.length === 0 ? (
            <p className="text-xs text-red-400">
              Aucun établissement bloqué actuellement.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {blockedList.map((s) => (
                <li
                  key={s.id}
                  className="text-xs bg-[#111111] rounded-lg p-2 border border-red-500/70 flex items-center justify-between gap-2"
                >
                  <span className="font-semibold text-[#FFFFFF] truncate">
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
                  ? 'bg-[#000000] text-[#FACC15] border-[#D4AF37]'
                  : 'bg-[#111111] text-[#CBD5E1] border-[#D4AF37]/50 hover:border-[#FACC15]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tableau récapitulatif rapide pour le Pasteur Josué */}
      <div className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#000000] text-[#FACC15] text-xs uppercase tracking-wide">
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Établissement</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Statut</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Jours restants</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Fin</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Installation</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap text-right">Activation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4AF37]/25 text-sm">
              {filtered.map((sub) => {
                const st = sub.effectiveStatus;
                const badgeClass =
                  st === 'Actif'
                    ? 'bg-[#000000] border border-emerald-500/70 text-emerald-400'
                    : st === 'En Essai'
                    ? 'bg-[#000000] border border-[#D4AF37] text-[#FACC15]'
                    : st === 'Expiré'
                    ? 'bg-[#000000] border border-orange-500/70 text-orange-400'
                    : 'bg-[#000000] border border-red-500/70 text-red-400';
                return (
                  <tr
                    key={`row-${sub.id}`}
                    className="hover:bg-[#1A1A1A] transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#FFFFFF]">
                        {sub.schoolName}
                      </div>
                      <div className="text-xs text-[#CBD5E1]">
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
                            ? 'text-red-400'
                            : sub.daysRemaining <= 3
                            ? 'text-red-400'
                            : sub.daysRemaining <= 7
                            ? 'text-[#FACC15]'
                            : 'text-emerald-400'
                        }
                      >
                        {sub.daysRemaining > 0
                          ? `${sub.daysRemaining} jour${sub.daysRemaining > 1 ? 's' : ''}`
                          : '0 jour'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs tabular-nums text-[#CBD5E1]">
                      {formatDateFR(sub.activeEndDate)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs tabular-nums">
                      <span
                        className={
                          sub.installFeeStatus === 'Payé'
                            ? 'font-bold text-emerald-400'
                            : 'font-bold text-red-400'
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
                          className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#FACC15] hover:bg-[#EAB308] text-[#000000] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shadow-sm"
                        >
                          Activer 1 mois
                        </button>
                        <button
                          type="button"
                          onClick={() => handleActivate(sub, 3)}
                          className="min-h-[38px] px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shadow-sm"
                        >
                          Activer 3 mois
                        </button>
                        <button
                          type="button"
                          onClick={() => handleActivate(sub, 12)}
                          className="min-h-[38px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shadow-sm"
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
              ? 'bg-[#000000] border border-emerald-500/70 text-emerald-400'
              : st === 'En Essai'
              ? 'bg-[#000000] border border-[#D4AF37] text-[#FACC15]'
              : st === 'Expiré'
              ? 'bg-[#000000] border border-orange-500/70 text-orange-400'
              : 'bg-[#000000] border border-red-500/70 text-red-400';

          const isHighlighted = highlightedSubId === sub.id;
          return (
            <div
              key={sub.id}
              className={`bg-[#111111] rounded-2xl border p-5 space-y-4 transition-all ${
                isHighlighted
                  ? 'border-emerald-400 ring-2 ring-emerald-400/60 shadow-xl'
                  : 'border-[#D4AF37]/50'
              }`}
            >
              {/* Ligne supérieure : Nom + Type + Statut + Frais installation */}
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#000000] text-[#FACC15] text-[13px] font-bold">
                      {sub.establishmentType}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[13px] font-bold ${badgeClass}`}>
                      Statut : {st}
                    </span>
                    {sub.schoolId && (
                      <span className="px-2 py-0.5 rounded-full bg-[#000000] text-[#CBD5E1] text-[12px] font-semibold">
                        Connecté à UnivPro
                      </span>
                    )}
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-[#FFFFFF]">
                    {sub.schoolName}
                  </h3>
                  <p className="text-xs text-[#CBD5E1]">
                    Responsable : <strong className="text-[#FFFFFF]">{sub.directorName}</strong> ·{' '}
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
                        ? 'bg-[#111111] border-emerald-500/70 text-emerald-400'
                        : 'bg-[#111111] border-red-500/70 text-red-400'
                    }`}
                    title="Cliquer pour basculer Oui / Non"
                  >
                    <span>
                      Frais d'installation payés : {sub.installFeeStatus === 'Payé' ? 'Oui' : 'Non'}
                    </span>
                  </button>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#CBD5E1]">
                    <span>Montant :</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={
                        installDrafts[sub.id] !== undefined
                          ? installDrafts[sub.id]
                          : sub.installFeeAmount && sub.installFeeAmount > 0
                          ? String(sub.installFeeAmount)
                          : ''
                      }
                      placeholder="Ex. 25000"
                      onChange={(e) => {
                        const cleaned = sanitizeNumericString(e.target.value);
                        setInstallDrafts((prev) => ({...prev, [sub.id]: cleaned}));
                        if (cleaned !== '') {
                          handleUpdateInstallAmount(sub, parseNumericString(cleaned, 0));
                        }
                      }}
                      onBlur={() => {
                        const draft = installDrafts[sub.id];
                        if (draft !== undefined) {
                          handleUpdateInstallAmount(sub, parseNumericString(draft, 0));
                          setInstallDrafts((prev) => {
                            const next = {...prev};
                            delete next[sub.id];
                            return next;
                          });
                        }
                      }}
                      aria-label={`Montant installation ${sub.schoolName}`}
                      className="w-32 min-h-[40px] px-2.5 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-xs font-bold text-[#FFFFFF] placeholder-[#CBD5E1]/50 tabular-nums"
                    />
                  </label>
                </div>
              </div>

              {/* Grille des métriques */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 p-3.5 rounded-xl bg-[#000000] border border-[#D4AF37]/50 text-xs">
                <div>
                  <div className="text-[#CBD5E1]">Type d'abonnement</div>
                  <div className="font-bold text-[#FACC15] mt-0.5">
                    {sub.planDuration}
                  </div>
                </div>
                <div>
                  <div className="text-[#CBD5E1]">Date de début</div>
                  <div className="font-semibold text-[#FFFFFF] mt-0.5 tabular-nums">
                    {formatDateFR(sub.startDate)}
                  </div>
                </div>
                <div>
                  <div className="text-[#CBD5E1]">Date de fin</div>
                  <div className="font-bold text-emerald-400 mt-0.5 tabular-nums">
                    {formatDateFR(sub.activeEndDate)}
                  </div>
                </div>
                <div>
                  <div className="text-[#CBD5E1]">Fin essai (14 j)</div>
                  <div className="font-semibold text-[#FFFFFF] mt-0.5 tabular-nums">
                    {sub.trialEndDate ? formatDateFR(sub.trialEndDate) : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[#CBD5E1]">Montant installation</div>
                  <div className="font-bold text-[#FACC15] mt-0.5 tabular-nums">
                    {formatFCFA(sub.installFeeAmount ?? 0)}
                  </div>
                </div>
                <div>
                  <div className="text-[#CBD5E1]">Jours restants</div>
                  <div
                    className={`font-bold mt-0.5 tabular-nums ${
                      sub.daysRemaining <= 0
                        ? 'text-red-400'
                        : sub.daysRemaining <= 3
                        ? 'text-red-400'
                        : sub.daysRemaining <= 7
                        ? 'text-[#FACC15]'
                        : 'text-emerald-400'
                    }`}
                  >
                    {sub.daysRemaining > 0
                      ? `${sub.daysRemaining} jour${sub.daysRemaining > 1 ? 's' : ''}`
                      : '0 jour (Terminé)'}
                  </div>
                </div>
              </div>

              {/* Boutons d'action réservés au Pasteur Josué — Ordre : 1 mois (jaune), 3 mois (bleu), 1 an (vert) */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleActivate(sub, 1)}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#000000] text-xs font-extrabold transition-colors cursor-pointer shadow-sm"
                >
                  <CalendarPlus className="w-4 h-4 shrink-0" />
                  <span>Activer 1 mois</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleActivate(sub, 3)}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold transition-colors cursor-pointer shadow-sm"
                >
                  <CalendarPlus className="w-4 h-4 shrink-0" />
                  <span>Activer 3 mois</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleActivate(sub, 12)}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition-colors cursor-pointer shadow-sm"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Activer 1 an</span>
                </button>

                {st !== 'Bloqué' ? (
                  <button
                    type="button"
                    onClick={() => handleBlock(sub)}
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl border border-red-500/70 text-red-400 text-xs font-bold hover:bg-red-950/60 cursor-pointer"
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
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-3 py-2 rounded-xl border border-[#D4AF37]/50 text-[#CBD5E1] text-xs font-semibold hover:bg-[#1A1A1A] cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-[#FACC15]" />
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
        <div className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#FFFFFF]">
                Demandes commerciales UnivPro (Directeurs &amp; Responsables)
              </h3>
              <p className="text-xs text-[#CBD5E1]">
                Directeurs et promoteurs ayant demandé UnivPro pour leur établissement
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#000000] text-[#FACC15] text-xs font-bold self-start sm:self-auto tabular-nums">
              {(db.contactRequests ?? []).filter((c) => c.status === 'Nouvelle').length} nouvelle(s)
            </span>
          </div>

          <div className="divide-y divide-[#D4AF37]/25">
            {(db.contactRequests ?? []).map((req) => (
              <div
                key={req.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-[#FFFFFF]">
                      {req.schoolName}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#000000] text-[#CBD5E1] font-semibold">
                      {req.establishmentType}
                    </span>
                    <span className="text-[#CBD5E1]">{req.city}</span>
                    {req.estimatedStudents && (
                      <span className="text-[#CBD5E1]">
                        · {req.estimatedStudents}{' '}
                        {req.establishmentType === 'Préscolaire' ? 'enfants' : 'élèves/étudiants'}
                      </span>
                    )}
                    {req.offerSummary && (
                      <span className="px-2 py-0.5 rounded-full bg-[#000000] border border-[#D4AF37] text-[#FACC15] font-semibold">
                        {req.offerSummary}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#CBD5E1]">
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
                        ? 'bg-[#111111] border-emerald-500/70 text-emerald-400'
                        : 'bg-[#000000] text-[#FACC15] border-[#D4AF37]/50'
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

      {/* Rubrique "Changer le mot de passe" Super Administrateur */}
      <div className="bg-[#111111] rounded-2xl border border-[#D4AF37]/60 p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#FACC15] flex items-center gap-2">
              <KeyRound className="w-5 h-5 shrink-0" />
              <span>Changer le mot de passe</span>
            </h3>
            <p className="text-xs text-[#CBD5E1] mt-1">
              Le nouveau mot de passe sera sauvegardé et demandé lors de la prochaine connexion Super Administrateur.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowPwdFields((prev) => !prev)}
            className="min-h-[38px] px-3 rounded-xl border border-[#D4AF37]/50 text-[#FACC15] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#000000] cursor-pointer shrink-0"
          >
            {showPwdFields ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            <span>{showPwdFields ? 'Masquer' : 'Afficher'}</span>
          </button>
        </div>

        {pwdError && (
          <div className="p-3 rounded-xl bg-[#000000] border border-red-500/70 text-red-400 text-xs font-semibold">
            {pwdError}
          </div>
        )}
        {pwdSuccess && (
          <div className="p-3 rounded-xl bg-[#000000] border border-emerald-500/70 text-emerald-400 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{pwdSuccess}</span>
          </div>
        )}

        <form onSubmit={handleSaveSuperAdminPassword} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                Ancien mot de passe *
              </label>
              <input
                type={showPwdFields ? 'text' : 'password'}
                required
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="Ancien mot de passe"
                className="w-full min-h-[46px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/50 focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                Nouveau mot de passe *
              </label>
              <input
                type={showPwdFields ? 'text' : 'password'}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nouveau mot de passe"
                className="w-full min-h-[46px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/50 focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                Confirmer nouveau mot de passe *
              </label>
              <input
                type={showPwdFields ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirmer nouveau mot de passe"
                className="w-full min-h-[46px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/50 focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex-1 max-w-md">
              <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                E-mail de récupération (pour « Mot de passe oublié ? »)
              </label>
              <input
                type="email"
                value={recoveryEmailDraft}
                onChange={(e) => setRecoveryEmailDraft(e.target.value)}
                placeholder="votre@email.com"
                className="w-full min-h-[46px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/50 focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
              />
            </div>
            <button
              type="submit"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[46px] px-6 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#000000] text-sm font-extrabold transition-colors cursor-pointer shadow-sm shrink-0"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Enregistrer</span>
            </button>
          </div>
        </form>
      </div>

      {/* Modal ajout d'un nouvel abonnement établissement */}
      {isAddOpen && (
        <div
          className="fixed inset-0 z-[95] flex flex-col justify-end sm:justify-center items-center bg-[#000000]/85 backdrop-blur-sm p-0 sm:p-4 pb-20 sm:pb-4 overflow-hidden"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-xl max-h-[85vh] sm:max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#111111] border border-[#D4AF37]/50 shadow-2xl overflow-hidden">
            <div className="sticky top-0 z-20 bg-[#000000] px-4 sm:px-6 py-4 flex items-center justify-between border-b-2 border-[#D4AF37]">
              <h3 className="text-base font-bold text-[#FFFFFF]">
                Nouvel abonnement établissement
              </h3>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#CBD5E1] hover:text-[#FFFFFF] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={handleCreateSubscription}
              className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 pb-32"
              style={{ WebkitOverflowScrolling: 'touch' }}
            >
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                  Nom de l'école / institut *
                </label>
                <input
                  type="text"
                  required
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  onFocus={(e) => { setTimeout(() => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300); }}
                  placeholder="Ex. Groupe Scolaire Lumière"
                  className="w-full min-h-[46px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] focus:ring-2 focus:ring-[#FACC15]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                    Type d'établissement *
                  </label>
                  <select
                    value={establishmentType}
                    onChange={(e) =>
                      handleEstablishmentTypeChange(e.target.value as EstablishmentCategory)
                    }
                    onFocus={(e) => { setTimeout(() => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300); }}
                    className="w-full min-h-[46px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] focus:ring-2 focus:ring-[#FACC15]"
                  >
                    <option value="Préscolaire">Préscolaire</option>
                    <option value="École">École</option>
                    <option value="Institut">Institut</option>
                    <option value="Université">Université</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                    Offre choisie *
                  </label>
                  <select
                    value={planDuration}
                    onChange={(e) =>
                      setPlanDuration(e.target.value as SubscriptionPlanDuration)
                    }
                    onFocus={(e) => { setTimeout(() => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300); }}
                    className="w-full min-h-[46px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] focus:ring-2 focus:ring-[#FACC15]"
                  >
                    <option value="Mensuel">Mensuel</option>
                    <option value="Trimestriel">Trimestriel (3 mois)</option>
                    <option value="Annuel">Annuel</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                    Responsable *
                  </label>
                  <input
                    type="text"
                    required
                    value={directorName}
                    onChange={(e) => setDirectorName(e.target.value)}
                    onFocus={(e) => { setTimeout(() => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300); }}
                    placeholder="M. / Mme..."
                    className="w-full min-h-[46px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] focus:ring-2 focus:ring-[#FACC15]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                    Téléphone *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    onFocus={(e) => { setTimeout(() => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300); }}
                    className="w-full min-h-[46px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] focus:ring-2 focus:ring-[#FACC15]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                    Frais d'installation payés
                  </label>
                  <select
                    value={installFeeStatus}
                    onChange={(e) =>
                      setInstallFeeStatus(e.target.value as SubscriptionInstallStatus)
                    }
                    onFocus={(e) => { setTimeout(() => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300); }}
                    className="w-full min-h-[46px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] focus:ring-2 focus:ring-[#FACC15]"
                  >
                    <option value="Non payé">Non</option>
                    <option value="Payé">Oui</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                    Montant installation (FCFA)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={installFeeAmount}
                    placeholder={
                      establishmentType === 'Institut' || establishmentType === 'Université'
                        ? 'Ex. 50000'
                        : 'Ex. 25000'
                    }
                    onChange={(e) => setInstallFeeAmount(sanitizeNumericString(e.target.value))}
                    onFocus={(e) => {
                      if (e.target.value === '0') setInstallFeeAmount('');
                      setTimeout(() => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300);
                    }}
                    className="w-full min-h-[46px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/50 tabular-nums focus:ring-2 focus:ring-[#FACC15]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                    {establishmentType === 'Préscolaire' ? 'Nombre d’enfants' : 'Élèves / Étudiants'}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={studentCount}
                    placeholder={establishmentType === 'Préscolaire' ? 'Ex. 50' : 'Ex. 80'}
                    onChange={(e) => setStudentCount(sanitizeNumericString(e.target.value))}
                    onFocus={(e) => {
                      if (e.target.value === '0') setStudentCount('');
                      setTimeout(() => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300);
                    }}
                    className="w-full min-h-[46px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/50 tabular-nums focus:ring-2 focus:ring-[#FACC15]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                    Montant abonnement (FCFA)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={monthlyAmount}
                    placeholder={
                      establishmentType === 'Institut' || establishmentType === 'Université'
                        ? 'Ex. 50000'
                        : establishmentType === 'Préscolaire'
                        ? 'Ex. 20000'
                        : 'Ex. 25000'
                    }
                    onChange={(e) => setMonthlyAmount(sanitizeNumericString(e.target.value))}
                    onFocus={(e) => {
                      if (e.target.value === '0') setMonthlyAmount('');
                      setTimeout(() => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300);
                    }}
                    className="w-full min-h-[46px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/50 tabular-nums focus:ring-2 focus:ring-[#FACC15]"
                  />
                </div>
              </div>
              {establishmentType === 'Préscolaire' && (
                <div className="p-3 rounded-xl bg-[#000000] border border-[#D4AF37]/70 text-xs text-[#CBD5E1]">
                  <div className="font-bold text-[#FACC15] mb-1">
                    Classes &amp; activités pré-configurées automatiquement :
                  </div>
                  <div>Classes : <strong className="text-[#FFFFFF]">Petite Section, Moyenne Section, Grande Section</strong></div>
                  <div className="mt-0.5">Matières : <strong className="text-[#FFFFFF]">Éveil, Chant, Dessin, Jeux, Langage, Motricité</strong></div>
                </div>
              )}
              <div className="p-3 rounded-xl bg-[#111111] border border-[#D4AF37] text-xs text-[#FACC15] font-semibold">
                L'établissement démarrera automatiquement en période <strong>« En Essai » de 14 jours</strong> avec toutes les fonctionnalités ouvertes.
              </div>

              {/* Sticky footer */}
              <div className="sticky bottom-0 z-20 bg-[#000000] p-4 sm:p-6 border-t border-[#D4AF37]/40 mt-4 -mx-4 sm:-mx-6 -mb-4 sm:-mb-6 pb-6">
                <button
                  type="submit"
                  className="w-full min-h-[52px] rounded-xl bg-[#FACC15] text-[#000000] font-extrabold text-base hover:bg-[#EAB308] cursor-pointer shadow-xl flex items-center justify-center gap-2"
                >
                  <span>Enregistrer l'abonnement</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

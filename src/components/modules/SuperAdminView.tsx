import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  KeyRound,
  Plus,
  Search,
  Unlock,
  Wallet,
  X,
} from 'lucide-react';
import type { CityName, EstablishmentType, PlanCycle, School } from '../../types';
import { formatFCFA } from '../../utils/storage';
import { parseNumericString, sanitizeNumericString } from '../../utils/numberInput';
import { CongoMap } from '../CongoMap';

interface SuperAdminViewProps {
  schools: School[];
  superAdminPassword: string;
  onChangeSuperAdminPassword: (oldPwd: string, newPwd: string) => boolean;
  onActivatePlan: (schoolId: string, cycle: PlanCycle) => void;
  onToggleBlockSchool: (schoolId: string) => void;
  onAddSchool: (school: Omit<School, 'id'>) => void;
  onToast: (msg: string) => void;
}

function getOfferLabel(type: EstablishmentType): string {
  if (type === 'universite' || type === 'institut') {
    return 'Offre 2 Instituts & Universités';
  }
  if (type === 'prescolaire') {
    return 'Offre 3 Préscolaires';
  }
  return 'Offre 1 Écoles';
}

function getTypeLabel(type: EstablishmentType): string {
  if (type === 'universite') return 'Université';
  if (type === 'institut') return 'Institut';
  if (type === 'prescolaire') return 'Préscolaire';
  return 'École';
}

function getSubscriptionAmount(school: School): { amount: number; label: string } {
  if (school.planCycle === 'annuel') {
    return { amount: school.annualFee, label: `${formatFCFA(school.annualFee)} / an` };
  }
  if (school.planCycle === 'trimestriel') {
    return { amount: school.quarterlyFee, label: `${formatFCFA(school.quarterlyFee)} / 3 mois` };
  }
  return { amount: school.monthlyFee, label: `${formatFCFA(school.monthlyFee)} / mois` };
}

function getStatusBadge(status: School['status']): { label: string; cls: string } {
  switch (status) {
    case 'Actif':
      return { label: 'Actif', cls: 'bg-emerald-950 text-emerald-300 border border-emerald-500/40' };
    case 'Essai gratuit 14 jours':
      return { label: 'Essai gratuit 14 jours', cls: 'bg-blue-950 text-sky-300 border border-sky-500/40' };
    case 'En retard':
    case 'En attente':
      return { label: 'En retard', cls: 'bg-amber-950 text-amber-300 border border-amber-500/40' };
    case 'Expiré':
      return { label: 'Expiré', cls: 'bg-red-950 text-red-300 border border-red-500/40' };
    case 'Bloqué':
      return { label: 'Bloqué', cls: 'bg-rose-950 text-rose-200 border border-rose-500/60' };
    default:
      return { label: status, cls: 'bg-slate-800 text-slate-300' };
  }
}

function formatDateFR(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export const SuperAdminView: React.FC<SuperAdminViewProps> = ({
  schools,
  onChangeSuperAdminPassword,
  onActivatePlan,
  onToggleBlockSchool,
  onAddSchool,
  onToast,
}) => {
  const [selectedCity, setSelectedCity] = useState<CityName | 'Toutes'>('Toutes');
  const [selectedType, setSelectedType] = useState<EstablishmentType | 'tous'>('tous');
  const [search, setSearch] = useState('');
  const [detailSchoolId, setDetailSchoolId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  // Rubrique "Changer le mot de passe" (CEO ADM)
  const [oldPwd, setOldPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdMsg, setPwdMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [newSchool, setNewSchool] = useState({
    name: '',
    type: 'ecole' as EstablishmentType,
    city: 'Brazzaville' as CityName,
    district: 'Poto-Poto',
    directorName: '',
    directorPhone: '+242 06 ',
    installPrice: '25000',
    monthlyFee: '25000',
  });

  const filtered = useMemo(() => {
    return schools.filter((s) => {
      const cityOk = selectedCity === 'Toutes' || s.city === selectedCity;
      const typeOk = selectedType === 'tous' || s.type === selectedType;
      const q = search.trim().toLowerCase();
      const searchOk =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.directorName.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q);
      return cityOk && typeOk && searchOk;
    });
  }, [schools, selectedCity, selectedType, search]);

  // KPIs EXCLUSIVEMENT abonnements UnivPro (aucun chiffre interne d'école)
  const activeCount = schools.filter((s) => s.status === 'Actif').length;
  const trialCount = schools.filter((s) => s.status === 'Essai gratuit 14 jours').length;
  const lateCount = schools.filter((s) => s.status === 'En retard' || s.status === 'En attente').length;
  const expiredOrBlockedCount = schools.filter((s) => s.status === 'Expiré' || s.status === 'Bloqué').length;
  const totalUnivProMonthly = schools.reduce((acc, s) => {
    if (s.status !== 'Actif') return acc;
    if (s.planCycle === 'annuel') return acc + Math.round(s.annualFee / 12);
    if (s.planCycle === 'trimestriel') return acc + Math.round(s.quarterlyFee / 3);
    return acc + s.monthlyFee;
  }, 0);

  const detailSchool = schools.find((s) => s.id === detailSchoolId) || null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSchool.name.trim() || !newSchool.directorName.trim()) return;
    const isSup = newSchool.type === 'universite' || newSchool.type === 'institut';
    const isPre = newSchool.type === 'prescolaire';
    const monthly = parseNumericString(newSchool.monthlyFee, isSup ? 50000 : isPre ? 20000 : 25000);
    const install = parseNumericString(newSchool.installPrice, isSup ? 50000 : 25000);
    const today = new Date().toISOString().slice(0, 10);
    const end = new Date();
    end.setDate(end.getDate() + 14);

    onAddSchool({
      name: newSchool.name.trim(),
      type: newSchool.type,
      city: newSchool.city,
      district: newSchool.district.trim() || 'Centre',
      address: `${newSchool.district}, ${newSchool.city}`,
      directorName: newSchool.directorName.trim(),
      directorPhone: newSchool.directorPhone.trim(),
      studentCount: 0,
      teacherCount: 0,
      installPrice: install,
      monthlyFee: monthly,
      quarterlyFee: isSup ? 140000 : isPre ? 55000 : 70000,
      annualFee: isSup ? 500000 : isPre ? 200000 : 250000,
      planCycle: 'mensuel',
      status: 'Essai gratuit 14 jours',
      commissionRate: 0,
      paidThisMonth: 0,
      expectedThisMonth: 0,
      avgGrade: 0,
      examPassRate: 0,
      subscriptionStart: today,
      subscriptionEnd: end.toISOString().slice(0, 10),
      whatsappMain: 'https://chat.whatsapp.com/UnivProCongo',
      accentColor: '#FFD700',
    });
    setShowAdd(false);
    setNewSchool({
      name: '',
      type: 'ecole',
      city: 'Brazzaville',
      district: 'Poto-Poto',
      directorName: '',
      directorPhone: '+242 06 ',
      installPrice: '25000',
      monthlyFee: '25000',
    });
  };

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPwd.length < 4) {
      setPwdMsg({ ok: false, text: 'Le nouveau mot de passe doit contenir au moins 4 caractères.' });
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdMsg({ ok: false, text: 'La confirmation ne correspond pas.' });
      return;
    }
    const ok = onChangeSuperAdminPassword(oldPwd, newPwd);
    if (ok) {
      setPwdMsg({ ok: true, text: 'Mot de passe CEO ADM mis à jour et sauvegardé !' });
      setOldPwd('');
      setNewPwd('');
      setConfirmPwd('');
      onToast('Nouveau mot de passe Super Administrateur sauvegardé.');
    } else {
      setPwdMsg({ ok: false, text: 'Ancien mot de passe incorrect.' });
    }
  };

  return (
    <div className="space-y-5">
      {/* Bannière stricte de confidentialité */}
      <div className="rounded-2xl border border-[#FFD700]/35 bg-[#0B0D12] px-4 py-3 text-xs text-slate-300">
        <strong className="text-[#FFD700]">Espace CEO ADM — Abonnements UnivPro uniquement.</strong>{' '}
        Les données internes des écoles (élèves, notes, bulletins, finances scolaires, salaires, discipline) restent strictement confidentielles.
      </div>

      {/* KPIs Abonnements UnivPro */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded-2xl border border-[#FFD700]/30 bg-[#0B0D12] p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
            <span>Total abonnées</span>
            <Building2 className="h-4 w-4 text-[#FFD700]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-white tabular-nums">{schools.length}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">Écoles, univ., instituts, préscolaires</p>
        </div>

        <div className="rounded-2xl border border-emerald-500/35 bg-[#031B12]/80 p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-300">
            <span>Actifs</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-emerald-300 tabular-nums">{activeCount}</p>
          <p className="mt-0.5 text-[11px] text-sky-300">+ {trialCount} essai gratuit 14j</p>
        </div>

        <div className="rounded-2xl border border-amber-500/35 bg-amber-950/35 p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-amber-300">
            <span>En retard</span>
            <Clock className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-amber-300 tabular-nums">{lateCount}</p>
          <p className="mt-0.5 text-[11px] text-amber-200/80">Relance recommandée</p>
        </div>

        <div className="rounded-2xl border border-red-500/35 bg-red-950/35 p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-red-300">
            <span>Expirés / Bloqués</span>
            <AlertTriangle className="h-4 w-4 text-red-400" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-red-300 tabular-nums">{expiredOrBlockedCount}</p>
          <p className="mt-0.5 text-[11px] text-red-200/80">Accès suspendable</p>
        </div>

        <div className="col-span-2 rounded-2xl border border-[#FFD700]/40 bg-[#081226] p-4 lg:col-span-1">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
            <span>Encaissé par UnivPro</span>
            <Wallet className="h-4 w-4 text-[#FFD700]" />
          </div>
          <p className="mt-2 text-lg font-extrabold text-[#FFD700] tabular-nums">
            {formatFCFA(totalUnivProMonthly)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">Abonnements / mois</p>
        </div>
      </div>

      {/* Carte du Congo */}
      <CongoMap schools={schools} selectedCity={selectedCity} onSelectCity={setSelectedCity} />

      {/* Liste des abonnements uniquement */}
      <div className="rounded-2xl border border-[#FFD700]/35 bg-[#081226]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-4 sm:p-5">
          <div>
            <h2 className="text-base font-extrabold text-[#FFD700]">
              Gestion des abonnements UnivPro ({filtered.length})
            </h2>
            <p className="text-xs text-slate-400">
              Offre 1 Écoles · Offre 2 Instituts &amp; Universités · Offre 3 Préscolaires
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value as EstablishmentType | 'tous')}
              className="rounded-lg border border-[#FFD700]/35 bg-[#05070B] px-2.5 py-2 text-xs font-bold text-[#FFD700]"
            >
              <option value="tous">Tous types</option>
              <option value="ecole">École</option>
              <option value="institut">Institut</option>
              <option value="universite">Université</option>
              <option value="prescolaire">Préscolaire</option>
            </select>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher..."
                className="w-40 rounded-lg border border-white/15 bg-[#05070B] py-2 pl-8 pr-3 text-xs text-white focus:border-[#FFD700] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#FFD700] px-3.5 py-2 text-xs font-extrabold text-[#05070B] hover:bg-[#FFE44D]"
            >
              <Plus className="h-4 w-4" /> Ajouter
            </button>
          </div>
        </div>

        <div className="divide-y divide-white/10">
          {filtered.map((s) => {
            const badge = getStatusBadge(s.status);
            const sub = getSubscriptionAmount(s);
            const isBlocked = s.status === 'Bloqué';
            return (
              <div
                key={s.id}
                className="flex flex-col justify-between gap-3 px-4 py-4 transition hover:bg-[#0D1F42]/60 sm:px-5 lg:flex-row lg:items-center"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold text-white">{s.name}</span>
                    <span className="rounded-md bg-[#FFD700]/15 px-2 py-0.5 text-[10px] font-bold uppercase text-[#FFD700]">
                      {getTypeLabel(s.type)}
                    </span>
                    <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">
                    Directeur : <strong>{s.directorName}</strong> · Tél : {s.directorPhone} ·{' '}
                    <span className="text-[#FFD700]">{s.city}</span>
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {getOfferLabel(s.type)} · Type : <strong className="capitalize text-slate-200">{s.planCycle}</strong> ·{' '}
                    Inscrit / Début : {formatDateFR(s.subscriptionStart)} · Fin :{' '}
                    <strong className="text-[#FFD700]">{formatDateFR(s.subscriptionEnd)}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                  <div className="mr-2 text-left tabular-nums lg:text-right">
                    <p className="text-[10px] uppercase text-slate-400">Montant UnivPro</p>
                    <p className="text-sm font-extrabold text-[#FFD700]">{sub.label}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleBlockSchool(s.id)}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-bold transition ${
                      isBlocked
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'border border-red-500/45 bg-red-950/60 text-red-200 hover:bg-red-900/70'
                    }`}
                  >
                    {isBlocked ? <Unlock className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
                    {isBlocked ? 'Débloquer' : 'Bloquer'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setDetailSchoolId(s.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#FFD700]/45 bg-[#05070B] px-3 py-2 text-xs font-bold text-[#FFD700] hover:bg-[#112C5E]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Voir détails abonnement
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Rubrique "Changer le mot de passe" (CEO ADM) */}
      <div className="rounded-2xl border border-[#FFD700]/35 bg-[#081226] p-5">
        <h3 className="flex items-center gap-2 text-base font-extrabold text-[#FFD700]">
          <KeyRound className="h-4 w-4" /> Changer le mot de passe (CEO ADM)
        </h3>
        <form onSubmit={handlePasswordChange} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
          <input
            type="password"
            required
            value={oldPwd}
            onChange={(e) => setOldPwd(e.target.value)}
            placeholder="Ancien mot de passe"
            className="rounded-xl border border-white/20 bg-[#05070B] px-3 py-2 text-xs text-white focus:border-[#FFD700] focus:outline-none"
          />
          <input
            type="password"
            required
            value={newPwd}
            onChange={(e) => setNewPwd(e.target.value)}
            placeholder="Nouveau mot de passe"
            className="rounded-xl border border-white/20 bg-[#05070B] px-3 py-2 text-xs text-white focus:border-[#FFD700] focus:outline-none"
          />
          <input
            type="password"
            required
            value={confirmPwd}
            onChange={(e) => setConfirmPwd(e.target.value)}
            placeholder="Confirmer nouveau mot de passe"
            className="rounded-xl border border-white/20 bg-[#05070B] px-3 py-2 text-xs text-white focus:border-[#FFD700] focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#FFD700] px-4 py-2 text-xs font-extrabold text-[#05070B] hover:bg-[#FFE44D]"
          >
            Enregistrer
          </button>
        </form>
        {pwdMsg && (
          <p className={`mt-2 text-xs font-bold ${pwdMsg.ok ? 'text-emerald-300' : 'text-red-400'}`}>
            {pwdMsg.text}
          </p>
        )}
      </div>

      {/* MODALE DÉTAILS ABONNEMENT UNIVPRO (aucune donnée interne d'école) */}
      {detailSchool && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#FFD700]/45 bg-[#081226] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase text-[#FFD700]">
                  Détails abonnement · {getOfferLabel(detailSchool.type)}
                </p>
                <h3 className="mt-0.5 text-xl font-extrabold text-white">{detailSchool.name}</h3>
                <p className="text-xs text-slate-400">
                  {getTypeLabel(detailSchool.type)} · {detailSchool.city}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailSchoolId(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-[#05070B] p-3">
                <p className="text-xs text-slate-400">Directeur / Responsable</p>
                <p className="font-bold text-white">{detailSchool.directorName}</p>
                <p className="text-xs text-[#FFD700]">{detailSchool.directorPhone}</p>
              </div>
              <div className="rounded-xl bg-[#05070B] p-3">
                <p className="text-xs text-slate-400">Dates abonnement</p>
                <p className="text-xs font-bold text-white">
                  Début : {formatDateFR(detailSchool.subscriptionStart)}
                </p>
                <p className="text-xs font-bold text-[#FFD700]">
                  Fin : {formatDateFR(detailSchool.subscriptionEnd)}
                </p>
              </div>
              <div className="rounded-xl bg-[#0A1D42] p-3">
                <p className="text-xs text-blue-200">Installation (1 fois)</p>
                <p className="font-extrabold text-[#FFD700] tabular-nums">
                  {formatFCFA(detailSchool.installPrice)}
                </p>
              </div>
              <div className="rounded-xl bg-[#0A1D42] p-3">
                <p className="text-xs text-blue-200">Abonnement actuel</p>
                <p className="font-extrabold text-white tabular-nums">
                  {getSubscriptionAmount(detailSchool).label}
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-[#FFD700]/30 bg-[#05070B] p-4">
              <p className="text-xs font-bold uppercase text-slate-400">Activer un abonnement</p>
              <div className="mt-2.5 grid grid-cols-3 gap-2 text-xs tabular-nums">
                <div className="rounded-lg bg-[#081226] p-2.5">
                  <p className="text-slate-400">1 mois</p>
                  <p className="font-extrabold text-white">{formatFCFA(detailSchool.monthlyFee)}</p>
                </div>
                <div className="rounded-lg bg-[#081226] p-2.5">
                  <p className="text-slate-400">3 mois</p>
                  <p className="font-extrabold text-sky-300">{formatFCFA(detailSchool.quarterlyFee)}</p>
                </div>
                <div className="rounded-lg bg-[#081226] p-2.5">
                  <p className="text-slate-400">1 an</p>
                  <p className="font-extrabold text-[#FFD700]">{formatFCFA(detailSchool.annualFee)}</p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onActivatePlan(detailSchool.id, 'mensuel')}
                  className="flex-1 whitespace-nowrap rounded-lg bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  Activer 1 mois
                </button>
                <button
                  type="button"
                  onClick={() => onActivatePlan(detailSchool.id, 'trimestriel')}
                  className="flex-1 whitespace-nowrap rounded-lg bg-blue-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-blue-700"
                >
                  Activer 3 mois
                </button>
                <button
                  type="button"
                  onClick={() => onActivatePlan(detailSchool.id, 'annuel')}
                  className="flex-1 whitespace-nowrap rounded-lg bg-[#FFD700] px-3 py-2.5 text-xs font-extrabold text-[#05070B] hover:bg-[#FFE44D]"
                >
                  Activer 1 an
                </button>
              </div>
              <p className="mt-2.5 text-[11px] text-slate-300">
                Statut :{' '}
                <strong className="text-[#FFD700]">{getStatusBadge(detailSchool.status).label}</strong> ·
                Début {formatDateFR(detailSchool.subscriptionStart)} · Fin{' '}
                {formatDateFR(detailSchool.subscriptionEnd)}
              </p>
            </div>

            <div className="mt-4 flex flex-wrap justify-between gap-2">
              <button
                type="button"
                onClick={() => onToggleBlockSchool(detailSchool.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold ${
                  detailSchool.status === 'Bloqué'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-red-700 text-white hover:bg-red-800'
                }`}
              >
                {detailSchool.status === 'Bloqué' ? (
                  <>
                    <Unlock className="h-3.5 w-3.5" /> Débloquer l&apos;accès
                  </>
                ) : (
                  <>
                    <Ban className="h-3.5 w-3.5" /> Bloquer l&apos;école
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setDetailSchoolId(null)}
                className="rounded-lg bg-white/10 px-4 py-2 text-xs font-bold text-white"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODALE AJOUT ABONNÉ */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-[#FFD700]/40 bg-[#081226] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#FFD700]">Ajouter un établissement abonné</h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-4 space-y-3">
              <input
                required
                value={newSchool.name}
                onChange={(e) => setNewSchool({ ...newSchool, name: e.target.value })}
                placeholder="Nom de l'établissement *"
                className="w-full rounded-xl border border-white/20 bg-[#05070B] px-3 py-2 text-sm text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={newSchool.type}
                  onChange={(e) => setNewSchool({ ...newSchool, type: e.target.value as EstablishmentType })}
                  className="rounded-xl border border-white/20 bg-[#05070B] px-3 py-2 text-sm text-white"
                >
                  <option value="ecole">École (Offre 1)</option>
                  <option value="institut">Institut (Offre 2)</option>
                  <option value="universite">Université (Offre 2)</option>
                  <option value="prescolaire">Préscolaire (Offre 3)</option>
                </select>
                <select
                  value={newSchool.city}
                  onChange={(e) => setNewSchool({ ...newSchool, city: e.target.value as CityName })}
                  className="rounded-xl border border-white/20 bg-[#05070B] px-3 py-2 text-sm text-white"
                >
                  <option value="Brazzaville">Brazzaville</option>
                  <option value="Pointe-Noire">Pointe-Noire</option>
                  <option value="Dolisie">Dolisie</option>
                </select>
              </div>
              <input
                required
                value={newSchool.directorName}
                onChange={(e) => setNewSchool({ ...newSchool, directorName: e.target.value })}
                placeholder="Nom du Directeur / Recteur *"
                className="w-full rounded-xl border border-white/20 bg-[#05070B] px-3 py-2 text-sm text-white"
              />
              <input
                required
                value={newSchool.directorPhone}
                onChange={(e) => setNewSchool({ ...newSchool, directorPhone: e.target.value })}
                placeholder="Téléphone Directeur"
                className="w-full rounded-xl border border-white/20 bg-[#05070B] px-3 py-2 text-sm text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  inputMode="numeric"
                  value={newSchool.installPrice}
                  onChange={(e) => setNewSchool({ ...newSchool, installPrice: sanitizeNumericString(e.target.value) })}
                  placeholder="Installation FCFA"
                  className="rounded-xl border border-white/20 bg-[#05070B] px-2.5 py-2 text-sm text-white"
                />
                <input
                  inputMode="numeric"
                  value={newSchool.monthlyFee}
                  onChange={(e) => setNewSchool({ ...newSchool, monthlyFee: sanitizeNumericString(e.target.value) })}
                  placeholder="Mensuel FCFA"
                  className="rounded-xl border border-white/20 bg-[#05070B] px-2.5 py-2 text-sm text-white"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-[#FFD700] py-2.5 text-sm font-extrabold text-[#05070B]"
              >
                Créer (Essai gratuit 14 jours)
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

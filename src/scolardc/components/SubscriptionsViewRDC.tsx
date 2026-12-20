import React, {useState} from 'react';
import {
  Ban,
  CheckCircle2,
  Crown,
  Plus,
  RefreshCcw,
  Unlock,
  X,
} from 'lucide-react';
import {formatDateFR, formatDual} from '../currency';
import {addDaysISO, addMonthsISO, getRDCSubscriptionAccess} from '../storage';
import type {
  RDCAppDatabase,
  RDCEstablishmentKind,
  RDCSubscription,
} from '../types';

interface SubscriptionsViewRDCProps {
  db: RDCAppDatabase;
  onUpdateExchangeRate: (nextRate: number) => void;
  onUpdateSubscription: (sub: RDCSubscription) => void;
  onAddSubscription: (sub: RDCSubscription) => void;
}

export const SubscriptionsViewRDC: React.FC<SubscriptionsViewRDCProps> = ({
  db,
  onUpdateExchangeRate,
  onUpdateSubscription,
  onAddSubscription,
}) => {
  const rate = db.exchangeRate;
  const [rateDraft, setRateDraft] = useState(String(rate));
  const [isAddOpen, setIsAddOpen] = useState(false);

  const [schoolName, setSchoolName] = useState('');
  const [kind, setKind] = useState<RDCEstablishmentKind>('ecole');
  const [city, setCity] = useState('Kinshasa');
  const [directorName, setDirectorName] = useState('');
  const [phone, setPhone] = useState('+243 81 ');
  const [installAmount, setInstallAmount] = useState(100);
  const [installPaid, setInstallPaid] = useState(false);

  const handleSaveRate = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Math.max(100, Math.round(Number(rateDraft) || 0));
    onUpdateExchangeRate(parsed);
    setRateDraft(String(parsed));
  };

  const handleActivate = (sub: RDCSubscription, months: 1 | 12) => {
    const access = getRDCSubscriptionAccess(sub);
    const today = new Date().toISOString().slice(0, 10);
    const base =
      access.effectiveStatus === 'Actif' && sub.paidEndDate
        ? sub.paidEndDate
        : today;
    const nextEnd = addMonthsISO(base, months);
    onUpdateSubscription({
      ...sub,
      status: 'Actif',
      planDuration: months === 12 ? 'Annuel' : 'Mensuel',
      paidEndDate: nextEnd,
    });
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolName.trim() || !directorName.trim()) return;
    const today = new Date().toISOString().slice(0, 10);
    onAddSubscription({
      id: `rdc-sub-${Date.now()}`,
      schoolName: schoolName.trim(),
      kind,
      city: city.trim() || 'Kinshasa',
      directorName: directorName.trim(),
      phone: phone.trim(),
      planDuration: 'Mensuel',
      monthlyPriceUSD: kind === 'institut' ? 50 : 30,
      annualPriceUSD: kind === 'institut' ? 500 : 300,
      installFeePaid: installPaid,
      installFeeAmountUSD: Math.max(0, Number(installAmount) || (kind === 'institut' ? 200 : 100)),
      trialStartDate: today,
      trialEndDate: addDaysISO(today, 14),
      status: 'En Essai',
    });
    setSchoolName('');
    setDirectorName('');
    setIsAddOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#0B6B4A] text-white rounded-3xl p-6 border-b-4 border-[#F2B705] shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F2B705]">
            <Crown className="w-4 h-4" />
            <span>Pasteur Josué · Super Admin ScolaRDC</span>
          </div>
          <h2 className="text-2xl font-bold mt-1">
            Abonnements, Essais 14 jours &amp; Taux USD / CDF
          </h2>
          <p className="text-xs text-emerald-100 mt-1">
            École : 30 $/mois · 300 $/an · Install. 80–120 $ | Institut : 50 $/mois · 500 $/an · Install. 150–250 $
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          className="inline-flex items-center gap-2 min-h-[46px] px-4 rounded-xl bg-[#F2B705] text-[#073B2A] font-bold text-sm hover:bg-[#d9a304] shadow-sm cursor-pointer shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Nouvel établissement (Essai 14 j)</span>
        </button>
      </div>

      {/* Réglage du taux de change global par le Pasteur Josué */}
      <form
        onSubmit={handleSaveRate}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-[#0B6B4A]/30 shadow-sm p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4"
      >
        <div className="space-y-1">
          <div className="text-sm font-bold text-[#0B6B4A] dark:text-[#F2B705]">
            Taux de change global USD → CDF (modifiable uniquement par le Pasteur Josué)
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Taux de référence par défaut : 1 USD = 2 267 CDF. S'applique automatiquement à toute l'application.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <span className="text-sm font-bold">1 USD =</span>
          <input
            type="number"
            min={100}
            step={1}
            value={rateDraft}
            onChange={(e) => setRateDraft(e.target.value)}
            className="w-32 min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-bold tabular-nums focus:outline-none focus:border-[#0B6B4A]"
          />
          <span className="text-sm font-bold">CDF</span>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-[#0B6B4A] hover:bg-[#085038] text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            <RefreshCcw className="w-4 h-4 text-[#F2B705]" />
            <span>Appliquer</span>
          </button>
        </div>
      </form>

      {/* Tableau des établissements */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0B6B4A] text-white text-xs uppercase tracking-wide border-b-2 border-[#F2B705]">
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Établissement</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Statut</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Jours restants</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Installation</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Tarif Mensuel / Annuel</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap text-right">Actions Pasteur Josué</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs tabular-nums">
              {db.subscriptions.map((sub) => {
                const access = getRDCSubscriptionAccess(sub);
                const badge =
                  access.effectiveStatus === 'Actif'
                    ? 'bg-emerald-100 text-[#0B6B4A]'
                    : access.effectiveStatus === 'En Essai'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-red-100 text-red-700';
                return (
                  <tr key={sub.id} className="hover:bg-[#0B6B4A]/5 dark:hover:bg-slate-800/40">
                    <td className="py-4 px-4 whitespace-nowrap">
                      <div className="font-bold text-sm text-[#0B6B4A] dark:text-white">
                        {sub.schoolName}
                      </div>
                      <div className="text-slate-500">
                        {sub.kind === 'institut' ? 'Institut / Université' : 'École'} · {sub.city} · {sub.phone}
                      </div>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span className={`px-2.5 py-1 rounded-full font-bold ${badge}`}>
                        {access.effectiveStatus}
                      </span>
                      <div className="text-[11px] text-slate-500 mt-1">
                        Fin : {formatDateFR(access.activeEndDate)}
                      </div>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap font-bold">
                      <span className={access.daysRemaining <= 3 ? 'text-red-600' : 'text-emerald-700'}>
                        {access.daysRemaining} jour{access.daysRemaining > 1 ? 's' : ''}
                      </span>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap space-y-1">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSubscription({
                            ...sub,
                            installFeePaid: !sub.installFeePaid,
                          })
                        }
                        className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                          sub.installFeePaid
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        Payés : {sub.installFeePaid ? 'Oui' : 'Non'}
                      </button>
                      <div className="font-bold">
                        {formatDual(sub.installFeeAmountUSD, rate)}
                      </div>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <div>Mensuel : <strong>{formatDual(sub.monthlyPriceUSD, rate)}</strong></div>
                      <div>Annuel : <strong>{formatDual(sub.annualPriceUSD, rate)}</strong></div>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleActivate(sub, 1)}
                          className="min-h-[38px] px-3 rounded-xl bg-[#F2B705] hover:bg-[#d9a304] text-[#073B2A] font-bold cursor-pointer shadow-sm"
                        >
                          Activer 1 mois
                        </button>
                        <button
                          type="button"
                          onClick={() => handleActivate(sub, 12)}
                          className="inline-flex items-center gap-1 min-h-[38px] px-3 rounded-xl bg-[#0B6B4A] hover:bg-[#085038] text-white font-bold cursor-pointer shadow-sm"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#F2B705]" />
                          <span>Activer 1 an</span>
                        </button>
                        {access.effectiveStatus !== 'Bloqué' ? (
                          <button
                            type="button"
                            onClick={() => onUpdateSubscription({...sub, status: 'Bloqué'})}
                            className="inline-flex items-center gap-1 min-h-[38px] px-2.5 rounded-xl border border-red-300 text-red-600 font-bold cursor-pointer"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>Bloquer</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleActivate(sub, 1)}
                            className="inline-flex items-center gap-1 min-h-[38px] px-2.5 rounded-xl bg-[#0B6B4A] hover:bg-[#085038] text-white font-bold cursor-pointer"
                          >
                            <Unlock className="w-3.5 h-3.5 text-[#F2B705]" />
                            <span>Débloquer</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal création nouvel établissement */}
      {isAddOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="bg-[#0B6B4A] px-6 py-4 flex items-center justify-between border-b-4 border-[#F2B705]">
              <h3 className="text-base font-bold text-white">Nouvel établissement (Essai 14 jours)</h3>
              <button type="button" onClick={() => setIsAddOpen(false)} className="text-emerald-100 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1">Nom de l'établissement *</label>
                <input
                  type="text"
                  required
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="Ex. Groupe Scolaire Mont-Amba"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Type</label>
                  <select
                    value={kind}
                    onChange={(e) => {
                      const next = e.target.value as RDCEstablishmentKind;
                      setKind(next);
                      setInstallAmount(next === 'institut' ? 200 : 100);
                    }}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  >
                    <option value="ecole">École (30 $/mois · 300 $/an)</option>
                    <option value="institut">Institut (50 $/mois · 500 $/an)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Ville</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Responsable *</label>
                  <input
                    type="text"
                    required
                    value={directorName}
                    onChange={(e) => setDirectorName(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Téléphone</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">
                    Installation ({kind === 'institut' ? '150–250 $' : '80–120 $'})
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={installAmount}
                    onChange={(e) => setInstallAmount(Number(e.target.value) || 0)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Frais d'installation payés</label>
                  <select
                    value={installPaid ? 'oui' : 'non'}
                    onChange={(e) => setInstallPaid(e.target.value === 'oui')}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  >
                    <option value="non">Non</option>
                    <option value="oui">Oui</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="w-full min-h-[48px] rounded-xl bg-[#0B6B4A] hover:bg-[#085038] text-white font-bold text-sm shadow-sm cursor-pointer"
              >
                Créer en Essai gratuit (14 jours)
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

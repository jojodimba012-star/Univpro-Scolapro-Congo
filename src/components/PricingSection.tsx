import React, {useState} from 'react';
import {Building2, Check, GraduationCap, Smartphone} from 'lucide-react';
import {formatFCFA} from '../utils/pdfGenerator';

type BillingDuration = 'mensuel' | 'trimestriel' | 'annuel';

interface TierOption {
  id: string;
  label: string;
  monthlyPrice: number;
}

interface PricingPlan {
  id: 'ecoles' | 'instituts';
  badge: string;
  title: string;
  subtitle: string;
  installFee: number;
  baseSummary: string;
  tiers: TierOption[];
  features: string[];
}

const PLANS: PricingPlan[] = [
  {
    id: 'ecoles',
    badge: 'OFFRE A · ÉCOLES',
    title: 'Pour les Écoles (Primaire, Collège, Lycée)',
    subtitle: 'À partir de 50 élèves · Tarif progressif selon l’effectif',
    installFee: 40000,
    baseSummary: 'À partir de 50 élèves : 50 000 FCFA / mois',
    tiers: [
      {id: 'e-50', label: 'À partir de 50 élèves', monthlyPrice: 50000},
      {id: 'e-100', label: '51 à 100 élèves', monthlyPrice: 75000},
      {id: 'e-200', label: '101 à 200 élèves', monthlyPrice: 100000},
      {id: 'e-500', label: '201 à 500 élèves', monthlyPrice: 130000},
      {id: 'e-500p', label: 'Plus de 500 élèves', monthlyPrice: 150000},
    ],
    features: [
      'Inscriptions internes, dossiers élèves & photos',
      'Gestion des classes, notes et bulletins PDF automatiques',
      'Suivi scolarité, recettes, dépenses & reçus PDF',
      'Emplois du temps, présences & application mobile hors-ligne',
    ],
  },
  {
    id: 'instituts',
    badge: 'OFFRE B · INSTITUTS & UNIVERSITÉS',
    title: 'Pour les Instituts / Universités',
    subtitle: 'À partir de 50 étudiants · Multi-filières & enseignement supérieur',
    installFee: 60000,
    baseSummary: 'À partir de 50 étudiants : 75 000 FCFA / mois',
    tiers: [
      {id: 'i-50', label: 'À partir de 50 étudiants', monthlyPrice: 75000},
      {id: 'i-100', label: '51 à 100 étudiants', monthlyPrice: 100000},
      {id: 'i-200', label: '101 à 200 étudiants', monthlyPrice: 130000},
      {id: 'i-500', label: '201 à 500 étudiants', monthlyPrice: 170000},
      {id: 'i-500p', label: 'Plus de 500 étudiants', monthlyPrice: 200000},
    ],
    features: [
      'Gestion avancée des filières BTS, Licences & Bachelors',
      'Portails Recteur, Secrétaire, Comptable, Enseignants & Étudiants',
      'Bulletins semestriels/trimestriels & reçus financiers PDF',
      'Fonctionne sur Android, iPhone & ordinateur même sans internet',
    ],
  },
];

const DURATIONS: {
  id: BillingDuration;
  label: string;
  sublabel: string;
  months: number;
  discountRate: number;
}[] = [
  {id: 'mensuel', label: 'Mensuel', sublabel: 'Prix de base', months: 1, discountRate: 0},
  {id: 'trimestriel', label: 'Trimestriel (3 mois)', sublabel: '-5%', months: 3, discountRate: 0.05},
  {id: 'annuel', label: 'Année scolaire (9 mois)', sublabel: '-10%', months: 9, discountRate: 0.1},
];

interface PricingSectionProps {
  onChooseOffer: (offerSummary: string) => void;
}

export const PricingSection: React.FC<PricingSectionProps> = ({onChooseOffer}) => {
  const [selectedTiers, setSelectedTiers] = useState<Record<'ecoles' | 'instituts', string>>({
    ecoles: 'e-50',
    instituts: 'i-50',
  });
  const [selectedDurations, setSelectedDurations] = useState<
    Record<'ecoles' | 'instituts', BillingDuration>
  >({
    ecoles: 'mensuel',
    instituts: 'mensuel',
  });

  const calculatePricing = (baseMonthly: number, durationId: BillingDuration) => {
    const dur = DURATIONS.find((d) => d.id === durationId) ?? DURATIONS[0];
    const rawTotal = baseMonthly * dur.months;
    const totalToPay = Math.round(rawTotal * (1 - dur.discountRate));
    const effectiveMonthly = Math.round(totalToPay / dur.months);
    const savings = rawTotal - totalToPay;
    return {dur, totalToPay, effectiveMonthly, savings};
  };

  return (
    <section
      id="tarifs"
      className="max-w-7xl mx-auto w-full px-4 sm:px-6 pb-14 space-y-6"
    >
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0A1931] dark:bg-[#162C52] border border-[#D4AF37]/50 text-[#D4AF37] text-xs font-bold">
          <span>Tarifs &amp; Nos Offres UnivPro</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-[#0A1931] dark:text-white">
          Des tarifs adaptés à chaque école et institut au Congo
        </h2>
        <p className="text-sm sm:text-base font-semibold text-[#B59024] dark:text-[#D4AF37] flex items-center justify-center gap-2">
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>
            Moins cher qu'un logiciel classique à 150 000 FCFA par mois, et utilisable sur téléphone.
          </span>
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {PLANS.map((plan) => {
          const activeTier =
            plan.tiers.find((t) => t.id === selectedTiers[plan.id]) ?? plan.tiers[0];
          const activeDuration = selectedDurations[plan.id];
          const {dur, totalToPay, effectiveMonthly, savings} = calculatePricing(
            activeTier.monthlyPrice,
            activeDuration
          );
          const Icon = plan.id === 'ecoles' ? Building2 : GraduationCap;

          const offerSummary = `${plan.title} | Palier : ${activeTier.label} | Durée : ${dur.label} | Abonnement : ${formatFCFA(totalToPay)} (${formatFCFA(effectiveMonthly)} / mois) | Installation unique : ${formatFCFA(plan.installFee)}`;

          return (
            <div
              key={plan.id}
              className={`rounded-2xl border p-6 sm:p-7 flex flex-col justify-between space-y-6 transition-colors ${
                plan.id === 'instituts'
                  ? 'bg-[#0A1931] text-white border-[#D4AF37] shadow-xl'
                  : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-200 dark:border-slate-800 shadow-sm'
              }`}
            >
              <div className="space-y-5">
                {/* En-tête de l'offre */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-[#D4AF37] tracking-wide">
                      {plan.badge}
                    </div>
                    <h3 className="text-xl font-bold mt-1 leading-snug">{plan.title}</h3>
                    <p
                      className={`text-xs mt-1 ${
                        plan.id === 'instituts'
                          ? 'text-slate-300'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {plan.subtitle}
                    </p>
                  </div>
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                      plan.id === 'instituts'
                        ? 'bg-[#D4AF37] text-[#0A1931]'
                        : 'bg-[#0A1931] dark:bg-[#162C52] text-[#D4AF37] border border-[#D4AF37]/40'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                </div>

                {/* Frais d'installation unique */}
                <div
                  className={`rounded-xl p-3.5 border flex items-center justify-between gap-3 ${
                    plan.id === 'instituts'
                      ? 'bg-white/5 border-white/15'
                      : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="text-xs font-semibold opacity-80">
                      Frais d'installation unique
                    </div>
                    <div className="text-[13px] opacity-70">
                      Configuration, logos &amp; prise en main
                    </div>
                  </div>
                  <div className="text-base sm:text-lg font-bold text-[#B59024] dark:text-[#D4AF37] tabular-nums shrink-0">
                    {formatFCFA(plan.installFee)}
                  </div>
                </div>

                {/* Paliers progressifs selon l'effectif */}
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider opacity-75">
                    1. Choisissez votre tranche d'effectif :
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {plan.tiers.map((tier) => {
                      const isSelected = tier.id === activeTier.id;
                      return (
                        <button
                          key={tier.id}
                          type="button"
                          onClick={() =>
                            setSelectedTiers((prev) => ({...prev, [plan.id]: tier.id}))
                          }
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 text-xs sm:text-sm transition-all cursor-pointer ${
                            isSelected
                              ? plan.id === 'instituts'
                                ? 'bg-[#D4AF37] text-[#0A1931] border-[#D4AF37] font-bold'
                                : 'bg-[#0A1931] dark:bg-[#162C52] text-white border-[#D4AF37] font-bold'
                              : plan.id === 'instituts'
                              ? 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
                              : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-[#0A1931]/40 dark:hover:border-[#D4AF37]/50'
                          }`}
                        >
                          <span>{tier.label}</span>
                          <span className="tabular-nums font-bold shrink-0">
                            {formatFCFA(tier.monthlyPrice)} / mois
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Durée d'abonnement avec calcul automatique */}
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider opacity-75">
                    2. Durée d'abonnement (calcul automatique) :
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {DURATIONS.map((d) => {
                      const active = d.id === activeDuration;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() =>
                            setSelectedDurations((prev) => ({...prev, [plan.id]: d.id}))
                          }
                          className={`min-h-[54px] px-2 py-2 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center ${
                            active
                              ? 'bg-[#D4AF37] text-[#0A1931] border-[#D4AF37] font-bold shadow-sm'
                              : plan.id === 'instituts'
                              ? 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
                              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-[#0A1931]/40'
                          }`}
                        >
                          <span className="text-[13px] sm:text-xs font-bold leading-tight">
                            {d.label}
                          </span>
                          <span
                            className={`text-[12px] mt-0.5 font-semibold ${
                              active
                                ? 'text-[#0A1931]'
                                : d.discountRate > 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'opacity-70'
                            }`}
                          >
                            {d.sublabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Résumé calculé : Total à payer & Prix par mois */}
                <div
                  className={`rounded-2xl p-4 border-2 ${
                    plan.id === 'instituts'
                      ? 'bg-[#12284B] border-[#D4AF37]/70'
                      : 'bg-[#0A1931] text-white border-[#D4AF37]'
                  }`}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <div className="text-xs text-slate-300">Total à payer ({dur.label})</div>
                      <div className="text-2xl sm:text-3xl font-bold text-[#D4AF37] tabular-nums mt-0.5">
                        {formatFCFA(totalToPay)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-slate-300">Prix par mois</div>
                      <div className="text-base sm:text-lg font-bold text-white tabular-nums">
                        {formatFCFA(effectiveMonthly)} / mois
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 pt-2 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                    <span>+ Installation unique : {formatFCFA(plan.installFee)}</span>
                    {savings > 0 && (
                      <span className="text-emerald-400 font-bold tabular-nums">
                        Économie : -{formatFCFA(savings)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Inclus */}
                <ul className="space-y-2 text-xs">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                      <span
                        className={
                          plan.id === 'instituts'
                            ? 'text-slate-200'
                            : 'text-slate-600 dark:text-slate-300'
                        }
                      >
                        {feat}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onChooseOffer(offerSummary)}
                className={`w-full min-h-[50px] rounded-xl font-bold text-sm transition-colors cursor-pointer ${
                  plan.id === 'instituts'
                    ? 'bg-[#D4AF37] text-[#0A1931] hover:bg-[#E5C158]'
                    : 'bg-[#0A1931] dark:bg-[#162C52] dark:border dark:border-[#D4AF37]/60 text-[#D4AF37] hover:bg-[#12284B] dark:hover:bg-[#1E3B6E]'
                }`}
              >
                Choisir cette offre
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};

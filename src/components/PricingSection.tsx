import React, {useState} from 'react';
import {Baby, Check, GraduationCap, School, ShieldCheck} from 'lucide-react';

interface PricingOfferData {
  id: 'ecoles' | 'instituts_universites' | 'prescolaires';
  filterLabel: string;
  title: string;
  subtitle: string;
  installationPrice: string;
  trainingSuffix: string;
  monthlyPrice: string;
  quarterlyPrice: string;
  quarterlyOldPrice: string;
  annualPrice: string;
  annualOldPrice: string;
  offerSummary: string;
  icon: React.ComponentType<{className?: string}>;
}

const PRICING_OFFERS: PricingOfferData[] = [
  {
    id: 'ecoles',
    filterLabel: 'Écoles',
    title: 'POUR LES ÉCOLES',
    subtitle: 'Primaire, Collège, Lycée',
    installationPrice: '25 000 FCFA - une seule fois',
    trainingSuffix:
      "pour le Directeur, le Comptable, le Secrétaire et l'Enseignant",
    monthlyPrice: '25 000 FCFA / mois',
    quarterlyPrice: '70 000 FCFA / 3 mois',
    quarterlyOldPrice: '75 000 FCFA',
    annualPrice: '250 000 FCFA / an',
    annualOldPrice: '300 000 FCFA',
    offerSummary:
      "Pour les Écoles (Primaire, Collège, Lycée) | Installation : 25 000 FCFA - une seule fois | Formation de base incluse pour le Directeur, le Comptable, le Secrétaire et l'Enseignant | Mensuel : 25 000 FCFA / mois | Trimestriel : 70 000 FCFA / 3 mois (au lieu de 75 000 FCFA) | Annuel : 250 000 FCFA / an (au lieu de 300 000 FCFA)",
    icon: School,
  },
  {
    id: 'instituts_universites',
    filterLabel: 'Instituts & Universités',
    title: 'POUR LES INSTITUTS ET UNIVERSITÉS',
    subtitle: 'Instituts supérieurs & Universités',
    installationPrice: '50 000 FCFA - une seule fois',
    trainingSuffix:
      "pour le Recteur, l'Enseignant, le Comptable et le Secrétaire",
    monthlyPrice: '50 000 FCFA / mois',
    quarterlyPrice: '140 000 FCFA / 3 mois',
    quarterlyOldPrice: '150 000 FCFA',
    annualPrice: '500 000 FCFA / an',
    annualOldPrice: '600 000 FCFA',
    offerSummary:
      "Pour les Instituts et Universités | Installation : 50 000 FCFA - une seule fois | Formation de base incluse pour le Recteur, l'Enseignant, le Comptable et le Secrétaire | Mensuel : 50 000 FCFA / mois | Trimestriel : 140 000 FCFA / 3 mois (au lieu de 150 000 FCFA) | Annuel : 500 000 FCFA / an (au lieu de 600 000 FCFA)",
    icon: GraduationCap,
  },
  {
    id: 'prescolaires',
    filterLabel: 'Préscolaires',
    title: 'POUR LES PRÉSCOLAIRES',
    subtitle: 'Petite, Moyenne & Grande Section',
    installationPrice: '25 000 FCFA - une seule fois',
    trainingSuffix:
      "pour le Directeur, l'Enseignant, le Secrétaire et le Comptable",
    monthlyPrice: '20 000 FCFA / mois',
    quarterlyPrice: '55 000 FCFA / 3 mois',
    quarterlyOldPrice: '60 000 FCFA',
    annualPrice: '200 000 FCFA / an',
    annualOldPrice: '240 000 FCFA',
    offerSummary:
      "Pour les Préscolaires | Installation : 25 000 FCFA - une seule fois | Formation de base incluse pour le Directeur, l'Enseignant, le Secrétaire et le Comptable | Mensuel : 20 000 FCFA / mois | Trimestriel : 55 000 FCFA / 3 mois (au lieu de 60 000 FCFA) | Annuel : 200 000 FCFA / an (au lieu de 240 000 FCFA)",
    icon: Baby,
  },
];

interface PricingSectionProps {
  onChooseOffer: (offerSummary: string) => void;
}

export const PricingSection: React.FC<PricingSectionProps> = ({onChooseOffer}) => {
  const [activeFilter, setActiveFilter] = useState<'all' | PricingOfferData['id']>('all');

  const visibleOffers =
    activeFilter === 'all'
      ? PRICING_OFFERS
      : PRICING_OFFERS.filter((offer) => offer.id === activeFilter);

  return (
    <section
      id="tarifs"
      className="w-full bg-[#000000] text-[#FFFFFF] border-y border-[#D4AF37]/50 py-12 sm:py-16 px-4 sm:px-6 mb-12"
    >
      <div className="max-w-7xl mx-auto space-y-8">
        {/* En-tête Tarifs / Nos Offres */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <p className="text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-[#FACC15]">
            UnivPro ScolaPro · Congo-Brazzaville
          </p>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#FACC15]">
            Tarifs / Nos Offres
          </h2>
          <p className="text-sm sm:text-base text-[#CBD5E1]">
            3 formules claires avec options Mensuel, Trimestriel et Annuel à tarif réduit.
          </p>
        </div>

        {/* Filtre rapide pratique sur mobile */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setActiveFilter('all')}
            className={`min-h-[42px] px-4 rounded-xl border text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeFilter === 'all'
                ? 'bg-[#FACC15] text-[#000000] border-[#FACC15]'
                : 'bg-transparent text-[#FACC15] border-[#D4AF37] hover:bg-[#111111]'
            }`}
          >
            Les 3 offres
          </button>
          {PRICING_OFFERS.map((offer) => {
            const isActive = activeFilter === offer.id;
            return (
              <button
                key={offer.id}
                type="button"
                onClick={() => setActiveFilter(offer.id)}
                className={`min-h-[42px] px-4 rounded-xl border text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#FACC15] text-[#000000] border-[#FACC15]'
                    : 'bg-transparent text-[#FACC15] border-[#D4AF37] hover:bg-[#111111]'
                }`}
              >
                {offer.filterLabel}
              </button>
            );
          })}
        </div>

        {/* Grille des 3 cartes d'offres */}
        <div
          className={
            activeFilter === 'all'
              ? 'grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch'
              : 'max-w-lg mx-auto'
          }
        >
          {visibleOffers.map((offer, index) => {
            const Icon = offer.icon;
            return (
              <article
                key={offer.id}
                className="flex flex-col justify-between rounded-2xl bg-[#111111] border border-[#D4AF37] overflow-hidden"
              >
                {/* Ligne dorée en haut de chaque carte */}
                <div className="h-1.5 w-full bg-[#FACC15]" />

                <div className="p-6 flex flex-col flex-1 justify-between gap-6">
                  <div className="space-y-4">
                    {/* Bandeau essai */}
                    <div className="text-center pb-3.5 border-b border-[#D4AF37]/40">
                      <p className="text-xs sm:text-sm font-bold text-[#FACC15] tracking-wide flex items-center justify-center gap-2">
                        <ShieldCheck className="w-4 h-4 shrink-0 text-[#FACC15]" />
                        <span>Essai gratuit 14 jours - Sans payer</span>
                      </p>
                    </div>

                    {/* Titre & icône */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FACC15]">
                          OFFRE {index + 1}
                        </p>
                        <h3 className="text-lg sm:text-xl font-extrabold text-[#FACC15] leading-snug">
                          {offer.title}
                        </h3>
                        <p className="text-sm text-[#CBD5E1] leading-snug">
                          ({offer.subtitle})
                        </p>
                      </div>
                      <div className="w-11 h-11 rounded-xl border border-[#D4AF37] bg-[#000000] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5 text-[#FACC15]" />
                      </div>
                    </div>

                    {/* Installation */}
                    <div className="rounded-xl bg-[#000000] border border-[#D4AF37]/50 p-3.5 space-y-0.5">
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">
                        Installation
                      </div>
                      <div className="text-base sm:text-lg font-bold text-[#FFFFFF] tabular-nums">
                        {offer.installationPrice}
                      </div>
                    </div>

                    {/* Formation de base incluse */}
                    <div className="rounded-xl bg-[#000000] border border-[#D4AF37]/50 p-3.5 flex items-start gap-2.5">
                      <Check className="w-5 h-5 text-[#FACC15] shrink-0 mt-0.5" />
                      <p className="text-sm text-[#FFFFFF] leading-relaxed">
                        <strong className="font-extrabold">Formation de base incluse</strong>{' '}
                        {offer.trainingSuffix}
                      </p>
                    </div>

                    {/* 3 options : Mensuel / Trimestriel / Annuel */}
                    <div className="space-y-2.5 pt-1">
                      {/* Mensuel */}
                      <div className="rounded-xl bg-[#000000] border border-[#D4AF37]/60 p-3.5 space-y-1">
                        <div className="text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">
                          Abonnement Mensuel
                        </div>
                        <div className="text-lg sm:text-xl font-extrabold text-[#FACC15] tabular-nums leading-tight">
                          {offer.monthlyPrice}
                        </div>
                      </div>

                      {/* Trimestriel */}
                      <div className="rounded-xl bg-[#000000] border border-[#D4AF37]/70 p-3.5 space-y-1">
                        <div className="text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">
                          Abonnement Trimestriel
                        </div>
                        <div className="text-lg sm:text-xl font-extrabold text-[#FACC15] tabular-nums leading-tight">
                          {offer.quarterlyPrice}
                        </div>
                        <p className="text-xs text-[#CBD5E1] leading-snug tabular-nums">
                          (au lieu de{' '}
                          <span className="line-through font-semibold">
                            {offer.quarterlyOldPrice}
                          </span>
                          , réduction incluse)
                        </p>
                      </div>

                      {/* Annuel */}
                      <div className="rounded-xl bg-[#000000] border-2 border-[#D4AF37] p-3.5 space-y-1">
                        <div className="text-xs font-semibold uppercase tracking-wider text-[#FACC15]">
                          Abonnement Annuel
                        </div>
                        <div className="text-lg sm:text-xl font-extrabold text-[#FACC15] tabular-nums leading-tight">
                          {offer.annualPrice}
                        </div>
                        <p className="text-xs text-[#CBD5E1] leading-snug tabular-nums">
                          (au lieu de{' '}
                          <span className="line-through font-semibold">
                            {offer.annualOldPrice}
                          </span>
                          , réduction incluse)
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Bouton Choisir cette offre */}
                  <button
                    type="button"
                    onClick={() => onChooseOffer(offer.offerSummary)}
                    className="w-full min-h-[52px] px-4 py-3 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#000000] font-extrabold text-sm sm:text-base transition-colors cursor-pointer shadow-lg"
                  >
                    Choisir cette offre
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};

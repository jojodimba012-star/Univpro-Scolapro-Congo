import React, {useState} from 'react';
import {Baby, Building2, Calendar, Check, GraduationCap, School, ShieldCheck} from 'lucide-react';

interface PricingScreenData {
  id: 'prescolaire' | 'ecoles' | 'instituts' | 'universites';
  screenNumber: string;
  screenLabel: string;
  title: string;
  subtitle: string;
  installationPrice: string;
  installationNote?: string;
  monthlyPrice: string;
  monthlyNote?: string;
  annualPrice?: string;
  annualOldPrice?: string;
  annualBonus?: string;
  durationLine?: string;
  features?: string[];
  buttonLabel: string;
  icon: React.ComponentType<{className?: string}>;
}

const PRICING_SCREENS: PricingScreenData[] = [
  {
    id: 'ecoles',
    screenNumber: 'ÉCRAN 1',
    screenLabel: 'Écoles',
    title: 'Pour les Écoles',
    subtitle: 'Primaire - Collège - Lycée',
    installationPrice: '40.000 FCFA - Payée 1 fois',
    installationNote: 'Configuration, logos & prise en main',
    monthlyPrice: '30.000 FCFA / mois',
    monthlyNote: "À partir de 50 élèves, jusqu'à illimité. Le prix ne change plus.",
    annualPrice: '300.000 FCFA / an',
    annualOldPrice: '360.000 FCFA',
    annualBonus: 'Tu paies 10 mois, tu as 12 mois = 2 mois gratuits',
    durationLine: 'Durée : Mensuel / Trimestriel / Année scolaire',
    buttonLabel: "Commencer l'essai gratuit de 14 jours",
    icon: School,
  },
  {
    id: 'instituts',
    screenNumber: 'ÉCRAN 2',
    screenLabel: 'Instituts',
    title: 'Pour les Instituts',
    subtitle: 'Instituts de santé, Informatique, Gestion, Formation professionnelle',
    installationPrice: '50.000 FCFA - Payée 1 fois',
    installationNote: 'Configuration, logos & prise en main',
    monthlyPrice: '40.000 FCFA / mois',
    monthlyNote: "À partir de 50 étudiants, jusqu'à illimité. Le prix ne change plus.",
    annualPrice: '400.000 FCFA / an',
    annualOldPrice: '480.000 FCFA',
    annualBonus: 'Tu paies 10 mois, tu as 12 mois = 2 mois gratuits',
    durationLine: 'Durée : Mensuel / Trimestriel / Année scolaire',
    buttonLabel: "Commencer l'essai gratuit de 14 jours",
    icon: Building2,
  },
  {
    id: 'universites',
    screenNumber: 'ÉCRAN 3',
    screenLabel: 'Universités',
    title: 'Pour les Universités',
    subtitle: 'Universités privées',
    installationPrice: '60.000 FCFA - Payée 1 fois',
    installationNote: 'Configuration, logos & prise en main',
    monthlyPrice: '50.000 FCFA / mois',
    monthlyNote: "À partir de 50 étudiants, jusqu'à illimité. Le prix ne change plus.",
    annualPrice: '500.000 FCFA / an',
    annualOldPrice: '600.000 FCFA',
    annualBonus: 'Tu paies 10 mois, tu as 12 mois = 2 mois gratuits',
    durationLine: 'Durée : Mensuel / Trimestriel / Année scolaire',
    buttonLabel: "Commencer l'essai gratuit de 14 jours",
    icon: GraduationCap,
  },
  {
    id: 'prescolaire',
    screenNumber: 'ÉCRAN 4',
    screenLabel: 'Préscolaire',
    title: 'Pour le Préscolaire',
    subtitle: "Maternelle, Crèche, Jardin d'enfants",
    installationPrice: '25.000 FCFA - Paiement unique au début',
    monthlyPrice: '20.000 FCFA / mois',
    features: [
      "Jusqu'à 100 enfants",
      'Gestion des classes Petite / Moyenne / Grande Section',
      'Suivi des petits',
      'Paiements des frais de scolarité',
      'Application mobile',
      'Support 7j/7',
    ],
    buttonLabel: 'Choisir Préscolaire',
    icon: Baby,
  },
];

interface PricingSectionProps {
  onChooseOffer: (offerSummary: string) => void;
}

export const PricingSection: React.FC<PricingSectionProps> = ({onChooseOffer}) => {
  const [activeScreen, setActiveScreen] = useState<'all' | PricingScreenData['id']>('all');

  const visibleScreens =
    activeScreen === 'all'
      ? PRICING_SCREENS
      : PRICING_SCREENS.filter((s) => s.id === activeScreen);

  return (
    <section
      id="tarifs"
      className="w-full bg-[#000000] text-[#FFFFFF] border-y border-[#D4AF37]/50 py-12 sm:py-16 px-4 sm:px-6 mb-12"
    >
      <div className="max-w-[1400px] mx-auto space-y-8">
        {/* En-tête sobre noir pur & or */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <p className="text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-[#FACC15]">
            UnivPro / ScolaPro · Congo-Brazzaville
          </p>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#FACC15]">
            Nos 4 Offres de Tarification
          </h2>
          <p className="text-sm sm:text-base text-[#CBD5E1]">
            Un prix unique et transparent par catégorie d'établissement. Tout en FCFA.
          </p>
        </div>

        {/* Sélecteur d'écran pratique sur téléphone */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setActiveScreen('all')}
            className={`min-h-[42px] px-4 rounded-xl border text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeScreen === 'all'
                ? 'bg-[#FACC15] text-[#000000] border-[#FACC15]'
                : 'bg-transparent text-[#FACC15] border-[#D4AF37] hover:bg-[#111111]'
            }`}
          >
            Les 4 écrans
          </button>
          {PRICING_SCREENS.map((s) => {
            const active = activeScreen === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveScreen(s.id)}
                className={`min-h-[42px] px-4 rounded-xl border text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#FACC15] text-[#000000] border-[#FACC15]'
                    : 'bg-transparent text-[#FACC15] border-[#D4AF37] hover:bg-[#111111]'
                }`}
              >
                {s.screenLabel}
              </button>
            );
          })}
        </div>

        {/* Grille des 4 écrans de tarification */}
        <div
          className={
            activeScreen === 'all'
              ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch'
              : 'max-w-lg mx-auto'
          }
        >
          {visibleScreens.map((screen) => {
            const Icon = screen.icon;
            const offerParts = [
              `${screen.title} (${screen.subtitle})`,
              `Essai gratuit 14 jours - Sans payer`,
              `Installation : ${screen.installationPrice}`,
              `Abonnement : ${screen.monthlyPrice}`,
            ];
            if (screen.annualPrice && screen.annualOldPrice) {
              offerParts.push(
                `OFFRE ANNUELLE : ${screen.annualPrice} au lieu de ${screen.annualOldPrice}`
              );
            }
            if (screen.durationLine) {
              offerParts.push(screen.durationLine);
            }
            const offerSummary = offerParts.join(' | ');

            return (
              <article
                key={screen.id}
                className="flex flex-col justify-between rounded-2xl bg-[#111111] border border-[#D4AF37] overflow-hidden"
              >
                {/* Ligne dorée fine en haut */}
                <div className="h-1 w-full bg-[#FACC15]" />

                <div className="p-5 sm:p-6 flex flex-col flex-1 justify-between space-y-6">
                  <div className="space-y-5">
                    {/* Bandeau supérieur doré obligatoire sur chaque écran */}
                    <div className="text-center pb-4 border-b border-[#D4AF37]/40">
                      <p className="text-sm font-bold text-[#FACC15] tracking-wide flex items-center justify-center gap-2">
                        <ShieldCheck className="w-4 h-4 shrink-0 text-[#FACC15]" />
                        <span>Essai gratuit 14 jours - Sans payer</span>
                      </p>
                    </div>

                    {/* Titre & sous-titre */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1.5 min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FACC15]">
                          {screen.screenNumber}
                        </p>
                        <h3 className="text-xl sm:text-2xl font-bold text-[#FACC15] leading-tight">
                          {screen.title}
                        </h3>
                        <p className="text-sm text-[#CBD5E1] leading-relaxed">
                          {screen.subtitle}
                        </p>
                      </div>
                      <div className="w-11 h-11 rounded-xl border border-[#D4AF37] bg-[#000000] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5 text-[#FACC15]" />
                      </div>
                    </div>

                    {/* Installation */}
                    <div className="rounded-xl bg-[#000000] border border-[#D4AF37]/50 p-4 space-y-1">
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">
                        Installation
                      </div>
                      <div className="text-base sm:text-lg font-bold text-[#FACC15] tabular-nums">
                        {screen.installationPrice}
                      </div>
                      {screen.installationNote && (
                        <div className="text-xs sm:text-sm text-[#CBD5E1]">
                          {screen.installationNote}
                        </div>
                      )}
                    </div>

                    {/* Abonnement / Frais mensuel */}
                    <div className="space-y-2 py-1">
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#FACC15]">
                        {screen.features ? 'Frais mensuel' : 'Abonnement'}
                      </div>
                      <div className="text-2xl sm:text-3xl font-extrabold text-[#FACC15] tracking-tight tabular-nums leading-none">
                        {screen.monthlyPrice}
                      </div>
                      {screen.monthlyNote && (
                        <p className="text-sm text-[#CBD5E1] leading-relaxed pt-1">
                          {screen.monthlyNote}
                        </p>
                      )}
                    </div>

                    {/* Liste des fonctionnalités Préscolaire */}
                    {screen.features && (
                      <ul className="space-y-2.5 pt-1">
                        {screen.features.map((feat) => (
                          <li
                            key={feat}
                            className="flex items-start gap-2.5 text-sm text-[#FFFFFF] leading-snug"
                          >
                            <Check className="w-4 h-4 text-[#FACC15] shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {/* Offre annuelle (Écoles, Instituts, Universités) */}
                    {screen.annualPrice && screen.annualOldPrice && (
                      <div className="rounded-xl bg-[#000000] border border-[#D4AF37] p-4 space-y-2">
                        <div className="text-sm font-bold text-[#FACC15] leading-snug tabular-nums">
                          OFFRE ANNUELLE : {screen.annualPrice} au lieu de{' '}
                          <span className="line-through text-[#CBD5E1] font-semibold">
                            {screen.annualOldPrice}
                          </span>
                        </div>
                        {screen.annualBonus && (
                          <p className="text-xs sm:text-sm font-medium text-[#FFFFFF] leading-relaxed">
                            {screen.annualBonus}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Durée */}
                    {screen.durationLine && (
                      <div className="flex items-start gap-2.5 text-xs sm:text-sm text-[#CBD5E1] pt-1">
                        <Calendar className="w-4 h-4 text-[#FACC15] shrink-0 mt-0.5" />
                        <span>{screen.durationLine}</span>
                      </div>
                    )}
                  </div>

                  {/* Bouton jaune doré */}
                  <button
                    type="button"
                    onClick={() => onChooseOffer(offerSummary)}
                    className="w-full min-h-[52px] px-4 py-3 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#000000] font-extrabold text-sm leading-snug transition-colors cursor-pointer"
                  >
                    {screen.buttonLabel}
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

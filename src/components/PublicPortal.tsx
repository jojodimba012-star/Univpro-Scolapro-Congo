import React, {useState} from 'react';
import {
  ArrowRight,
  Building2,
  LogIn,
  MessageSquare,
  Moon,
  Sun,
} from 'lucide-react';
import {LOGO_EMBLEM_URL, LOGO_FULL_URL} from '../data/seedData';
import type {AppDatabase, School} from '../types';
import {CongoFlag} from './CongoFlag';
import {PWAInstallButton} from './PWAInstallButton';
import {PricingSection} from './PricingSection';
import {PromoVideoSection} from './PromoVideoSection';

interface PublicPortalProps {
  db: AppDatabase;
  isDark: boolean;
  onToggleLightDark: () => void;
  onOpenLogin: (schoolId?: string) => void;
  onOpenCeoLogin: () => void;
  onOpenContact: (prefilledOffer?: string) => void;
}

export const PublicPortal: React.FC<PublicPortalProps> = ({
  db,
  isDark,
  onToggleLightDark,
  onOpenLogin,
  onOpenCeoLogin,
  onOpenContact,
}) => {
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>(
    db.schools[0]?.id ?? 'isbft'
  );

  const activeSchool: School =
    db.schools.find((s) => s.id === selectedSchoolId) ?? db.schools[0];

  return (
    <div className="min-h-screen bg-[#000000] text-[#FFFFFF] flex flex-col transition-colors">
      {/* Top Bar Contract: 3 zones exactes */}
      <header className="sticky top-0 z-30 bg-[#000000]/95 backdrop-blur-md border-b border-[#D4AF37]/50 pt-safe">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 min-h-16 py-2 flex items-center justify-between gap-4 lg:gap-6">
          <a
            href="#accueil"
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#FFFFFF] whitespace-nowrap shrink-0 font-display"
          >
            <img
              src={LOGO_EMBLEM_URL}
              alt="Logo UnivPro"
              className="w-10 h-10 rounded-lg border border-[#D4AF37] bg-[#0B224C] object-contain p-0.5 shrink-0"
            />
            <span>
              Univ<span className="text-[#FACC15]">Pro</span>
            </span>
            <CongoFlag className="w-7 h-[19px]" />
          </a>

          <nav className="hidden lg:flex items-center gap-5 text-sm font-medium text-[#CBD5E1]">
            <a
              href="#etablissements"
              className="hover:text-[#FACC15] transition-colors whitespace-nowrap shrink-0"
            >
              Établissements
            </a>
            <a
              href="#presentation"
              className="hover:text-[#FACC15] transition-colors whitespace-nowrap shrink-0"
            >
              Présentation
            </a>
            <a
              href="#programmes"
              className="hover:text-[#FACC15] transition-colors whitespace-nowrap shrink-0"
            >
              Filières
            </a>
            <a
              href="#tarifs"
              className="hover:text-[#FACC15] transition-colors whitespace-nowrap shrink-0"
            >
              Tarifs / Nos Offres
            </a>
            <a
              href="#contact"
              className="hover:text-[#FACC15] transition-colors whitespace-nowrap shrink-0"
            >
              Contact
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleLightDark}
              className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-transparent border border-[#D4AF37] text-[#FACC15] hover:bg-[#111111] transition-colors cursor-pointer"
              aria-label={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
              title={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => onOpenLogin(activeSchool.id)}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-[#FACC15] text-[#000000] font-bold text-xs sm:text-sm hover:bg-[#EAB308] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>Connexion</span>
            </button>
          </div>
        </div>
      </header>

      <div className="bg-emerald-500/15 border-b border-emerald-500/70 px-4 py-2 text-center">
        <p className={`text-sm font-bold ${isDark ? 'text-emerald-400' : 'text-[#000000]'}`}>
          Cette application fonctionne aussi sans connexion internet - Mode Hors Connexion
        </p>
      </div>

      {/* En-tête Bienvenue avec le petit icône bouclier doré + Vidéo de présentation */}
      <div className="w-full bg-[#000000] border-b border-[#D4AF37]/40 pt-6 pb-2">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 flex items-center justify-center gap-3 mb-4">
          <img
            src={LOGO_EMBLEM_URL}
            alt="Icône bouclier UnivPro ScolaPro"
            className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl border border-[#D4AF37] bg-[#0B224C] object-contain p-0.5 shrink-0 shadow-md"
          />
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#FACC15] tracking-tight">
            Bienvenue
          </h2>
        </div>

        <PromoVideoSection onSubscribe={() => onOpenContact()} />
      </div>

      {/* Hero Section Noir Pur #000000 et Or */}
      <section
        id="accueil"
        className="relative overflow-hidden bg-[#000000] text-[#FFFFFF] border-b border-[#D4AF37]/60"
      >
        {/* Filigrane discret du drapeau du Congo-Brazzaville en arrière-plan */}
        <svg
          viewBox="0 0 3 2"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 w-full h-full opacity-[0.28] dark:opacity-[0.12] transition-opacity duration-300 z-0"
        >
          <polygon points="0,0 2,0 0,2" fill="#009543" />
          <polygon points="2,0 3,0 1,2 0,2" fill="#FBDE4A" />
          <polygon points="3,0 3,2 1,2" fill="#DC241F" />
        </svg>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-2 border-[#D4AF37] bg-[#0B224C] shrink-0 shadow-xl">
                <img
                  src={LOGO_FULL_URL}
                  alt="Logo officiel UnivPro ScolaPro"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="text-xs sm:text-sm font-semibold text-[#FACC15] tracking-wide leading-snug">
                La plateforme de gestion scolaire pour le Congo-Brazzaville · République du Congo
              </div>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-balance text-[#FACC15]">
              Gestion scolaire &amp; universitaire d'excellence au Congo
            </h1>

            <p className="text-[#CBD5E1] text-base leading-relaxed max-w-xl">
              Pilotez les inscriptions, les frais de scolarité avec reçus PDF, les bulletins de
              notes automatiques, les emplois du temps et les présences pour vos écoles et
              instituts, même hors connexion.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenContact()}
                className="inline-flex items-center gap-2 min-h-[48px] px-5 py-3 rounded-xl bg-[#FACC15] text-[#000000] font-bold text-sm hover:bg-[#EAB308] transition-colors cursor-pointer"
              >
                <Building2 className="w-4 h-4 shrink-0" />
                <span>Je veux UnivPro pour mon établissement</span>
              </button>

              <a
                href="#tarifs"
                className="inline-flex items-center gap-2 min-h-[48px] px-5 py-3 rounded-xl bg-transparent border border-[#D4AF37] text-[#FACC15] font-bold text-sm hover:bg-[#111111] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Tarifs / Nos Offres</span>
                <ArrowRight className="w-4 h-4" />
              </a>

              <PWAInstallButton variant="hero" />
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-64 sm:h-80 lg:h-full min-h-[280px] rounded-2xl overflow-hidden border border-[#D4AF37] bg-[#111111]">
              <img
                src={activeSchool.heroImage}
                alt={activeSchool.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6">
                <div className="text-xs font-medium text-amber-300">
                  {activeSchool.type} · {activeSchool.city}
                </div>
                <p className="text-lg sm:text-xl font-bold text-white mt-1 leading-snug">
                  {activeSchool.name}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sélecteur des 3 Établissements déjà créés */}
      <section id="etablissements" className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#FACC15]">
              4 établissements de démonstration pré-configurés
            </h2>
            <p className="text-sm text-[#CBD5E1] mt-1">
              Explorez le fonctionnement d’UnivPro sur nos 4 établissements modèles au Congo.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {db.schools.map((school) => {
            const isSelected = school.id === activeSchool.id;
            const count = db.students.filter((s) => s.schoolId === school.id).length;
            return (
              <button
                key={school.id}
                type="button"
                onClick={() => setSelectedSchoolId(school.id)}
                className={`text-left rounded-2xl p-5 border transition-all cursor-pointer bg-[#111111] text-[#FFFFFF] ${
                  isSelected
                    ? 'border-[#FACC15] ring-1 ring-[#FACC15]/40 shadow-lg'
                    : 'border-[#D4AF37]/60 hover:border-[#FACC15]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${
                      isSelected
                        ? 'bg-[#FACC15] text-[#000000]'
                        : 'bg-[#000000] text-[#FACC15] border border-[#D4AF37]'
                    }`}
                  >
                    {school.logoText}
                  </div>
                  <span
                    className={`text-xs font-medium tabular-nums ${
                      isSelected ? 'text-[#FACC15]' : 'text-[#CBD5E1]'
                    }`}
                  >
                    {count} inscrits · {school.city}
                  </span>
                </div>

                <h3 className="font-bold text-base mt-4 leading-snug text-[#FFFFFF]">
                  {school.name}
                </h3>
                <p className="text-xs mt-1.5 text-[#CBD5E1]">
                  {school.type} · Fondé en {school.foundedYear}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section Tarifs / Nos Offres */}
      <PricingSection
        onChooseOffer={(offerSummary) => onOpenContact(offerSummary)}
      />

      {/* Appel à l'action unique pour directeurs et responsables */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 pb-14">
        <div className="bg-[#111111] text-[#FFFFFF] rounded-2xl border border-[#D4AF37] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-lg sm:text-xl font-bold text-[#FACC15]">
              Je suis directeur / responsable - Je veux UnivPro pour mon établissement
            </h2>
            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              UnivPro est réservé aux écoles, instituts, directeurs et responsables d'établissements.
              Remplissez ce formulaire, on vous rappelle pour l'installation et l'abonnement.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenContact()}
            className="inline-flex items-center justify-center gap-2 min-h-[50px] px-6 py-3 rounded-xl bg-[#FACC15] text-[#000000] font-bold text-sm hover:bg-[#EAB308] transition-colors shrink-0 cursor-pointer"
          >
            <MessageSquare className="w-4 h-4 shrink-0" />
            <span>Remplir le formulaire établissement</span>
          </button>
        </div>
      </section>

      {/* Quiet Footer - Espace CEO - Super Administrateur */}
      <footer className="mt-auto bg-[#000000] text-[#CBD5E1] border-t border-[#D4AF37]/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#FACC15]" />
            <span>UnivPro / ScolaPro Congo — Plateforme de gestion des écoles et instituts</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span className="text-[#CBD5E1] font-semibold">
              Espace CEO - Super Administrateur
            </span>
            <button
              type="button"
              onClick={onOpenCeoLogin}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-xl bg-[#FACC15] text-[#000000] font-bold hover:bg-[#EAB308] transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Connexion CEO</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

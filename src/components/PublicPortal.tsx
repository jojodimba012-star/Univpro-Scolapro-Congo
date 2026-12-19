import React, {useState} from 'react';
import {
  ArrowRight,
  Building2,
  Clock,
  LogIn,
  Mail,
  MapPin,
  MessageSquare,
  Moon,
  Phone,
  Sun,
  Users,
} from 'lucide-react';
import {LOGO_EMBLEM_URL} from '../data/seedData';
import type {AppDatabase, School} from '../types';
import {PWAInstallButton} from './PWAInstallButton';
import {PricingSection} from './PricingSection';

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

  const schoolStudentsCount = db.students.filter(
    (s) => s.schoolId === activeSchool.id
  ).length;
  const schoolTeachersCount = db.teachers.filter(
    (t) => t.schoolId === activeSchool.id
  ).length;
  const schoolClassesCount = db.classes.filter(
    (c) => c.schoolId === activeSchool.id
  ).length;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors">
      {/* Top Bar Contract: 3 zones exactes */}
      <header className="sticky top-0 z-30 bg-[#0A1931]/95 backdrop-blur-md border-b border-[#D4AF37]/30 pt-safe">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 min-h-16 py-2 flex items-center justify-between gap-4 lg:gap-6">
          <a
            href="#accueil"
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 font-display"
          >
            <img
              src={LOGO_EMBLEM_URL}
              alt="Logo UnivPro"
              className="w-9 h-9 rounded-lg border border-[#D4AF37]/60 object-cover"
            />
            <span>
              Univ<span className="text-[#D4AF37]">Pro</span>
            </span>
          </a>

          <nav className="hidden lg:flex items-center gap-5 text-sm font-medium text-slate-200">
            <a
              href="#etablissements"
              className="hover:text-[#D4AF37] transition-colors whitespace-nowrap shrink-0"
            >
              Établissements
            </a>
            <a
              href="#presentation"
              className="hover:text-[#D4AF37] transition-colors whitespace-nowrap shrink-0"
            >
              Présentation
            </a>
            <a
              href="#programmes"
              className="hover:text-[#D4AF37] transition-colors whitespace-nowrap shrink-0"
            >
              Filières
            </a>
            <a
              href="#tarifs"
              className="hover:text-[#D4AF37] transition-colors whitespace-nowrap shrink-0"
            >
              Tarifs / Nos Offres
            </a>
            <a
              href="#contact"
              className="hover:text-[#D4AF37] transition-colors whitespace-nowrap shrink-0"
            >
              Contact
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleLightDark}
              className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-white/10 border border-[#D4AF37]/40 text-[#D4AF37] hover:bg-white/20 transition-colors cursor-pointer"
              aria-label={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
              title={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => onOpenLogin(activeSchool.id)}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-[#D4AF37] text-[#0A1931] font-bold text-xs sm:text-sm hover:bg-[#E5C158] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>Connexion</span>
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section Bleu Nuit #0A1931 et Or */}
      <section id="accueil" className="bg-[#0A1931] text-white border-b-4 border-[#D4AF37]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <div className="text-xs font-medium text-[#D4AF37] tracking-wide">
              UnivPro / ScolaPro · République du Congo · Brazzaville &amp; Pointe-Noire
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-balance">
              Gestion scolaire &amp; universitaire d'excellence au Congo
            </h1>

            <p className="text-slate-300 text-base leading-relaxed max-w-xl">
              Pilotez les inscriptions, les frais de scolarité avec reçus PDF, les bulletins de
              notes automatiques, les emplois du temps et les présences pour vos écoles et
              instituts, même hors connexion.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenContact()}
                className="inline-flex items-center gap-2 min-h-[48px] px-5 py-3 rounded-xl bg-[#D4AF37] text-[#0A1931] font-bold text-sm hover:bg-[#E5C158] transition-colors cursor-pointer"
              >
                <Building2 className="w-4 h-4 shrink-0" />
                <span>Je veux UnivPro pour mon établissement</span>
              </button>

              <a
                href="#tarifs"
                className="inline-flex items-center gap-2 min-h-[48px] px-5 py-3 rounded-xl border border-[#D4AF37]/60 text-[#D4AF37] font-bold text-sm hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Tarifs / Nos Offres</span>
                <ArrowRight className="w-4 h-4" />
              </a>

              <PWAInstallButton variant="hero" />
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-64 sm:h-80 lg:h-full min-h-[280px] rounded-2xl overflow-hidden border border-[#D4AF37]/40 bg-[#12284B]">
              <img
                src={activeSchool.heroImage}
                alt={activeSchool.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A1931]/90 via-[#0A1931]/30 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6">
                <div className="text-xs font-medium text-[#D4AF37]">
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
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0A1931] dark:text-white">
              3 établissements de démonstration pré-configurés
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Explorez le fonctionnement d’UnivPro sur nos 3 établissements modèles au Congo.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {db.schools.map((school) => {
            const isSelected = school.id === activeSchool.id;
            const count = db.students.filter((s) => s.schoolId === school.id).length;
            return (
              <button
                key={school.id}
                type="button"
                onClick={() => setSelectedSchoolId(school.id)}
                className={`text-left rounded-2xl p-5 border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#0A1931] dark:bg-[#13294B] text-white border-[#D4AF37] shadow-lg'
                    : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-800 hover:border-[#0A1931]/40 dark:hover:border-[#D4AF37]/50'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${
                      isSelected
                        ? 'bg-[#D4AF37] text-[#0A1931]'
                        : 'bg-[#0A1931] dark:bg-[#162C52] text-[#D4AF37] dark:border dark:border-[#D4AF37]/40'
                    }`}
                  >
                    {school.logoText}
                  </div>
                  <span
                    className={`text-xs font-medium tabular-nums ${
                      isSelected ? 'text-[#D4AF37]' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {count} inscrits · {school.city}
                  </span>
                </div>

                <h3 className="font-bold text-base mt-4 leading-snug">{school.name}</h3>
                <p
                  className={`text-xs mt-1.5 ${
                    isSelected ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {school.type} · Fondé en {school.foundedYear}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Page d'accueil publique dédiée à l'école sélectionnée */}
      <section
        id="presentation"
        className="max-w-7xl mx-auto w-full px-4 sm:px-6 pb-12 space-y-8"
      >
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-7 p-6 sm:p-8 space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-[#0A1931] dark:bg-[#162C52] text-[#D4AF37] flex items-center justify-center font-bold text-base border border-[#D4AF37]/40 shrink-0">
                  {activeSchool.logoText}
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#B59024] dark:text-[#D4AF37]">
                    Page publique officielle · {activeSchool.city}
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#0A1931] dark:text-white leading-snug">
                    {activeSchool.name}
                  </h2>
                </div>
              </div>

              <p className="text-sm sm:text-base font-medium text-[#0A1931]/90 dark:text-slate-200 italic">
                « {activeSchool.slogan} »
              </p>

              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {activeSchool.description}
              </p>

              <div className="grid grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <div className="text-2xl font-bold text-[#0A1931] dark:text-white tabular-nums">
                    {schoolStudentsCount}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Élèves / Étudiants</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-[#0A1931] dark:text-white tabular-nums">
                    {schoolTeachersCount}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Enseignants</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-[#0A1931] dark:text-white tabular-nums">
                    {schoolClassesCount}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Classes actives</div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onOpenLogin(activeSchool.id)}
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0A1931] dark:bg-[#162C52] dark:border dark:border-[#D4AF37]/50 text-[#D4AF37] font-semibold text-sm hover:bg-[#12284B] dark:hover:bg-[#1E3B6E] transition-colors cursor-pointer"
                >
                  <Users className="w-4 h-4" />
                  <span>Accéder au tableau de bord ({activeSchool.shortName})</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenContact()}
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-[#0A1931] dark:text-slate-100 font-semibold text-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Building2 className="w-4 h-4 text-[#D4AF37]" />
                  <span>Installer UnivPro dans mon établissement</span>
                </button>
              </div>
            </div>

            <div
              id="programmes"
              className="lg:col-span-5 bg-[#0A1931] text-white p-6 sm:p-8 flex flex-col justify-between space-y-6"
            >
              <div>
                <h3 className="text-lg font-bold text-[#D4AF37]">
                  Cycles &amp; Programmes proposés
                </h3>
                <ul className="mt-4 space-y-3">
                  {activeSchool.programs.map((prog, index) => (
                    <li
                      key={prog}
                      className="flex items-start gap-3 text-sm text-slate-200 pb-3 border-b border-white/10 last:border-b-0"
                    >
                      <span className="font-mono text-xs text-[#D4AF37] font-bold pt-0.5">
                        0{index + 1}.
                      </span>
                      <span>{prog}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-white/15 text-xs text-slate-300">
                Direction : <span className="text-white font-semibold">{activeSchool.directorName}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Contact & Accès */}
        <div
          id="contact"
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Adresse</div>
              <div className="text-sm font-medium text-[#0A1931] dark:text-white mt-0.5">
                {activeSchool.address}
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Phone className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Téléphone</div>
              <div className="text-sm font-medium text-[#0A1931] dark:text-white mt-0.5 tabular-nums">
                {activeSchool.phone}
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Mail className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Email officiel</div>
              <div className="text-sm font-medium text-[#0A1931] dark:text-white mt-0.5 break-all">
                {activeSchool.email}
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Horaires</div>
              <div className="text-sm font-medium text-[#0A1931] dark:text-white mt-0.5">
                {activeSchool.hours}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section Tarifs / Nos Offres */}
      <PricingSection
        onChooseOffer={(offerSummary) => onOpenContact(offerSummary)}
      />

      {/* Appel à l'action unique pour directeurs et responsables */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 pb-14">
        <div className="bg-[#0A1931] text-white rounded-2xl border-2 border-[#D4AF37]/70 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-lg sm:text-xl font-bold text-[#D4AF37]">
              Je suis directeur / responsable - Je veux UnivPro pour mon établissement
            </h2>
            <p className="text-sm text-slate-200 leading-relaxed">
              UnivPro est réservé aux écoles, instituts, directeurs et responsables d'établissements.
              Remplissez ce formulaire, on vous rappelle pour l'installation et l'abonnement.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenContact()}
            className="inline-flex items-center justify-center gap-2 min-h-[50px] px-6 py-3 rounded-xl bg-[#D4AF37] text-[#0A1931] font-bold text-sm hover:bg-[#E5C158] transition-colors shrink-0 cursor-pointer"
          >
            <MessageSquare className="w-4 h-4 shrink-0" />
            <span>Remplir le formulaire établissement</span>
          </button>
        </div>
      </section>

      {/* Quiet Footer - Espace CEO - Super Administrateur */}
      <footer className="mt-auto bg-[#0A1931] text-slate-300 border-t border-[#D4AF37]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#D4AF37]" />
            <span>UnivPro / ScolaPro Congo — Plateforme de gestion des écoles et instituts</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span className="text-slate-300 font-semibold">
              Espace CEO - Super Administrateur
            </span>
            <button
              type="button"
              onClick={onOpenCeoLogin}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-xl bg-[#D4AF37] text-[#0A1931] font-bold hover:bg-[#E5C158] transition-colors cursor-pointer"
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

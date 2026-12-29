import React, {useEffect, useRef, useState} from 'react';
import {Building2, Check, Loader2, Plus, X} from 'lucide-react';
import type {
  AppDatabase,
  OnlineApplication,
  School,
  SchoolClass,
  UserRole,
} from '../../types';
import {formatDateFR, formatFCFA} from '../../utils/pdfGenerator';
import {
  CONGO_CITIES,
  getEffectiveRegistrationFee,
  getSchoolRegistrationFee,
  getStudentRegistrationFeeInfo,
} from '../../utils/storage';
import {parseNumericString, sanitizeNumericString} from '../../utils/numberInput';

interface ApplicationsSchoolsViewProps {
  mode: 'applications' | 'schools';
  db: AppDatabase;
  activeSchool: School;
  isSuperAdminAllMode: boolean;
  role: UserRole;
  onApproveApplication: (app: OnlineApplication) => void;
  onRejectApplication: (appId: string) => void;
  onOpenNewApplication: () => void;
  onSaveSchool: (school: School) => void;
  onSaveClass?: (cls: SchoolClass) => void;
  onSelectSchool: (schoolId: string) => void;
  isReadOnly?: boolean;
}

export const ApplicationsSchoolsView: React.FC<ApplicationsSchoolsViewProps> = ({
  mode,
  db,
  activeSchool,
  isSuperAdminAllMode,
  role,
  onApproveApplication,
  onRejectApplication,
  onOpenNewApplication,
  onSaveSchool,
  onSaveClass,
  onSelectSchool,
  isReadOnly = false,
}) => {
  const [editingSchool, setEditingSchool] = useState<School | null>(null);
  const [switchingSchoolId, setSwitchingSchoolId] = useState<string | null>(null);
  const switchTimerRef = useRef<number | null>(null);
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [schoolType, setSchoolType] = useState('École');
  const [city, setCity] = useState('Brazzaville');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [slogan, setSlogan] = useState('');
  const [registrationFee, setRegistrationFee] = useState<string>('5000');
  const [installFeePaid, setInstallFeePaid] = useState<boolean>(false);
  const [installFeeAmount, setInstallFeeAmount] = useState<string>('25000');
  const [classFeesDraft, setClassFeesDraft] = useState<Record<string, string>>({});

  useEffect(() => {
    return () => {
      if (switchTimerRef.current !== null) {
        window.clearTimeout(switchTimerRef.current);
      }
    };
  }, []);

  const handleSwitchSchool = (schoolId: string) => {
    if (switchingSchoolId !== null) return;
    setSwitchingSchoolId(schoolId);
    switchTimerRef.current = window.setTimeout(() => {
      setSwitchingSchoolId(null);
      onSelectSchool(schoolId);
    }, 180);
  };

  if (mode === 'applications') {
    const apps = db.applications.filter((a) =>
      isSuperAdminAllMode ? true : a.schoolId === activeSchool.id
    );
    const canReview = ['super_admin', 'recteur', 'secretaire'].includes(role);

    if (!canReview) {
      return (
        <div className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-8 text-center text-sm text-[#CBD5E1]">
          L’espace Inscriptions est réservé au Secrétaire, au Directeur / Recteur et au Super Admin.
        </div>
      );
    }

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#FFFFFF]">
              Inscriptions des élèves &amp; étudiants
            </h2>
            <p className="text-xs text-[#CBD5E1]">
              Saisie interne par le Secrétaire, le Directeur / Recteur ou le Super Admin
            </p>
          </div>
          {!isReadOnly && (
            <button
              type="button"
              onClick={onOpenNewApplication}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#000000] text-[#FACC15] text-sm font-bold hover:bg-[#1A1A1A] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nouvelle inscription</span>
            </button>
          )}
        </div>

        <div className="space-y-3">
          {apps.length === 0 ? (
            <div className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-8 text-center text-sm text-[#CBD5E1]">
              Aucune inscription enregistrée pour cet établissement.
            </div>
          ) : (
            apps.map((app) => {
              const cls = db.classes.find((c) => c.id === app.desiredClassId);
              const sch = db.schools.find((s) => s.id === app.schoolId) ?? activeSchool;
              const linkedStudent = app.linkedStudentId
                ? db.students.find((s) => s.id === app.linkedStudentId)
                : undefined;
              const effectiveRegFee = getEffectiveRegistrationFee(sch, cls);
              const feeInfo = linkedStudent
                ? getStudentRegistrationFeeInfo(linkedStudent, sch, cls)
                : null;
              const isValidated = feeInfo
                ? feeInfo.isValidated
                : app.status === 'Validée' || app.status === 'Approuvée';
              const regPaid = feeInfo ? feeInfo.paid : app.registrationFeePaid ?? 0;
              const regDue = feeInfo ? feeInfo.due : effectiveRegFee;
              const regLabel = feeInfo
                ? feeInfo.paymentLabel
                : isValidated
                ? 'Payée'
                : regPaid > 0
                ? 'Partielle'
                : 'Non Payée';
              return (
                <div
                  key={app.id}
                  className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#CBD5E1]">
                      <span className="font-semibold text-[#FACC15]">
                        {app.establishmentName || sch?.shortName}
                      </span>
                      <span>·</span>
                      <span>{cls?.name ?? 'Classe demandée'}</span>
                      {app.filiere && (
                        <>
                          <span>·</span>
                          <span>{app.filiere}</span>
                        </>
                      )}
                      {app.academicYear && (
                        <>
                          <span>·</span>
                          <span>{app.academicYear}</span>
                        </>
                      )}
                      <span>·</span>
                      <span className="tabular-nums">{formatDateFR(app.submittedAt)}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-base font-bold text-[#FFFFFF]">
                        {app.lastName.toUpperCase()} {app.firstName}
                      </h3>
                      <span
                        className={`px-3 py-1 rounded-full text-[13px] font-bold ${
                          isValidated
                            ? 'bg-[#111111] text-emerald-400'
                            : app.status === 'Refusée'
                            ? 'bg-[#111111] text-red-400'
                            : 'bg-[#111111] text-[#FACC15]'
                        }`}
                      >
                        {isValidated
                          ? 'Inscription Validée'
                          : app.status === 'Refusée'
                          ? 'Refusée'
                          : 'En attente de validation'}
                      </span>
                    </div>
                    <p className="text-xs text-[#CBD5E1]">
                      Sexe / Genre :{' '}
                      <strong className="text-[#FFFFFF]">
                        {app.gender === 'F' ? 'Féminin' : 'Masculin'}
                      </strong>{' '}
                      · Parent / Tuteur : {app.parentName} ({app.parentPhone})
                    </p>
                    <p className="text-xs text-[#CBD5E1] tabular-nums">
                      Frais d'inscription :{' '}
                      <strong className="text-[#FFFFFF]">
                        {formatFCFA(regPaid)} / {formatFCFA(regDue)}
                      </strong>{' '}
                      (
                      <span
                        className={
                          regLabel === 'Payée'
                            ? 'text-emerald-400 font-bold'
                            : regLabel === 'Partielle'
                            ? 'text-[#FACC15] font-bold'
                            : 'text-red-400 font-bold'
                        }
                      >
                        {regLabel}
                      </span>
                      ) · Scolarité :{' '}
                      <strong className="text-[#FFFFFF]">
                        {(app.tuitionFee ?? cls?.annualFee ?? 0).toLocaleString('fr-FR')} FCFA
                      </strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!isValidated && app.status === 'En attente' ? (
                      isReadOnly ? (
                        <span className="px-3 py-2 rounded-xl bg-[#111111] border border-red-500/70 text-red-400 text-xs font-bold">
                          Lecture seule
                        </span>
                      ) : (
                        <>
                          {role === 'secretaire' ? (
                            <span className="px-3 py-2 rounded-xl bg-[#111111] border border-[#D4AF37] text-[#FACC15] text-xs font-bold">
                              À encaisser &amp; valider par la Comptabilité
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onApproveApplication(app)}
                              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 cursor-pointer"
                            >
                              <Check className="w-4 h-4" />
                              <span>Valider l'inscription</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onRejectApplication(app.id)}
                            className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl border border-red-500/70 text-red-400 text-xs font-semibold hover:bg-red-950/60 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                            <span>Refuser</span>
                          </button>
                        </>
                      )
                    ) : (
                      <span
                        className={`text-xs font-bold ${
                          isValidated
                            ? 'text-emerald-400'
                            : 'text-red-400'
                        }`}
                      >
                        Statut : {isValidated ? 'Inscription Validée' : app.status}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  // Mode 'schools'
  const openEdit = (s: School) => {
    setEditingSchool(s);
    setName(s.name);
    setShortName(s.shortName);
    setSchoolType(s.type || 'École');
    setCity(s.city);
    setPhone(s.phone);
    setEmail(s.email);
    setAddress(s.address);
    setSlogan(s.slogan);
    setRegistrationFee(String(getSchoolRegistrationFee(s)));
    const linkedSub = (db.subscriptions ?? []).find((sub) => sub.schoolId === s.id);
    setInstallFeePaid(
      typeof s.installFeePaid === 'boolean'
        ? s.installFeePaid
        : linkedSub?.installFeeStatus === 'Payé'
    );
    const defaultInstall =
      typeof s.installFeeAmount === 'number'
        ? s.installFeeAmount
        : linkedSub?.installFeeAmount ??
          (s.type.toLowerCase().includes('institut') ||
          s.type.toLowerCase().includes('université') ||
          s.type.toLowerCase().includes('universite')
            ? 50000
            : 25000);
    setInstallFeeAmount(defaultInstall > 0 ? String(defaultInstall) : '');
    const draft: Record<string, string> = {};
    db.classes
      .filter((c) => c.schoolId === s.id)
      .forEach((c) => {
        draft[c.id] =
          typeof c.registrationFee === 'number' ? String(c.registrationFee) : '';
      });
    setClassFeesDraft(draft);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSchool || isReadOnly) return;
    onSaveSchool({
      ...editingSchool,
      name: name.trim(),
      shortName: shortName.trim(),
      type: schoolType,
      city: city.trim(),
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      slogan: slogan.trim(),
      registrationFee: parseNumericString(registrationFee, 0),
      installFeePaid,
      installFeeAmount: parseNumericString(installFeeAmount, 0),
    });
    if (onSaveClass) {
      db.classes
        .filter((c) => c.schoolId === editingSchool.id)
        .forEach((c) => {
          const raw = (classFeesDraft[c.id] ?? '').trim();
          const nextFee = raw === '' ? undefined : Math.max(0, Number(raw) || 0);
          if (nextFee !== c.registrationFee) {
            onSaveClass({...c, registrationFee: nextFee});
          }
        });
    }
    setEditingSchool(null);
  };

  const displayedSchools =
    role === 'recteur' ? db.schools.filter((s) => s.id === activeSchool.id) : db.schools;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-[#FFFFFF]">
          {role === 'recteur' ? 'Mon Établissement' : 'Établissements UnivPro'}
        </h2>
        <p className="text-xs text-[#CBD5E1]">
          {role === 'recteur'
            ? "Informations et paramètres publics de votre établissement"
            : 'Les 3 établissements congolais pré-configurés et leurs paramètres publics'}
        </p>
      </div>

      <div
        className={`grid grid-cols-1 ${
          displayedSchools.length > 1 ? 'md:grid-cols-3' : 'max-w-xl'
        } gap-4`}
      >
        {displayedSchools.map((sch) => {
          const isCurrent = !isSuperAdminAllMode && sch.id === activeSchool.id;
          const isLoading = switchingSchoolId === sch.id;
          return (
            <div
              key={sch.id}
              role={displayedSchools.length > 1 ? 'button' : undefined}
              tabIndex={displayedSchools.length > 1 ? 0 : undefined}
              onClick={displayedSchools.length > 1 ? () => handleSwitchSchool(sch.id) : undefined}
              onKeyDown={
                displayedSchools.length > 1
                  ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSwitchSchool(sch.id);
                      }
                    }
                  : undefined
              }
              className={`bg-[#111111] rounded-2xl border p-5 flex flex-col justify-between space-y-5 text-left transition-all select-none ${
                displayedSchools.length > 1
                  ? 'cursor-pointer touch-manipulation active:scale-[0.99] hover:border-[#FACC15] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]'
                  : ''
              } ${
                isCurrent ? 'border-[#D4AF37] ring-2 ring-[#D4AF37]/80' : 'border-[#D4AF37]/50'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="w-11 h-11 rounded-xl bg-[#000000] text-[#FACC15] font-bold text-xs flex items-center justify-center shrink-0">
                    {sch.logoText}
                  </span>
                  <span className="text-xs font-medium text-[#CBD5E1]">{sch.city}</span>
                </div>
                <h3 className="font-bold text-base text-[#FFFFFF] mt-3 leading-snug">
                  {sch.name}
                </h3>
                <p className="text-xs text-[#CBD5E1] mt-1">{sch.type}</p>
                <p className="text-xs text-[#CBD5E1] mt-2">
                  {sch.phone} · {sch.email}
                </p>
                <div className="mt-3 p-3 rounded-xl bg-[#000000] border border-[#D4AF37]/50 space-y-2 text-xs tabular-nums">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#CBD5E1]">
                      Prix fiche d'inscription
                    </span>
                    <strong className="text-[#FFFFFF]">
                      {formatFCFA(getSchoolRegistrationFee(sch))}
                    </strong>
                  </div>
                  {(() => {
                    const linkedSub = (db.subscriptions ?? []).find(
                      (sub) => sub.schoolId === sch.id
                    );
                    const paid =
                      typeof sch.installFeePaid === 'boolean'
                        ? sch.installFeePaid
                        : linkedSub?.installFeeStatus === 'Payé';
                    const amount =
                      typeof sch.installFeeAmount === 'number'
                        ? sch.installFeeAmount
                        : linkedSub?.installFeeAmount ??
                          (sch.type.toLowerCase().includes('institut') ||
                          sch.type.toLowerCase().includes('université') ||
                          sch.type.toLowerCase().includes('universite')
                            ? 50000
                            : 25000);
                    return (
                      <div className="pt-2 border-t border-[#D4AF37]/50 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#CBD5E1]">
                            Frais d'installation payés
                          </span>
                          <strong
                            className={
                              paid
                                ? 'text-emerald-400'
                                : 'text-red-400'
                            }
                          >
                            {paid ? 'Oui' : 'Non'}
                          </strong>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#CBD5E1]">
                            Montant installation
                          </span>
                          <strong className="text-[#FFFFFF]">
                            {formatFCFA(amount)}
                          </strong>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              <div className="flex flex-col gap-2.5 pt-3 border-t border-[#D4AF37]/50">
                {displayedSchools.length > 1 && (
                  <button
                    type="button"
                    disabled={switchingSchoolId !== null}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSwitchSchool(sch.id);
                    }}
                    className={`w-full min-h-[52px] px-5 py-3.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer touch-manipulation ${
                      isLoading
                        ? 'bg-[#000000] text-[#FACC15] border border-[#D4AF37]/50'
                        : isCurrent
                        ? 'bg-[#FACC15] text-[#000000] hover:bg-[#EAB308]'
                        : 'bg-[#000000] text-[#FACC15] hover:bg-[#1A1A1A]'
                    }`}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        <span>Chargement...</span>
                      </>
                    ) : isCurrent ? (
                      'Établissement actif'
                    ) : (
                      'Basculer ici'
                    )}
                  </button>
                )}
                {(role === 'super_admin' || role === 'recteur') && !isReadOnly && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openEdit(sch);
                    }}
                    className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-[#D4AF37]/50 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1A1A1A] cursor-pointer touch-manipulation"
                  >
                    Éditer les paramètres
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {editingSchool && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#000000]/80 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#111111] border border-[#D4AF37]/50 shadow-2xl">
            <div className="sticky top-0 z-10 bg-[#000000] px-6 py-4 flex items-center justify-between border-b-2 border-[#D4AF37]">
              <h3 className="text-base font-bold text-[#FFFFFF] flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#FACC15]" />
                Modifier {editingSchool.shortName}
              </h3>
              <button
                type="button"
                onClick={() => setEditingSchool(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#CBD5E1] hover:text-[#FFFFFF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">Nom officiel</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">Nom court</label>
                  <input
                    type="text"
                    required
                    value={shortName}
                    onChange={(e) => setShortName(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                    Ville (Congo-Brazzaville)
                  </label>
                  <input
                    type="text"
                    list="school-congo-cities"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
                  />
                  <datalist id="school-congo-cities">
                    {CONGO_CITIES.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                  Type d'établissement
                </label>
                <select
                  value={schoolType}
                  onChange={(e) => setSchoolType(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
                >
                  <option value="Préscolaire">Préscolaire</option>
                  <option value="École">École</option>
                  <option value="Enseignement Primaire">Enseignement Primaire</option>
                  <option value="Lycée / Collège">Lycée / Collège</option>
                  <option value="Institut Supérieur & Technique">Institut</option>
                  <option value="Université">Université</option>
                </select>
                {schoolType === 'Préscolaire' && (
                  <p className="text-xs text-[#FACC15] mt-1 font-medium">
                    Classes proposées automatiquement : Petite Section, Moyenne Section, Grande Section.
                  </p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">Téléphone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">Adresse</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">Slogan</label>
                <input
                  type="text"
                  value={slogan}
                  onChange={(e) => setSlogan(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
                />
              </div>

              <div className="pt-2 border-t border-[#D4AF37]/50 space-y-3">
                <div>
                  <label className="block text-xs font-bold text-[#FFFFFF] mb-1">
                    Prix de la fiche d'inscription par défaut (FCFA)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={registrationFee}
                    onChange={(e) => setRegistrationFee(sanitizeNumericString(e.target.value))}
                    onFocus={(e) => { if (e.target.value === '0') setRegistrationFee(''); }}
                    placeholder="Ex. 5000 ou 10000"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/70 bg-[#111111] text-sm font-bold text-[#FFFFFF] placeholder-[#CBD5E1]/50 tabular-nums"
                  />
                  <p className="text-xs text-[#CBD5E1] mt-1">
                    Appliqué par défaut lors des inscriptions (ex. 5 000 FCFA, 10 000 FCFA).
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#D4AF37]/50">
                  <div>
                    <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                      Frais d'installation payés
                    </label>
                    <select
                      value={installFeePaid ? 'oui' : 'non'}
                      onChange={(e) => setInstallFeePaid(e.target.value === 'oui')}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
                    >
                      <option value="oui">Oui</option>
                      <option value="non">Non</option>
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
                      placeholder="Ex. 25000"
                      onChange={(e) => setInstallFeeAmount(sanitizeNumericString(e.target.value))}
                      onFocus={(e) => { if (e.target.value === '0') setInstallFeeAmount(''); }}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm font-bold text-[#FFFFFF] placeholder-[#CBD5E1]/50 tabular-nums"
                    />
                  </div>
                </div>

                {onSaveClass &&
                  db.classes.filter((c) => c.schoolId === editingSchool.id).length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-[#CBD5E1]">
                        Tarif spécifique par classe / filière (optionnel)
                      </div>
                      <div className="max-h-40 overflow-y-auto space-y-2 pr-1">
                        {db.classes
                          .filter((c) => c.schoolId === editingSchool.id)
                          .map((cls) => (
                            <div
                              key={cls.id}
                              className="flex items-center justify-between gap-3 text-xs"
                            >
                              <span className="font-medium text-[#CBD5E1] truncate">
                                {cls.name}
                              </span>
                              <input
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                value={classFeesDraft[cls.id] ?? ''}
                                onChange={(e) =>
                                  setClassFeesDraft((prev) => ({
                                    ...prev,
                                    [cls.id]: sanitizeNumericString(e.target.value),
                                  }))
                                }
                                placeholder={registrationFee || 'Défaut'}
                                className="w-36 min-h-[40px] px-2.5 rounded-lg border border-[#D4AF37]/50 bg-[#111111] text-xs text-[#FFFFFF] placeholder-[#CBD5E1]/50 tabular-nums"
                              />
                            </div>
                          ))}
                      </div>
                    </div>
                  )}
              </div>

              <button
                type="submit"
                className="w-full min-h-[46px] rounded-xl bg-[#000000] text-[#FACC15] font-bold text-sm hover:bg-[#1A1A1A] cursor-pointer"
              >
                Enregistrer
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

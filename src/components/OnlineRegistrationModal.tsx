import React, {useEffect, useState} from 'react';
import {CheckCircle2, Upload, UserCheck, X} from 'lucide-react';
import type {
  OnlineApplication,
  RegistrationPaymentMethod,
  School,
  SchoolClass,
  UserRole,
} from '../types';
import {formatFCFA} from '../utils/pdfGenerator';
import {getEffectiveRegistrationFee} from '../utils/storage';
import {parseNumericString, sanitizeNumericString} from '../utils/numberInput';

interface OnlineRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  schools: School[];
  classes: SchoolClass[];
  defaultSchoolId: string;
  defaultEstablishmentName?: string;
  customEstablishments?: string[];
  userRole: UserRole;
  onSubmitApplication: (app: OnlineApplication, validateImmediately: boolean) => void;
}

export const OnlineRegistrationModal: React.FC<OnlineRegistrationModalProps> = ({
  isOpen,
  onClose,
  schools,
  classes,
  defaultSchoolId,
  defaultEstablishmentName = '',
  customEstablishments = [],
  userRole,
  onSubmitApplication,
}) => {
  const canSelectAnySchool = userRole === 'super_admin';

  const getSchoolDefaults = (sid: string) => {
    const targetSchool = schools.find((s) => s.id === sid) ?? schools[0];
    const nextClasses = classes.filter((c) => c.schoolId === (targetSchool?.id ?? sid));
    const firstClass = nextClasses[0];
    return {
      schoolId: targetSchool?.id ?? sid,
      filiere: targetSchool?.programs[0] ?? 'Général',
      classId: firstClass?.id ?? '',
      tuitionFee: firstClass?.annualFee ?? 200000,
    };
  };

  const [schoolId, setSchoolId] = useState(defaultSchoolId);
  const [establishmentName, setEstablishmentName] = useState('');
  const [filiere, setFiliere] = useState(() => getSchoolDefaults(defaultSchoolId).filiere);
  const [desiredClassId, setDesiredClassId] = useState(
    () => getSchoolDefaults(defaultSchoolId).classId
  );
  const [academicYear, setAcademicYear] = useState('2026 - 2027');
  const [lastName, setLastName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [gender, setGender] = useState<'M' | 'F' | ''>('');
  const [birthDate, setBirthDate] = useState('2008-05-15');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('+242 06 ');
  const [registrationFeePaid, setRegistrationFeePaid] = useState<string>('');
  const [tuitionFee, setTuitionFee] = useState<string>(() => {
    const def = getSchoolDefaults(defaultSchoolId).tuitionFee;
    return def > 0 ? String(def) : '';
  });
  const [paymentMethod, setPaymentMethod] = useState<RegistrationPaymentMethod>('Espèces');
  const [photo, setPhoto] = useState<string | undefined>(undefined);
  const [resultInfo, setResultInfo] = useState<{ref: string; validated: boolean} | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const defs = getSchoolDefaults(defaultSchoolId);
    setSchoolId(defs.schoolId);
    setEstablishmentName(defaultEstablishmentName);
    setFiliere(defs.filiere);
    setDesiredClassId(defs.classId);
    setTuitionFee(defs.tuitionFee > 0 ? String(defs.tuitionFee) : '');
    setGender('');
    setAcademicYear('2026 - 2027');
    setRegistrationFeePaid('');
    setPaymentMethod('Espèces');
    setResultInfo(null);
    setError('');
  }, [isOpen, defaultSchoolId, defaultEstablishmentName]);

  if (!isOpen) return null;

  const activeSchoolObj = schools.find((s) => s.id === schoolId) ?? schools[0];
  const schoolClasses = classes.filter((c) => c.schoolId === schoolId);
  const schoolPrograms = activeSchoolObj?.programs ?? [];
  const selectedClassObj = schoolClasses.find((c) => c.id === desiredClassId) ?? schoolClasses[0];
  const effectiveRegistrationFee = activeSchoolObj
    ? getEffectiveRegistrationFee(activeSchoolObj, selectedClassObj)
    : 5000;
  const isSecretary = userRole === 'secretaire';

  const handleSchoolChange = (nextSchoolId: string) => {
    const defs = getSchoolDefaults(nextSchoolId);
    setSchoolId(defs.schoolId);
    setFiliere(defs.filiere);
    setDesiredClassId(defs.classId);
    setTuitionFee(defs.tuitionFee > 0 ? String(defs.tuitionFee) : '');
  };

  const handleClassChange = (nextClassId: string) => {
    setDesiredClassId(nextClassId);
    const cls = classes.find((c) => c.id === nextClassId);
    if (cls) {
      setTuitionFee(cls.annualFee > 0 ? String(cls.annualFee) : '');
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const submitWithStatus = (validateImmediately: boolean) => {
    if (!lastName.trim() || !firstName.trim() || !parentName.trim() || !parentPhone.trim()) {
      setError('Veuillez remplir le nom, le prénom, le parent/tuteur et le téléphone.');
      return;
    }
    if (gender !== 'M' && gender !== 'F') {
      setError('Veuillez sélectionner le sexe / genre (Masculin ou Féminin).');
      return;
    }
    if (!desiredClassId && schoolClasses.length > 0) {
      setError('Veuillez sélectionner une classe.');
      return;
    }

    const id = `app-${Date.now()}`;
    const refCode = `INSC-${activeSchoolObj?.logoText ?? 'UP'}-${String(Date.now()).slice(-4)}`;

    const trimmedEstablishment = establishmentName.trim();

    const application: OnlineApplication = {
      id,
      schoolId,
      establishmentName: trimmedEstablishment || undefined,
      desiredClassId: desiredClassId || schoolClasses[0]?.id || '',
      filiere: filiere.trim() || 'Général',
      academicYear: academicYear.trim() || '2026 - 2027',
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      gender,
      birthDate,
      previousSchool: trimmedEstablishment || 'Inscription interne',
      parentName: parentName.trim(),
      parentPhone: parentPhone.trim(),
      email: 'dossier-interne@univpro.cg',
      registrationFeePaid: isSecretary ? 0 : parseNumericString(registrationFeePaid, 0),
      tuitionFee: parseNumericString(tuitionFee, 0),
      paymentMethod,
      photo,
      submittedAt: new Date().toISOString().slice(0, 10),
      status: !isSecretary && validateImmediately ? 'Validée' : 'En attente',
    };

    onSubmitApplication(application, !isSecretary && validateImmediately);
    setResultInfo({ref: refCode, validated: !isSecretary && validateImmediately});
    setError('');
  };

  const resetAndClose = () => {
    setResultInfo(null);
    setEstablishmentName('');
    setLastName('');
    setFirstName('');
    setGender('');
    setParentName('');
    setParentPhone('+242 06 ');
    setPhoto(undefined);
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex flex-col justify-end sm:justify-center items-center bg-[#000000]/85 backdrop-blur-sm p-0 sm:p-4 pb-20 sm:pb-4 overflow-hidden"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-2xl max-h-[85vh] sm:max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#111111] border border-[#D4AF37] shadow-2xl overflow-hidden">
        <div className="sticky top-0 z-20 bg-[#000000] px-4 sm:px-6 py-4 flex items-center justify-between border-b border-[#D4AF37]">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#FACC15]">Nouvelle inscription élève / étudiant</h2>
            <p className="text-xs text-[#CBD5E1]">
              Réservé à l’administration
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#FACC15] hover:bg-[#111111] cursor-pointer"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {resultInfo ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-[#000000] border border-[#D4AF37] flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-[#FACC15]" />
            </div>
            <h3 className="text-xl font-bold text-[#FACC15]">
              {resultInfo.validated
                ? 'Inscription validée et élève ajouté !'
                : 'Dossier enregistré en attente'}
            </h3>
            <p className="text-sm text-[#CBD5E1]">
              Référence :{' '}
              <span className="font-mono font-semibold text-[#FACC15]">
                {resultInfo.ref}
              </span>
              .{' '}
              {resultInfo.validated
                ? `L'élève ${lastName.toUpperCase()} ${firstName} (${gender === 'F' ? 'Féminin' : 'Masculin'}) apparaît désormais dans la liste des étudiants de ${establishmentName.trim() || activeSchoolObj?.shortName}.`
                : `Fiche créée avec le statut « Inscription Non Payée / En attente de validation ». La Comptabilité encaissera les frais d'inscription (${formatFCFA(effectiveRegistrationFee)}) pour activer définitivement le dossier.`}
            </p>
            <button
              type="button"
              onClick={resetAndClose}
              className="w-full min-h-[46px] rounded-xl bg-[#FACC15] text-[#000000] font-bold hover:bg-[#EAB308] transition-colors cursor-pointer"
            >
              Terminer
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitWithStatus(!isSecretary);
            }}
            className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 pb-32"
            style={{ WebkitOverflowScrolling: 'touch' }}
          >
            {error && (
              <div className="p-3 rounded-xl bg-[#000000] border border-red-500/70 text-red-400 text-sm">
                {error}
              </div>
            )}

            {/* Identité de l'élève */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Nom *
                </label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Ex. Makaya"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/60 focus:outline-none focus:border-[#FACC15]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Prénom *
                </label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Ex. Destin"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/60 focus:outline-none focus:border-[#FACC15]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <fieldset className="min-w-0">
                <legend className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Sexe / Genre *
                </legend>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      {value: 'M', label: 'Masculin'},
                      {value: 'F', label: 'Féminin'},
                    ] as const
                  ).map((option) => {
                    const selected = gender === option.value;
                    return (
                      <label
                        key={option.value}
                        className={`flex items-center justify-center gap-2 min-h-[44px] px-3 rounded-xl border text-sm font-semibold cursor-pointer select-none touch-manipulation transition-colors ${
                          selected
                            ? 'bg-[#FACC15] text-[#000000] border-[#FACC15]'
                            : 'bg-[#000000] text-[#FFFFFF] border-[#D4AF37]/50 hover:border-[#FACC15]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="registration-gender"
                          value={option.value}
                          required
                          checked={selected}
                          onChange={() => {
                            setGender(option.value);
                            setError('');
                          }}
                          className="accent-[#000000] w-4 h-4 shrink-0"
                        />
                        <span>{option.label}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Date de naissance *
                </label>
                <input
                  type="date"
                  required
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FACC15]"
                />
              </div>
            </div>

            {/* Parent / Tuteur */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Nom du parent / tuteur *
                </label>
                <input
                  type="text"
                  required
                  value={parentName}
                  onChange={(e) => setParentName(e.target.value)}
                  placeholder="Ex. M. Patrick Moundele"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/60 focus:outline-none focus:border-[#FACC15]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Téléphone parent *
                </label>
                <input
                  type="tel"
                  required
                  value={parentPhone}
                  onChange={(e) => setParentPhone(e.target.value)}
                  placeholder="+242 06 ..."
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/60 focus:outline-none focus:border-[#FACC15]"
                />
              </div>
            </div>

            {/* Établissement & Filière */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Établissement (optionnel)
                </label>
                <input
                  type="text"
                  list="registration-establishments-list"
                  value={establishmentName}
                  onChange={(e) => {
                    const value = e.target.value;
                    setEstablishmentName(value);
                    if (canSelectAnySchool) {
                      const normalized = value.trim().toLowerCase();
                      const match = schools.find(
                        (s) =>
                          s.shortName.toLowerCase() === normalized ||
                          s.name.toLowerCase() === normalized
                      );
                      if (match && match.id !== schoolId) {
                        handleSchoolChange(match.id);
                      }
                    }
                  }}
                  placeholder={activeSchoolObj?.shortName || "Saisir le nom de l'établissement"}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/60 focus:outline-none focus:border-[#FACC15]"
                />
                <datalist id="registration-establishments-list">
                  {schools.map((s) => (
                    <option key={s.id} value={s.shortName}>
                      {s.name} ({s.city})
                    </option>
                  ))}
                  {customEstablishments.map((name) => (
                    <option key={`custom-${name}`} value={name} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Filière *
                </label>
                <select
                  value={filiere}
                  onChange={(e) => setFiliere(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FACC15]"
                >
                  {schoolPrograms.map((prog) => (
                    <option key={prog} value={prog}>
                      {prog}
                    </option>
                  ))}
                  {!schoolPrograms.includes(filiere) && filiere && (
                    <option value={filiere}>{filiere}</option>
                  )}
                </select>
              </div>
            </div>

            {/* Classe & Année scolaire */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Classe *
                </label>
                <select
                  value={desiredClassId}
                  onChange={(e) => handleClassChange(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FACC15]"
                >
                  {schoolClasses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.level})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Année scolaire *
                </label>
                <select
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FACC15]"
                >
                  <option value="2025 - 2026">2025 - 2026</option>
                  <option value="2026 - 2027">2026 - 2027</option>
                  <option value="2027 - 2028">2027 - 2028</option>
                </select>
              </div>
            </div>

            {/* Frais d'inscription & Scolarité */}
            <div className="p-4 rounded-xl bg-[#000000] border border-[#D4AF37] space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#FACC15]">
                  Frais d'inscription (fiche)
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#111111] border border-[#D4AF37] text-[#FACC15] text-xs font-bold">
                  Inscription Non Payée / En attente de validation
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm tabular-nums">
                <span className="text-[#CBD5E1]">
                  Montant fixé pour {selectedClassObj?.name || activeSchoolObj?.shortName} :
                </span>
                <strong className="text-[#FACC15]">
                  {formatFCFA(effectiveRegistrationFee)}
                </strong>
              </div>
              <p className="text-xs text-[#CBD5E1]">
                La validation définitive et l'encaissement des frais d'inscription sont effectués par le compartiment <strong className="text-[#FFFFFF]">Comptabilité</strong>.
              </p>
            </div>

            {!isSecretary && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                    Frais d'inscription encaissés (FCFA)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={registrationFeePaid}
                    placeholder="Ex. 5000"
                    onChange={(e) => setRegistrationFeePaid(sanitizeNumericString(e.target.value))}
                    onFocus={(e) => { if (e.target.value === '0') setRegistrationFeePaid(''); }}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/50 tabular-nums focus:outline-none focus:border-[#FACC15]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                    Frais de scolarité (FCFA)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={tuitionFee}
                    placeholder="Ex. 200000"
                    onChange={(e) => setTuitionFee(sanitizeNumericString(e.target.value))}
                    onFocus={(e) => { if (e.target.value === '0') setTuitionFee(''); }}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/50 tabular-nums focus:outline-none focus:border-[#FACC15]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                    Mode de paiement
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as RegistrationPaymentMethod)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FACC15]"
                  >
                    <option value="Espèces">Espèces</option>
                    <option value="MTN MoMo">MTN MoMo</option>
                    <option value="Airtel Money">Airtel Money</option>
                    <option value="Virement bancaire">Virement bancaire</option>
                  </select>
                </div>
              </div>
            )}

            <div className="p-3 rounded-xl bg-[#000000] border border-[#D4AF37]/50 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#CBD5E1] tabular-nums">
                Frais d'inscription :{' '}
                <strong className="text-[#FACC15]">
                  {formatFCFA(effectiveRegistrationFee)}
                </strong>
              </span>
              <span className="text-[#CBD5E1] tabular-nums">
                Scolarité annuelle : <strong className="text-[#FACC15]">{formatFCFA(Number(tuitionFee) || 0)}</strong>
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                Photo d'identité (optionnel)
              </label>
              <label className="flex items-center gap-3 min-h-[46px] px-4 py-2 rounded-xl border border-dashed border-[#D4AF37]/60 hover:border-[#FACC15] cursor-pointer bg-[#000000]">
                <Upload className="w-4 h-4 text-[#FACC15]" />
                <span className="text-xs text-[#CBD5E1]">
                  {photo ? 'Photo sélectionnée (prête)' : 'Importer une photo de l’élève'}
                </span>
                <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
              </label>
            </div>

            <div className="sticky bottom-0 z-20 bg-[#000000] p-4 border-t border-[#D4AF37]/40 mt-4 -mx-4 sm:-mx-6 -mb-4 sm:-mb-6">
              {isSecretary ? (
                <button
                  type="submit"
                  className="w-full min-h-[48px] rounded-xl bg-[#FACC15] text-[#000000] font-bold text-sm hover:bg-[#EAB308] transition-colors cursor-pointer shadow-lg"
                >
                  Enregistrer — En attente de validation comptable
                </button>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => submitWithStatus(false)}
                    className="w-full min-h-[46px] rounded-xl bg-transparent border border-[#D4AF37] text-[#FACC15] font-bold text-sm hover:bg-[#000000] transition-colors cursor-pointer"
                  >
                    Enregistrer (En attente)
                  </button>
                  <button
                    type="submit"
                    className="w-full min-h-[46px] rounded-xl bg-[#FACC15] text-[#000000] font-bold text-sm hover:bg-[#EAB308] transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>Valider l'inscription</span>
                  </button>
                </div>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

import React, {useEffect, useState} from 'react';
import {Building2, CheckCircle2, X} from 'lucide-react';
import type {ContactRequest, EstablishmentCategory} from '../types';

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  prefilledOffer?: string;
  onSubmitContact: (request: ContactRequest) => void;
}

export const ContactModal: React.FC<ContactModalProps> = ({
  isOpen,
  onClose,
  prefilledOffer,
  onSubmitContact,
}) => {
  const [directorName, setDirectorName] = useState('');
  const [phone, setPhone] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [city, setCity] = useState('');
  const [establishmentType, setEstablishmentType] = useState<EstablishmentCategory>('École');
  const [estimatedStudents, setEstimatedStudents] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setSent(false);
    setError('');
    if (prefilledOffer) {
      if (prefilledOffer.includes('Institut') || prefilledOffer.includes('Universités')) {
        setEstablishmentType('Institut');
      } else {
        setEstablishmentType('École');
      }
      setMessage(
        `Bonjour, je souhaite équiper notre établissement avec cette offre UnivPro :\n${prefilledOffer}`
      );
    } else {
      setMessage('');
    }
  }, [isOpen, prefilledOffer]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !directorName.trim() ||
      !phone.trim() ||
      !schoolName.trim() ||
      !city.trim() ||
      !estimatedStudents.trim()
    ) {
      setError('Veuillez remplir tous les champs obligatoires (*).');
      return;
    }

    onSubmitContact({
      id: `lead-${Date.now()}`,
      directorName: directorName.trim(),
      phone: phone.trim(),
      schoolName: schoolName.trim(),
      city: city.trim(),
      establishmentType,
      estimatedStudents: estimatedStudents.trim(),
      message: message.trim() || 'Demande de rappel pour installation et abonnement UnivPro.',
      offerSummary: prefilledOffer || undefined,
      status: 'Nouvelle',
      createdAt: new Date().toISOString().slice(0, 10),
    });

    setSent(true);
    setError('');
  };

  const handleClose = () => {
    setSent(false);
    setDirectorName('');
    setPhone('');
    setSchoolName('');
    setCity('');
    setEstablishmentType('École');
    setEstimatedStudents('');
    setMessage('');
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl">
        <div className="sticky top-0 z-10 bg-[#0A1931] px-6 py-4 flex items-center justify-between gap-3 border-b-2 border-[#D4AF37]">
          <div className="flex items-start gap-2.5">
            <Building2 className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white leading-snug">
                Je suis directeur / responsable - Je veux UnivPro pour mon établissement
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {sent ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-950/70 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h3 className="text-xl font-bold text-[#0A1931] dark:text-white">
              Demande transmise à l'équipe UnivPro
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Merci <span className="font-semibold text-[#0A1931] dark:text-[#D4AF37]">{directorName}</span>.
              Votre demande pour <span className="font-semibold">{schoolName}</span> a bien été enregistrée.
              Nous vous rappellerons rapidement au <span className="font-semibold">{phone}</span> pour l'installation et l'abonnement.
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="w-full min-h-[46px] rounded-xl bg-[#0A1931] dark:bg-[#162C52] dark:border dark:border-[#D4AF37]/50 text-[#D4AF37] font-bold text-sm hover:bg-[#12284B] dark:hover:bg-[#1E3B6E] cursor-pointer"
            >
              Fermer
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="p-3.5 rounded-xl bg-[#0A1931]/5 dark:bg-[#162C52]/70 border border-[#D4AF37]/40 text-xs sm:text-sm text-[#0A1931] dark:text-slate-100 leading-relaxed font-medium">
              UnivPro est réservé aux écoles, instituts, directeurs et responsables d'établissements.
              Remplissez ce formulaire, on vous rappelle pour l'installation et l'abonnement.
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm">
                {error}
              </div>
            )}

            {prefilledOffer && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-[#D4AF37]/60 text-xs text-[#0A1931] dark:text-slate-100">
                <div className="font-bold text-[#B59024] dark:text-[#D4AF37] mb-0.5">
                  Offre sélectionnée :
                </div>
                <div>{prefilledOffer}</div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Nom du responsable *
                </label>
                <input
                  type="text"
                  required
                  value={directorName}
                  onChange={(e) => setDirectorName(e.target.value)}
                  placeholder="Ex. M. Placide Makosso"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white dark:placeholder-slate-400 focus:outline-none focus:border-[#0A1931] dark:focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Téléphone / WhatsApp *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+242 06 ..."
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white dark:placeholder-slate-400 focus:outline-none focus:border-[#0A1931] dark:focus:border-[#D4AF37]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Nom de votre école ou institut *
                </label>
                <input
                  type="text"
                  required
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="Ex. Complexe Scolaire Espoir"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white dark:placeholder-slate-400 focus:outline-none focus:border-[#0A1931] dark:focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Ville *
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Ex. Brazzaville, Pointe-Noire..."
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white dark:placeholder-slate-400 focus:outline-none focus:border-[#0A1931] dark:focus:border-[#D4AF37]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Type d'établissement *
                </label>
                <select
                  value={establishmentType}
                  onChange={(e) => setEstablishmentType(e.target.value as EstablishmentCategory)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0A1931] dark:focus:border-[#D4AF37]"
                >
                  <option value="École">École</option>
                  <option value="Institut">Institut</option>
                  <option value="Université">Université</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Nombre d'élèves / étudiants estimé *
                </label>
                <input
                  type="text"
                  required
                  value={estimatedStudents}
                  onChange={(e) => setEstimatedStudents(e.target.value)}
                  placeholder="Ex. 150 élèves"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white dark:placeholder-slate-400 focus:outline-none focus:border-[#0A1931] dark:focus:border-[#D4AF37]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Message
              </label>
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Précisez vos besoins (installation, démonstration, effectif, calendrier...)"
                className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white dark:placeholder-slate-400 focus:outline-none focus:border-[#0A1931] dark:focus:border-[#D4AF37]"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#D4AF37] text-[#0A1931] font-bold text-sm hover:bg-[#E5C158] transition-colors cursor-pointer"
            >
              Envoyer la demande commerciale
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

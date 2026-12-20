import React, {useEffect, useState} from 'react';
import {Building2, CheckCircle2, X} from 'lucide-react';
import type {ContactRequest, EstablishmentCategory} from '../types';
import {CONGO_CITIES} from '../utils/storage';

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
      if (prefilledOffer.includes('Préscolaire')) {
        setEstablishmentType('Préscolaire');
      } else if (prefilledOffer.includes('Universités')) {
        setEstablishmentType('Université');
      } else if (prefilledOffer.includes('Institut')) {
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#000000]/80 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#111111] border border-[#D4AF37] shadow-2xl">
        <div className="sticky top-0 z-10 bg-[#000000] px-6 py-4 flex items-center justify-between gap-3 border-b border-[#D4AF37]">
          <div className="flex items-start gap-2.5">
            <Building2 className="w-5 h-5 text-[#FACC15] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#FACC15] leading-snug">
                Je suis directeur / responsable - Je veux UnivPro pour mon établissement
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#FACC15] hover:bg-[#111111] cursor-pointer shrink-0"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {sent ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-[#000000] border border-[#D4AF37] flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-[#FACC15]" />
            </div>
            <h3 className="text-xl font-bold text-[#FACC15]">
              Demande transmise à l'équipe UnivPro
            </h3>
            <p className="text-sm text-[#CBD5E1]">
              Merci <span className="font-semibold text-[#FACC15]">{directorName}</span>.
              Votre demande pour <span className="font-semibold text-[#FFFFFF]">{schoolName}</span> a bien été enregistrée.
              Nous vous rappellerons rapidement au <span className="font-semibold text-[#FFFFFF]">{phone}</span> pour l'installation et l'abonnement.
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="w-full min-h-[46px] rounded-xl bg-[#FACC15] text-[#000000] font-bold text-sm hover:bg-[#EAB308] cursor-pointer"
            >
              Fermer
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="p-3.5 rounded-xl bg-[#000000] border border-[#D4AF37]/60 text-xs sm:text-sm text-[#CBD5E1] leading-relaxed font-medium">
              UnivPro est réservé aux écoles, instituts, directeurs et responsables d'établissements.
              Remplissez ce formulaire, on vous rappelle pour l'installation et l'abonnement.
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-[#000000] border border-red-500/70 text-red-400 text-sm">
                {error}
              </div>
            )}

            {prefilledOffer && (
              <div className="p-3 rounded-xl bg-[#000000] border border-[#D4AF37] text-xs text-[#CBD5E1]">
                <div className="font-bold text-[#FACC15] mb-0.5">
                  Offre sélectionnée :
                </div>
                <div>{prefilledOffer}</div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Nom du responsable *
                </label>
                <input
                  type="text"
                  required
                  value={directorName}
                  onChange={(e) => setDirectorName(e.target.value)}
                  placeholder="Ex. M. Placide Makosso"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/60 focus:outline-none focus:border-[#FACC15]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Téléphone / WhatsApp *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+242 06 ..."
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/60 focus:outline-none focus:border-[#FACC15]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Nom de votre école ou institut *
                </label>
                <input
                  type="text"
                  required
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="Ex. Complexe Scolaire Espoir"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/60 focus:outline-none focus:border-[#FACC15]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Ville (République du Congo) *
                </label>
                <input
                  type="text"
                  list="congo-cities-list"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Ex. Brazzaville, Pointe-Noire, Dolisie..."
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/60 focus:outline-none focus:border-[#FACC15]"
                />
                <datalist id="congo-cities-list">
                  {CONGO_CITIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Type d'établissement *
                </label>
                <select
                  value={establishmentType}
                  onChange={(e) => setEstablishmentType(e.target.value as EstablishmentCategory)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FACC15]"
                >
                  <option value="Préscolaire">Préscolaire</option>
                  <option value="École">École</option>
                  <option value="Institut">Institut</option>
                  <option value="Université">Université</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  {establishmentType === 'Préscolaire'
                    ? "Nombre d'enfants estimé *"
                    : "Nombre d'élèves / étudiants estimé *"}
                </label>
                <input
                  type="text"
                  required
                  value={estimatedStudents}
                  onChange={(e) => setEstimatedStudents(e.target.value)}
                  placeholder={
                    establishmentType === 'Préscolaire' ? 'Ex. 45 enfants' : 'Ex. 150 élèves'
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/60 focus:outline-none focus:border-[#FACC15]"
                />
              </div>
            </div>

            {establishmentType === 'Préscolaire' && (
              <div className="p-3 rounded-xl bg-[#000000] border border-[#D4AF37]/60 text-xs text-[#FACC15] font-medium">
                Classes proposées automatiquement : <strong>Petite Section</strong>,{' '}
                <strong>Moyenne Section</strong>, <strong>Grande Section</strong>.
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                Message
              </label>
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Précisez vos besoins (installation, démonstration, effectif, calendrier...)"
                className="w-full p-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/60 focus:outline-none focus:border-[#FACC15]"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#FACC15] text-[#000000] font-bold text-sm hover:bg-[#EAB308] transition-colors cursor-pointer"
            >
              Envoyer la demande commerciale
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

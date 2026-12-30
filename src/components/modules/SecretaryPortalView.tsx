import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Camera,
  CheckCircle2,
  CreditCard,
  FileBadge,
  FileText,
  Search,
  UserCheck,
  Users,
} from 'lucide-react';
import type { ScolaProState, Student } from '../../types';
import {
  generateExamListPDF,
  generateSchoolCertificatePDF,
  generateStudentCardPDF,
} from '../../utils/pdfGenerator';
import { Avatar } from '../Avatar';

export type SecretaryTab = 'dossiers' | 'inscriptions' | 'examens' | 'trombi';

interface SecretaryPortalViewProps {
  tab: SecretaryTab;
  state: ScolaProState;
  onApproveRegistration: (regId: string) => void;
  onUpdateStudent: (studentId: string, patch: Partial<Student>) => void;
  onTransferStudent: (studentId: string, targetSchoolId: string, reason: string) => void;
  onToast: (msg: string) => void;
}

export const SecretaryPortalView: React.FC<SecretaryPortalViewProps> = ({
  tab,
  state,
  onApproveRegistration,
  onUpdateStudent,
  onTransferStudent,
  onToast,
}) => {
  const school = state.schools.find((s) => s.id === state.activeSchoolId) || state.schools[0];
  const [search, setSearch] = useState('');
  const [transferTarget, setTransferTarget] = useState(
    state.schools.find((s) => s.id !== school.id)?.id || state.schools[0].id
  );
  const [transferStudentId, setTransferStudentId] = useState<string | null>(null);

  const filteredStudents = state.students.filter((s) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      s.firstName.toLowerCase().includes(q) ||
      s.lastName.toLowerCase().includes(q) ||
      s.matricule.toLowerCase().includes(q) ||
      s.className.toLowerCase().includes(q)
    );
  });

  const examCandidates = state.students.filter((s) => s.examCandidate);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#FFD700]/30 bg-[#0B0D12] px-4 py-3 text-xs text-slate-300">
        <strong className="text-[#FFD700]">Espace Secrétaire</strong> — Inscriptions, dossiers élèves, transferts, cartes &amp; certificats PDF, BEPC/BAC et photo de classe.
        (Pas d&apos;accès aux notes détaillées, finances, salaires ni abonnements.)
      </div>

      {/* ONGLET 1 : FICHES ÉLÈVES, PRÉ-INSCRIPTION, TRANSFERT & PDF */}
      {tab === 'dossiers' && (
        <div className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un élève (nom, matricule, classe)..."
              className="w-full rounded-xl border border-[#FFD700]/30 bg-[#0B0D12] py-2.5 pl-9 pr-3 text-sm text-white"
            />
          </div>

          <div className="space-y-2.5">
            {filteredStudents.map((s) => (
              <div
                key={s.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-[#0B0D12] p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-3">
                  <Avatar src={s.photoUrl} name={`${s.firstName} ${s.lastName}`} size="lg" />
                  <div>
                    <p className="text-sm font-extrabold text-white">
                      {s.firstName} {s.lastName}
                    </p>
                    <p className="text-xs text-[#FFD700]">
                      {s.className} · {s.matricule}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Parent : {s.parentName} ({s.parentPhone})
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => generateStudentCardPDF(school, s)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#FFD700]/40 bg-[#081226] px-2.5 py-1.5 text-[11px] font-bold text-[#FFD700]"
                  >
                    <CreditCard className="h-3.5 w-3.5" /> Carte PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => generateSchoolCertificatePDF(school, s)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#FFD700]/40 bg-[#081226] px-2.5 py-1.5 text-[11px] font-bold text-[#FFD700]"
                  >
                    <FileText className="h-3.5 w-3.5" /> Certificat PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateStudent(s.id, { preRegisteredNextYear: !s.preRegisteredNextYear });
                      onToast(
                        s.preRegisteredNextYear
                          ? `Pré-inscription annulée pour ${s.firstName}.`
                          : `${s.firstName} pré-inscrit(e) pour l'année prochaine !`
                      );
                    }}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${
                      s.preRegisteredNextYear
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                        : 'border border-white/15 bg-[#05070B] text-slate-300'
                    }`}
                  >
                    {s.preRegisteredNextYear ? 'Pré-inscrit(e) ✓' : 'Pré-inscrire'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTransferStudentId(s.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-950/50 px-2.5 py-1.5 text-[11px] font-bold text-sky-300"
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5" /> Transférer
                  </button>
                </div>
              </div>
            ))}
          </div>

          {transferStudentId && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
              <div className="w-full max-w-sm space-y-3 rounded-2xl border border-[#FFD700]/45 bg-[#081226] p-5">
                <h3 className="text-base font-extrabold text-[#FFD700]">Transférer l&apos;élève</h3>
                <select
                  value={transferTarget}
                  onChange={(e) => setTransferTarget(e.target.value)}
                  className="w-full rounded-xl border border-white/20 bg-[#05070B] px-3 py-2 text-sm text-white"
                >
                  {state.schools
                    .filter((s) => s.id !== school.id)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.city})
                      </option>
                    ))}
                </select>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onTransferStudent(transferStudentId, transferTarget, 'Déménagement familial');
                      setTransferStudentId(null);
                    }}
                    className="flex-1 rounded-xl bg-[#FFD700] py-2 text-xs font-extrabold text-[#05070B]"
                  >
                    Confirmer
                  </button>
                  <button
                    type="button"
                    onClick={() => setTransferStudentId(null)}
                    className="rounded-xl bg-white/10 px-4 py-2 text-xs font-bold text-white"
                  >
                    Annuler
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ONGLET 2 : INSCRIPTIONS EN LIGNE & ALERTE DOUBLON */}
      {tab === 'inscriptions' && (
        <div className="space-y-3">
          {state.onlineRegistrations.map((reg) => (
            <div key={reg.id} className="rounded-2xl border border-white/10 bg-[#0B0D12] p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-extrabold text-white">
                    {reg.studentFirstName} {reg.studentLastName} — {reg.desiredClass}
                  </p>
                  <p className="text-xs text-slate-400">
                    Parent : {reg.parentName} ({reg.parentPhone}) · École précédente : {reg.previousSchool}
                  </p>
                </div>
                {reg.status === 'En attente' ? (
                  <button
                    type="button"
                    onClick={() => onApproveRegistration(reg.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFD700] px-3.5 py-2 text-xs font-extrabold text-[#05070B]"
                  >
                    <UserCheck className="h-4 w-4" /> Valider le dossier
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-950 px-2.5 py-1 text-xs font-bold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" /> {reg.status}
                  </span>
                )}
              </div>
              {reg.duplicateWarning && (
                <div className="flex items-center gap-2 rounded-lg border border-red-500/45 bg-red-950/50 px-3 py-2 text-xs font-bold text-red-200">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{reg.duplicateWarning}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ONGLET 3 : LISTE BEPC / BAC */}
      {tab === 'examens' && (
        <div className="rounded-2xl border border-white/10 bg-[#0B0D12] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#FFD700]">
              <FileBadge className="h-4 w-4" /> Candidats Examens Officiels (BEPC / BAC / Licence)
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  generateExamListPDF(
                    school,
                    'BEPC',
                    examCandidates.filter((c) => c.examCandidate === 'BEPC')
                  )
                }
                className="rounded-xl bg-[#FFD700] px-3.5 py-2 text-xs font-extrabold text-[#05070B]"
              >
                PDF BEPC
              </button>
              <button
                type="button"
                onClick={() =>
                  generateExamListPDF(
                    school,
                    'BAC',
                    examCandidates.filter((c) => c.examCandidate === 'BAC')
                  )
                }
                className="rounded-xl border border-[#FFD700]/45 bg-[#081226] px-3.5 py-2 text-xs font-bold text-[#FFD700]"
              >
                PDF BAC
              </button>
            </div>
          </div>
          <div className="divide-y divide-white/10">
            {examCandidates.map((s) => (
              <div key={s.id} className="flex items-center justify-between py-2.5 text-sm">
                <div className="flex items-center gap-2.5">
                  <Avatar src={s.photoUrl} name={`${s.firstName} ${s.lastName}`} size="sm" />
                  <span className="font-bold text-white">{s.firstName} {s.lastName}</span>
                  <span className="text-xs text-slate-400">{s.className}</span>
                </div>
                <span className="rounded-md bg-[#FFD700]/15 px-2 py-0.5 text-xs font-bold text-[#FFD700]">
                  {s.examCandidate}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ONGLET 4 : PHOTO DE CLASSE / TROMBINOSCOPE */}
      {tab === 'trombi' && (
        <div className="rounded-2xl border border-white/10 bg-[#0B0D12] p-4 space-y-4">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#FFD700]">
            <Camera className="h-4 w-4" /> Photo de classe &amp; Trombinoscope
          </h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {state.students.map((s) => (
              <div
                key={s.id}
                className="flex flex-col items-center rounded-xl border border-white/10 bg-[#081226] p-3 text-center"
              >
                <Avatar src={s.photoUrl} name={`${s.firstName} ${s.lastName}`} size="xl" />
                <p className="mt-2 text-xs font-extrabold text-white">
                  {s.firstName} {s.lastName}
                </p>
                <p className="text-[11px] text-[#FFD700]">{s.className}</p>
                <p className="text-[10px] text-slate-400">{s.matricule}</p>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Users className="h-4 w-4 text-[#FFD700]" />
            <span>{state.students.length} dossiers actifs affichés</span>
          </div>
        </div>
      )}
    </div>
  );
};

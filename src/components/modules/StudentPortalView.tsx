import React, { useState } from 'react';
import {
  BookOpen,
  Calendar,
  CreditCard,
  FileText,
  Smartphone,
  X,
} from 'lucide-react';
import type { MobileMoneyProvider, PaymentRecord, ScolaProState } from '../../types';
import { computeStudentAverage, formatFCFA } from '../../utils/storage';
import {
  generateBulletinPDF,
  generateReceiptPDF,
  generateSchoolCertificatePDF,
  generateStudentCardPDF,
} from '../../utils/pdfGenerator';
import { Avatar } from '../Avatar';

export type StudentUniTab = 'notes' | 'devoirs' | 'emploi' | 'paiements';

interface StudentPortalViewProps {
  tab: StudentUniTab;
  state: ScolaProState;
  studentId?: string;
  onMarkPaymentPaid: (
    paymentId: string,
    method: MobileMoneyProvider,
    reference: string
  ) => PaymentRecord | undefined;
  onToast: (msg: string) => void;
}

export const StudentPortalView: React.FC<StudentPortalViewProps> = ({
  tab,
  state,
  studentId,
  onMarkPaymentPaid,
  onToast,
}) => {
  // STRICTEMENT l'élève / étudiant connecté
  const me =
    (studentId ? state.students.find((s) => s.id === studentId) : undefined) ||
    state.students.find((s) => s.id === 's-kevin') ||
    state.students.find((s) => s.id === 's-emmanuel') ||
    state.students[0];
  const school = state.schools.find((s) => s.id === me?.schoolId) || state.schools[0];

  const [momoTarget, setMomoTarget] = useState<PaymentRecord | null>(null);
  const [momoProvider, setMomoProvider] = useState<'Airtel Money' | 'MTN MoMo'>('Airtel Money');
  const [momoPhone, setMomoPhone] = useState(me?.parentPhone || '+242 06 903 14 55');

  if (!me) {
    return (
      <div className="rounded-2xl border border-[#FFD700]/30 bg-[#0B0D12] p-6 text-center text-sm text-slate-300">
        Aucun dossier élève associé à ce compte.
      </div>
    );
  }

  const myGrades = state.grades.filter((g) => g.studentId === me.id);
  const myAvg = computeStudentAverage(me.id, state.grades);
  const myHomework = state.homework.filter((h) => h.classId === me.classId);
  const mySchedule = state.schedule.filter((sc) => sc.classId === me.classId);
  const myPayments = state.payments.filter((p) => p.studentId === me.id);

  const isUni = school.type === 'universite' || school.type === 'institut';

  const handlePay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!momoTarget) return;
    const ref = `${momoProvider === 'Airtel Money' ? 'AIR' : 'MTN'}-${Math.floor(1000000 + Math.random() * 9000000)}`;
    const updated = onMarkPaymentPaid(momoTarget.id, momoProvider, ref);
    if (updated) {
      generateReceiptPDF(school, me, updated);
      onToast(`Paiement ${momoProvider} validé ! Reçu PDF généré.`);
    }
    setMomoTarget(null);
  };

  return (
    <div className="space-y-4">
      {/* Carte identité Élève / Étudiant */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FFD700]/35 bg-[#0B0D12] p-4">
        <div className="flex items-center gap-3">
          <Avatar src={me.photoUrl} name={`${me.firstName} ${me.lastName}`} size="lg" />
          <div>
            <p className="text-xs font-bold uppercase text-[#FFD700]">
              {isUni ? 'Espace Étudiant' : 'Espace Élève'} · {school.name}
            </p>
            <h2 className="text-lg font-extrabold text-white">
              {me.firstName} {me.lastName}
            </h2>
            <p className="text-[11px] text-slate-400">
              {me.className} · Matricule {me.matricule} · Données strictement personnelles
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => generateStudentCardPDF(school, me)}
            className="rounded-xl border border-[#FFD700]/45 bg-[#081226] px-3 py-2 text-xs font-bold text-[#FFD700]"
          >
            Ma carte PDF
          </button>
          <button
            type="button"
            onClick={() => generateSchoolCertificatePDF(school, me)}
            className="rounded-xl border border-[#FFD700]/45 bg-[#081226] px-3 py-2 text-xs font-bold text-[#FFD700]"
          >
            Certificat PDF
          </button>
        </div>
      </div>

      {/* ONGLET 1 : MES NOTES & MOYENNE */}
      {tab === 'notes' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0B0D12] p-5">
            <div>
              <p className="text-xs text-slate-400">Ma moyenne générale</p>
              <p className="text-3xl font-extrabold text-[#FFD700] tabular-nums">{myAvg.toFixed(1)}/20</p>
            </div>
            <button
              type="button"
              onClick={() => generateBulletinPDF(school, me, [me], myGrades, [])}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFD700] px-4 py-2.5 text-xs font-extrabold text-[#05070B]"
            >
              <FileText className="h-4 w-4" /> Mon relevé PDF
            </button>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#0B0D12] divide-y divide-white/10">
            {myGrades.map((g) => (
              <div key={g.id} className="flex items-center justify-between px-4 py-3 text-sm">
                <div>
                  <p className="font-bold text-white">{g.subject} ({g.type})</p>
                  <p className="text-xs text-slate-400">{g.date} · {g.teacherName} · Coef {g.coef}</p>
                </div>
                <span className="text-lg font-extrabold text-[#FFD700] tabular-nums">{g.score}/20</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ONGLET 2 : MES DEVOIRS */}
      {tab === 'devoirs' && (
        <div className="space-y-3">
          {myHomework.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#0B0D12] p-6 text-center text-xs text-slate-400">
              <BookOpen className="mx-auto mb-2 h-6 w-6 text-[#FFD700]" />
              Aucun devoir en attente pour {me.className}.
            </div>
          ) : (
            myHomework.map((hw) => (
              <div key={hw.id} className="rounded-2xl border border-white/10 bg-[#0B0D12] p-4 space-y-2">
                <p className="text-xs font-bold text-[#FFD700]">{hw.subject} · {hw.kind} · {hw.dueDate}</p>
                <h3 className="text-base font-extrabold text-white">{hw.title}</h3>
                <p className="text-xs text-slate-300">{hw.description}</p>
              </div>
            ))
          )}
        </div>
      )}

      {/* ONGLET 3 : MON EMPLOI DU TEMPS */}
      {tab === 'emploi' && (
        <div className="rounded-2xl border border-white/10 bg-[#0B0D12] p-4 space-y-2.5">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#FFD700]">
            <Calendar className="h-4 w-4" /> Mon emploi du temps ({me.className})
          </h3>
          {mySchedule.map((slot) => (
            <div key={slot.id} className="flex items-center justify-between rounded-xl bg-[#081226] p-3 text-xs">
              <div>
                <p className="font-bold text-white">{slot.day} · {slot.startTime} - {slot.endTime}</p>
                <p className="text-slate-400">{slot.roomName} · {slot.teacherName}</p>
              </div>
              <span className="font-bold text-[#FFD700]">{slot.subject}</span>
            </div>
          ))}
        </div>
      )}

      {/* ONGLET 4 : MES PAIEMENTS */}
      {tab === 'paiements' && (
        <div className="rounded-2xl border border-white/10 bg-[#0B0D12] overflow-hidden">
          <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3 text-sm font-extrabold text-[#FFD700]">
            <CreditCard className="h-4 w-4" /> Mes frais de scolarité &amp; reçus
          </div>
          <div className="divide-y divide-white/10">
            {myPayments.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5 text-sm">
                <div>
                  <p className="font-bold text-white">{p.monthLabel}</p>
                  <p className="text-xs text-slate-400">{formatFCFA(p.amount)} · {p.method}</p>
                </div>
                {p.status === 'paye' ? (
                  <button
                    type="button"
                    onClick={() => generateReceiptPDF(school, me, p)}
                    className="rounded-lg border border-[#FFD700]/45 px-3 py-1.5 text-xs font-bold text-[#FFD700]"
                  >
                    Reçu PDF
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setMomoTarget(p)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#FFD700] px-3 py-1.5 text-xs font-extrabold text-[#05070B]"
                  >
                    <Smartphone className="h-3.5 w-3.5" /> Payer
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {momoTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <form onSubmit={handlePay} className="w-full max-w-sm space-y-3 rounded-2xl border border-[#FFD700]/45 bg-[#081226] p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#FFD700]">Mobile Money</h3>
              <button type="button" onClick={() => setMomoTarget(null)}><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <p className="text-xs text-slate-300">{momoTarget.monthLabel} — {formatFCFA(momoTarget.amount)}</p>
            <div className="grid grid-cols-2 gap-2">
              {(['Airtel Money', 'MTN MoMo'] as const).map((prov) => (
                <button
                  key={prov}
                  type="button"
                  onClick={() => setMomoProvider(prov)}
                  className={`rounded-xl py-2 text-xs font-extrabold ${momoProvider === prov ? 'bg-[#FFD700] text-[#05070B]' : 'bg-[#05070B] text-white border border-white/15'}`}
                >
                  {prov}
                </button>
              ))}
            </div>
            <input
              required
              value={momoPhone}
              onChange={(e) => setMomoPhone(e.target.value)}
              className="w-full rounded-xl border border-white/20 bg-[#05070B] px-3 py-2 text-sm text-white"
            />
            <button type="submit" className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-extrabold text-white">
              Confirmer paiement
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Cake,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  FileText,
  Gavel,
  HeartPulse,
  MessageSquare,
  Phone,
  Send,
  Smartphone,
  Stethoscope,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type { MobileMoneyProvider, PaymentRecord, ScolaProState } from '../../types';
import {
  buildWhatsAppLink,
  computeClassRanking,
  computeSiblingDiscount,
  computeStudentAverage,
  formatFCFA,
  hasThreeConsecutiveAbsences,
  isBirthdayToday,
} from '../../utils/storage';
import {
  generateBulletinPDF,
  generateGoodConductPDF,
  generateLivretScolairePDF,
  generateReceiptPDF,
  generateSchoolCertificatePDF,
  generateStudentCardPDF,
} from '../../utils/pdfGenerator';
import { Avatar } from '../Avatar';
import { ProgressionLineChart } from '../Charts';

export type ParentTab = 'enfants' | 'notes' | 'paiements' | 'devoirs' | 'chat';

interface ParentPortalViewProps {
  tab: ParentTab;
  state: ScolaProState;
  selectedChildId: string;
  allowedStudentIds?: string[];
  familyKey?: string;
  parentName?: string;
  onSelectChild: (id: string) => void;
  onMarkPaymentPaid: (
    paymentId: string,
    method: MobileMoneyProvider,
    reference: string
  ) => PaymentRecord | undefined;
  onSendMessage: (
    text: string,
    senderRole: 'parent' | 'enseignant',
    meta?: { threadKey?: string; studentId?: string; senderName?: string }
  ) => void;
  onToast: (msg: string) => void;
}

export const ParentPortalView: React.FC<ParentPortalViewProps> = ({
  tab,
  state,
  selectedChildId,
  allowedStudentIds,
  familyKey,
  parentName,
  onSelectChild,
  onMarkPaymentPaid,
  onSendMessage,
  onToast,
}) => {
  const familyChildren =
    allowedStudentIds && allowedStudentIds.length > 0
      ? state.students.filter((s) => allowedStudentIds.includes(s.id))
      : familyKey
      ? state.students.filter((s) => s.siblingGroupId === familyKey)
      : state.students.filter((s) => s.siblingGroupId === 'fam-moukala');
  const child =
    familyChildren.find((c) => c.id === selectedChildId) || familyChildren[0];
  const childSchool = state.schools.find((s) => s.id === child?.schoolId) || state.schools[0];

  const [momoTarget, setMomoTarget] = useState<PaymentRecord | null>(null);
  const [momoProvider, setMomoProvider] = useState<'Airtel Money' | 'MTN MoMo'>('Airtel Money');
  const [momoPhone, setMomoPhone] = useState(child?.parentPhone || '+242 06 600 12 34');
  const [chatInput, setChatInput] = useState('');
  const [previewImg, setPreviewImg] = useState<{ src: string; caption: string } | null>(null);

  if (!child) {
    return (
      <div className="rounded-2xl border border-[#FFD700]/30 bg-[#0B0D12] p-6 text-center text-sm text-slate-300">
        Aucun enfant associé à ce compte parent.
      </div>
    );
  }

  // Calculs STRICTEMENT pour CET enfant (aucun nom ni note d'autres élèves exposé!)
  const childGrades = state.grades.filter((g) => g.studentId === child.id);
  const childAvg = computeStudentAverage(child.id, state.grades);
  const fullRanking = computeClassRanking(child.classId, state.students, state.grades);
  const myRank = fullRanking.find((r) => r.student.id === child.id);
  const isTop3 = myRank ? myRank.rank <= 3 : false;

  const childPayments = state.payments.filter((p) => p.studentId === child.id);
  const childLate = childPayments.filter((p) => p.status !== 'paye');
  const childAttendance = state.attendance.filter((a) => a.studentId === child.id);
  const absStreak = hasThreeConsecutiveAbsences(child.id, state.attendance);
  const bday = isBirthdayToday(child.birthDate);

  const childBehavior = state.behaviorNotes.filter((b) => b.studentId === child.id);
  const childInfirmary = state.infirmary.filter((i) => i.studentId === child.id);
  const childDetentions = state.detentions.filter((d) => d.studentId === child.id);
  const childHomework = state.homework.filter((h) => h.classId === child.classId);
  const childClass = state.classes.find((c) => c.id === child.classId);
  const childDiscount = computeSiblingDiscount(child, state.students);
  const activeFamilyKey = familyKey || child.siblingGroupId || `fam-${child.id}`;
  const childMessages = state.chatMessages.filter(
    (m) => m.studentId === child.id || m.threadKey.startsWith(`${activeFamilyKey}__`)
  );

  const handleConfirmMoMo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!momoTarget) return;
    const prefix = momoProvider === 'Airtel Money' ? 'AIR' : 'MTN';
    const ref = `${prefix}-${Math.floor(1000000 + Math.random() * 9000000)}`;
    const updated = onMarkPaymentPaid(momoTarget.id, momoProvider, ref);
    if (updated) {
      generateReceiptPDF(childSchool, child, updated);
      onToast(`Paiement ${momoProvider} réussi pour ${child.firstName} ! Reçu PDF généré.`);
    }
    setMomoTarget(null);
  };

  return (
    <div className="space-y-4">
      {/* Bandeau sélecteur 1 clic des propres enfants UNIQUEMENT */}
      <div className="rounded-2xl border border-[#FFD700]/35 bg-[#0B0D12] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#FFD700]">
              {familyChildren.length === 1
                ? 'Espace Parent · Mon enfant'
                : 'Espace Parent · Mes enfants uniquement'}
            </p>
            <p className="text-[11px] text-slate-400">
              {familyChildren.length === 1
                ? 'Dossier scolaire strictement privé de votre enfant'
                : 'Bascule en 1 clic — données strictement privées (aucun autre élève visible)'}
            </p>
          </div>
          {childClass && (
            <a
              href={childClass.whatsappGroupUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-[#031B12] px-3 py-1.5 text-xs font-bold text-[#34D399]"
            >
              <Users className="h-3.5 w-3.5" /> Groupe WhatsApp {childClass.name}
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {familyChildren.map((c) => {
            const active = c.id === child.id;
            const avg = computeStudentAverage(c.id, state.grades);
            const disc = computeSiblingDiscount(c, state.students);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectChild(c.id)}
                className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                  active
                    ? 'border-[#FFD700] bg-[#0A1D42]'
                    : 'border-white/10 bg-[#05070B] hover:border-[#FFD700]/40'
                }`}
              >
                <Avatar src={c.photoUrl} name={`${c.firstName} ${c.lastName}`} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold text-white">
                    {c.firstName}{' '}
                    <span className="font-semibold text-[#FFD700]">({c.className})</span>
                  </p>
                  <p className="text-[11px] text-slate-400 tabular-nums">
                    {c.matricule} · Moy. {avg.toFixed(1)}/20
                  </p>
                  {disc.percent > 0 && c.siblingOrder && c.siblingOrder >= 3 && (
                    <p className="text-[10px] font-bold text-[#34D399]">-{disc.percent}% fratrie appliqué</p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Alertes privées de l'enfant */}
      {bday.isToday && (
        <div className="flex items-center gap-2.5 rounded-xl border border-[#FFD700]/40 bg-[#081226] px-4 py-3 text-xs font-bold text-[#FFD700]">
          <Cake className="h-5 w-5 shrink-0" />
          <span>Joyeux anniversaire à {child.firstName} ! ({bday.age} ans aujourd&apos;hui)</span>
        </div>
      )}
      {absStreak >= 3 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-500/45 bg-red-950/45 px-4 py-3 text-xs font-semibold text-red-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 shrink-0 text-[#F87171]" />
            <span>
              Alerte absence : {child.firstName} est absent {absStreak} jours consécutifs.
            </span>
          </div>
          <a
            href={buildWhatsAppLink(
              childSchool.directorPhone,
              `Bonjour, je souhaite échanger au sujet des absences de ${child.firstName} (${child.className}).`
            )}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-[11px] font-bold text-white"
          >
            <Phone className="h-3.5 w-3.5" /> Appeler l&apos;école
          </a>
        </div>
      )}

      {/* ONGLET 1 : MES ENFANTS (Fiche complète + santé + conduite + PDF) */}
      {tab === 'enfants' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-white/10 bg-[#0B0D12] p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <Avatar src={child.photoUrl} name={`${child.firstName} ${child.lastName}`} size="xl" />
                <div>
                  <h2 className="text-xl font-extrabold text-white">
                    {child.firstName} {child.lastName}
                  </h2>
                  <p className="text-xs font-bold text-[#FFD700]">
                    {child.className} · Matricule {child.matricule}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {childSchool.name} ({childSchool.city}) · Né(e) le {child.birthDate}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => generateStudentCardPDF(childSchool, child)}
                  className="rounded-xl border border-[#FFD700]/45 bg-[#081226] px-3 py-2 text-xs font-bold text-[#FFD700]"
                >
                  Carte d&apos;élève PDF
                </button>
                <button
                  type="button"
                  onClick={() => generateSchoolCertificatePDF(childSchool, child)}
                  className="rounded-xl border border-[#FFD700]/45 bg-[#081226] px-3 py-2 text-xs font-bold text-[#FFD700]"
                >
                  Certificat scolarité PDF
                </button>
                <button
                  type="button"
                  onClick={() => generateGoodConductPDF(childSchool, child, childBehavior)}
                  className="rounded-xl border border-emerald-500/40 bg-[#031B12] px-3 py-2 text-xs font-bold text-[#34D399]"
                >
                  Bonne conduite PDF
                </button>
              </div>
            </div>
          </div>

          {/* Tableau d'Honneur STRICTEMENT PRIVÉ (pas de noms ni notes des autres!) */}
          <div className="rounded-2xl border border-[#FFD700]/35 bg-[#081226] p-4">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#FFD700]">
              <Award className="h-5 w-5" />
              <span>Statut &amp; Tableau d&apos;Honneur</span>
            </div>
            <p className="mt-2 text-sm text-white">
              {isTop3 ? (
                <>
                  Félicitations ! <strong className="text-[#FFD700]">{child.firstName}</strong> est{' '}
                  <strong className="text-[#34D399]">{myRank?.rankLabel}</strong> (Top 3 — Tableau d&apos;Honneur) avec{' '}
                  <strong className="text-[#FFD700]">{childAvg.toFixed(1)}/20</strong>.
                </>
              ) : (
                <>
                  Votre enfant est <strong className="text-[#FFD700]">{myRank?.rankLabel || '—'}</strong> de sa classe
                  (aucun nom ni note des autres élèves affiché).
                </>
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Santé / Infirmerie / Fiche médicale */}
            <div className="rounded-2xl border border-white/10 bg-[#0B0D12] p-4 space-y-2.5">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#FFD700]">
                <HeartPulse className="h-4 w-4" /> Santé &amp; Fiche médicale
              </h3>
              <p className="text-xs text-slate-300">
                Groupe sanguin : <strong className="text-white">{child.medical.bloodGroup}</strong> ·
                Allergies : <strong className="text-white">{child.medical.allergies}</strong>
              </p>
              <p className="text-xs text-slate-400">
                Maladie chronique : {child.medical.chronicIllness} · Notes : {child.medical.notes}
              </p>
              <div className="border-t border-white/10 pt-2">
                <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-200">
                  <Stethoscope className="h-3.5 w-3.5 text-[#34D399]" /> Visites infirmerie ({childInfirmary.length})
                </p>
                {childInfirmary.length === 0 ? (
                  <p className="text-xs text-slate-500">Aucune visite récente.</p>
                ) : (
                  childInfirmary.map((inf) => (
                    <div key={inf.id} className="rounded-lg bg-[#081226] p-2.5 text-xs text-slate-200">
                      <p className="font-bold text-white">{inf.date} à {inf.time} — {inf.symptom}</p>
                      <p className="text-slate-400">{inf.action}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Comportement, Retenues & Absences */}
            <div className="rounded-2xl border border-white/10 bg-[#0B0D12] p-4 space-y-2.5">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#FFD700]">
                <Gavel className="h-4 w-4" /> Comportement, Punitions &amp; Absences
              </h3>
              {childBehavior.map((b) => (
                <div key={b.id} className="rounded-lg bg-[#081226] p-2.5 text-xs">
                  <p className={`font-bold ${b.type === 'positif' ? 'text-[#34D399]' : 'text-amber-300'}`}>
                    {b.date} · {b.type.toUpperCase()}
                  </p>
                  <p className="text-slate-200">{b.note}</p>
                </div>
              ))}
              {childDetentions.map((d) => (
                <div key={d.id} className="rounded-lg border border-red-500/35 bg-red-950/35 p-2.5 text-xs text-red-200">
                  <p className="font-bold">Retenue ({d.dayLabel} {d.duration})</p>
                  <p>{d.reason}</p>
                </div>
              ))}
              <div className="border-t border-white/10 pt-2">
                <p className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-200">
                  <Clock className="h-3.5 w-3.5 text-[#FFD700]" /> Absences / Retards ({childAttendance.length})
                </p>
                {childAttendance.map((a) => (
                  <p key={a.id} className="text-xs text-slate-300">
                    • {a.date} — <strong className={a.type === 'absent' ? 'text-[#F87171]' : 'text-[#FFD700]'}>{a.type}</strong> {a.arrivalTime ? `(${a.arrivalTime})` : ''} {a.reason || ''}
                  </p>
                ))}
              </div>
            </div>
          </div>

          {/* Événements & Rappels parents */}
          <div className="rounded-2xl border border-white/10 bg-[#0B0D12] p-4">
            <h3 className="mb-2.5 flex items-center gap-2 text-sm font-extrabold text-[#FFD700]">
              <Calendar className="h-4 w-4" /> Cérémonie bulletins, Réunions &amp; Rappel minerval
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {state.events.map((ev) => (
                <div key={ev.id} className="rounded-xl border border-white/10 bg-[#081226] p-3 text-xs">
                  <p className="font-bold text-[#FFD700]">{ev.title}</p>
                  <p className="mt-1 text-slate-300">{ev.date} · {ev.time} ({ev.location})</p>
                  <p className="mt-1 text-slate-400">{ev.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ONGLET 2 : NOTES, MOYENNE, BULLETIN PDF & LIVRET SCOLAIRE */}
      {tab === 'notes' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FFD700]/35 bg-[#0B0D12] p-5">
            <div>
              <p className="text-xs text-slate-400">Moyenne de {child.firstName} ({child.className})</p>
              <p className="text-3xl font-extrabold text-[#FFD700] tabular-nums">
                {childAvg.toFixed(1)}/20
              </p>
              <p className="text-xs text-slate-300">
                {isTop3
                  ? `Tableau d'Honneur : ${myRank?.rankLabel} (Top 3)`
                  : `Rang : ${myRank?.rankLabel || '—'} (sans noms des autres élèves)`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => generateBulletinPDF(childSchool, child, state.students, state.grades, state.attendance)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFD700] px-4 py-2.5 text-xs font-extrabold text-[#05070B]"
              >
                <FileText className="h-4 w-4" /> Bulletin PDF
              </button>
              <button
                type="button"
                onClick={() =>
                  generateLivretScolairePDF(
                    childSchool,
                    child,
                    state.grades,
                    state.behaviorNotes,
                    state.attendance
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#FFD700]/45 bg-[#081226] px-4 py-2.5 text-xs font-bold text-[#FFD700]"
              >
                <FileText className="h-4 w-4" /> Livret scolaire PDF
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0B0D12] overflow-hidden">
            <div className="border-b border-white/10 px-4 py-3 text-sm font-extrabold text-[#FFD700]">
              Détail des notes de {child.firstName} ({childGrades.length})
            </div>
            <div className="divide-y divide-white/10">
              {childGrades.map((g) => (
                <div key={g.id} className="flex items-center justify-between px-4 py-3 text-sm">
                  <div>
                    <p className="font-bold text-white">{g.subject} ({g.type})</p>
                    <p className="text-xs text-slate-400">
                      {g.date} · {g.teacherName} · Coef {g.coef}
                    </p>
                  </div>
                  <span className="text-lg font-extrabold text-[#FFD700] tabular-nums">
                    {g.score}/20
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="univpro-dark-module">
            <ProgressionLineChart
              points={child.history.map((h) => ({ label: `${h.year} ${h.className}`, value: h.average }))}
            />
          </div>
        </div>
      )}

      {/* ONGLET 3 : PAIEMENTS DE MON ENFANT UNIQUEMENT */}
      {tab === 'paiements' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/10 bg-[#0B0D12] p-4">
              <p className="text-xs text-slate-400">Situation de {child.firstName}</p>
              <p className={`mt-1 text-xl font-extrabold ${childLate.length ? 'text-[#F87171]' : 'text-[#34D399]'}`}>
                {childLate.length ? `${childLate.length} échéance(s) due(s)` : 'À jour'}
              </p>
              {childDiscount.percent > 0 && (
                <p className="mt-1 text-xs font-bold text-[#34D399]">-{childDiscount.percent}% fratrie appliqué</p>
              )}
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0B0D12] p-4">
              <p className="text-xs text-slate-400">Cantine &amp; Transport</p>
              <p className="mt-1 text-sm font-bold text-white">
                Cantine : {child.canteenSubscribed ? '500 FCFA / jour' : 'Non inscrit'}
              </p>
              <p className="text-sm font-bold text-white">
                Bus : {child.busSubscribed ? '10 000 FCFA / mois' : 'Non inscrit'}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0B0D12] overflow-hidden">
            <div className="border-b border-white/10 px-4 py-3 text-sm font-extrabold text-[#FFD700]">
              Historique relevé bancaire — {child.firstName}
            </div>
            <div className="divide-y divide-white/10">
              {childPayments.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                  <div>
                    <p className="text-sm font-bold text-white">{p.monthLabel}</p>
                    <p className="text-xs text-slate-400">
                      {formatFCFA(p.amount)} · {p.method} {p.reference ? `(${p.reference})` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                        p.status === 'paye'
                          ? 'bg-emerald-950 text-emerald-300'
                          : p.status === 'partiel'
                          ? 'bg-amber-950 text-amber-300'
                          : 'bg-red-950 text-red-300'
                      }`}
                    >
                      {p.status === 'paye' ? 'Payé' : p.status === 'partiel' ? 'Partiel' : 'En retard'}
                    </span>
                    {p.status === 'paye' ? (
                      <button
                        type="button"
                        onClick={() => generateReceiptPDF(childSchool, child, p)}
                        className="rounded-lg border border-[#FFD700]/40 px-2.5 py-1.5 text-xs font-bold text-[#FFD700]"
                      >
                        Reçu PDF
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setMomoTarget(p)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#FFD700] px-3 py-1.5 text-xs font-extrabold text-[#05070B]"
                      >
                        <Smartphone className="h-3.5 w-3.5" /> Payer Mobile Money
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <a
            href={buildWhatsAppLink(
              childSchool.directorPhone,
              `Bonjour, rappel minerval pour ${child.firstName} ${child.lastName} (${child.className}) — échéance le 5 du mois.`
            )}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-[#031B12] px-4 py-2.5 text-xs font-bold text-[#34D399]"
          >
            <Wallet className="h-4 w-4" /> Confirmer mon paiement sur WhatsApp
          </a>
        </div>
      )}

      {/* ONGLET 4 : DEVOIRS, PHOTOS TABLEAU & FOURNITURES */}
      {tab === 'devoirs' && (
        <div className="space-y-4">
          <div className="space-y-3">
            {childHomework.map((hw) => {
              const done = Boolean(hw.studentChecks[child.id]);
              return (
                <div key={hw.id} className="rounded-2xl border border-white/10 bg-[#0B0D12] p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="rounded-md bg-[#FFD700]/15 px-2 py-0.5 text-[10px] font-bold text-[#FFD700]">
                        {hw.kind} · {hw.subject}
                      </span>
                      <h3 className="mt-1 text-base font-extrabold text-white">{hw.title}</h3>
                      <p className="text-xs text-slate-400">
                        {hw.teacherName} · Pour le {hw.dueDate}
                      </p>
                    </div>
                    <span className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold ${done ? 'bg-emerald-950 text-emerald-300' : 'bg-amber-950 text-amber-300'}`}>
                      <CheckCircle2 className="h-3.5 w-3.5" /> {done ? 'Fait' : 'À faire'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{hw.description}</p>
                  {hw.photoDataUrl && (
                    <button
                      type="button"
                      onClick={() => setPreviewImg({ src: hw.photoDataUrl!, caption: hw.photoCaption || hw.title })}
                      className="block overflow-hidden rounded-xl border border-[#FFD700]/30"
                    >
                      <img src={hw.photoDataUrl} alt={hw.title} className="max-h-48 w-full object-cover" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {childClass && (
            <div className="rounded-2xl border border-white/10 bg-[#0B0D12] p-4">
              <h3 className="mb-2 flex items-center gap-2 text-sm font-extrabold text-[#FFD700]">
                <ClipboardList className="h-4 w-4" /> Liste des fournitures — {childClass.name}
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-200">
                {childClass.suppliesList.map((sup) => (
                  <li key={sup}>• {sup}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* ONGLET 5 : CHAT PARENT - ENSEIGNANT (SON enfant seulement) */}
      {tab === 'chat' && (
        <div className="rounded-2xl border border-white/10 bg-[#0B0D12] p-4 space-y-4">
          <div className="border-b border-white/10 pb-3">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#FFD700]">
              <MessageSquare className="h-4 w-4" /> Chat Parent — Enseignant ({child.firstName})
            </h3>
            <p className="text-xs text-slate-400">
              Échange privé concernant {child.firstName} ({child.className}) uniquement.
            </p>
          </div>
          <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
            {childMessages.map((m) => (
              <div
                key={m.id}
                className={`max-w-[85%] rounded-2xl p-3 text-xs ${
                  m.senderRole === 'parent'
                    ? 'ml-auto bg-[#FFD700] text-[#05070B]'
                    : 'bg-[#081226] text-slate-100 border border-white/10'
                }`}
              >
                <p className="font-extrabold">{m.senderName}</p>
                <p className="mt-0.5">{m.text}</p>
                <p className="mt-1 text-[10px] opacity-70">{m.sentAt}</p>
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!chatInput.trim()) return;
              onSendMessage(chatInput.trim(), 'parent', {
                threadKey: `${activeFamilyKey}__${childClass?.mainTeacherId || 't-paul'}`,
                studentId: child.id,
                senderName: parentName || child.parentName,
              });
              setChatInput('');
            }}
            className="flex gap-2"
          >
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={`Écrire un message concernant ${child.firstName}...`}
              className="flex-1 rounded-xl border border-white/20 bg-[#05070B] px-3 py-2.5 text-sm text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFD700] px-4 py-2.5 text-xs font-extrabold text-[#05070B]"
            >
              <Send className="h-4 w-4" /> Envoyer
            </button>
          </form>
        </div>
      )}

      {/* Modale Mobile Money */}
      {momoTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <form
            onSubmit={handleConfirmMoMo}
            className="w-full max-w-sm space-y-4 rounded-2xl border border-[#FFD700]/45 bg-[#081226] p-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#FFD700]">Paiement Mobile Money</h3>
              <button type="button" onClick={() => setMomoTarget(null)}><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <p className="text-xs text-slate-300">
              {child.firstName} · {momoTarget.monthLabel} —{' '}
              <strong className="text-[#FFD700]">{formatFCFA(momoTarget.amount)}</strong>
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(['Airtel Money', 'MTN MoMo'] as const).map((prov) => (
                <button
                  key={prov}
                  type="button"
                  onClick={() => setMomoProvider(prov)}
                  className={`rounded-xl py-2.5 text-xs font-extrabold ${
                    momoProvider === prov
                      ? 'bg-[#FFD700] text-[#05070B]'
                      : 'border border-white/15 bg-[#05070B] text-white'
                  }`}
                >
                  {prov}
                </button>
              ))}
            </div>
            <input
              required
              value={momoPhone}
              onChange={(e) => setMomoPhone(e.target.value)}
              placeholder="Numéro Mobile Money"
              className="w-full rounded-xl border border-white/20 bg-[#05070B] px-3 py-2.5 text-sm text-white"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-extrabold text-white hover:bg-emerald-700"
            >
              Valider le paiement
            </button>
          </form>
        </div>
      )}

      {previewImg && (
        <div
          onClick={() => setPreviewImg(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
        >
          <div className="max-w-2xl space-y-2">
            <img src={previewImg.src} alt={previewImg.caption} className="max-h-[80vh] rounded-xl" />
            <p className="text-center text-xs text-[#FFD700]">{previewImg.caption}</p>
          </div>
        </div>
      )}
    </div>
  );
};

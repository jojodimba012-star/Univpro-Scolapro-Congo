import React, { useEffect, useState } from 'react';
import {
  Bus,
  CheckCircle2,
  CreditCard,
  FileText,
  MessageCircle,
  Smartphone,
  Utensils,
  Wallet,
  X,
} from 'lucide-react';
import type { MobileMoneyProvider, PaymentRecord, ScolaProState } from '../../types';
import {
  buildWhatsAppLink,
  computeSiblingDiscount,
  formatFCFA,
} from '../../utils/storage';
import { parseNumericString, sanitizeNumericString } from '../../utils/numberInput';
import { generatePayslipPDF, generateReceiptPDF } from '../../utils/pdfGenerator';
import { Avatar } from '../Avatar';

export type FinancesSubTab = 'paiements' | 'cantine_bus' | 'salaires';

interface FinancesViewProps {
  state: ScolaProState;
  initialSubTab?: FinancesSubTab;
  onMarkPaymentPaid: (
    paymentId: string,
    method: MobileMoneyProvider,
    reference: string
  ) => PaymentRecord | undefined;
  onAddExtraPayment: (
    studentId: string,
    category: 'cantine' | 'bus' | 'scolarite',
    label: string,
    baseAmount: number
  ) => void;
  onUpdateTeacherAdvance: (teacherId: string, advance: number) => void;
  onToast: (msg: string) => void;
}

export const FinancesView: React.FC<FinancesViewProps> = ({
  state,
  initialSubTab,
  onMarkPaymentPaid,
  onAddExtraPayment,
  onUpdateTeacherAdvance,
  onToast,
}) => {
  const school = state.schools.find((s) => s.id === state.activeSchoolId) || state.schools[0];
  const [subTab, setSubTab] = useState<FinancesSubTab>(initialSubTab || 'paiements');
  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab]);
  const [momoTarget, setMomoTarget] = useState<PaymentRecord | null>(null);
  const [momoProvider, setMomoProvider] = useState<'Airtel Money' | 'MTN MoMo'>('Airtel Money');
  const [momoPhone, setMomoPhone] = useState('+242 06 600 12 34');
  const [filterStatus, setFilterStatus] = useState<'tous' | 'paye' | 'en_retard' | 'partiel'>('tous');

  const [canteenStudentId, setCanteenStudentId] = useState(state.students[0]?.id || 's-kevin');
  const [canteenDays, setCanteenDays] = useState('20');

  const filteredPayments = state.payments.filter(
    (p) => filterStatus === 'tous' || p.status === filterStatus
  );

  const handleConfirmMoMo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!momoTarget) return;
    const prefix = momoProvider === 'Airtel Money' ? 'AIR' : 'MTN';
    const ref = `${prefix}-${Math.floor(1000000 + Math.random() * 9000000)}`;
    const updated = onMarkPaymentPaid(momoTarget.id, momoProvider, ref);
    if (updated) {
      const stu = state.students.find((s) => s.id === updated.studentId);
      if (stu) {
        generateReceiptPDF(school, stu, updated);
      }
      onToast(`Paiement ${momoProvider} réussi ! Statut passé à Payé + reçu PDF généré.`);
    }
    setMomoTarget(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'paiements', label: 'Minerval & Mobile Money', icon: CreditCard },
          { id: 'cantine_bus', label: 'Cantine & Bus scolaire', icon: Utensils },
          { id: 'salaires', label: 'Salaires enseignants & Fiches PDF', icon: Wallet },
        ].map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                active
                  ? 'bg-[#0F3D8A] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ONGLET 1 : PAIEMENTS / RELEVÉ BANQUE / MOBILE MONEY / FRATRIE -10% */}
      {subTab === 'paiements' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#0F3D8A]/20 bg-[#EFF6FF] p-4">
            <div>
              <p className="text-xs font-bold uppercase text-[#0F3D8A]">
                Rappel automatique — Le 5 du mois
              </p>
              <p className="text-sm font-semibold text-slate-800">
                Envoyez un rappel WhatsApp : « Pensez à payer le minerval (25 000 FCFA) »
              </p>
            </div>
            <a
              href={buildWhatsAppLink(
                '+242066001234',
                `Bonjour, rappel amical de ${school.name} : le minerval du mois (25 000 FCFA) est dû le 5. Vous pouvez régler par Airtel Money ou MTN MoMo. Merci !`
              )}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <MessageCircle className="h-4 w-4" /> Envoyer rappel WhatsApp
            </a>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Historique des paiements (style relevé bancaire)
                </h2>
                <p className="text-xs text-slate-500">
                  Réduction fratrie -10% appliquée automatiquement dès le 3ème enfant (Junior)
                </p>
              </div>
              <div className="flex gap-1.5">
                {(['tous', 'paye', 'en_retard', 'partiel'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setFilterStatus(st)}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${
                      filterStatus === st
                        ? 'bg-[#0F3D8A] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {st === 'tous'
                      ? 'Tous'
                      : st === 'paye'
                      ? 'Payé'
                      : st === 'en_retard'
                      ? 'En retard'
                      : 'Partiel'}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {filteredPayments.map((p) => {
                const stu = state.students.find((s) => s.id === p.studentId);
                if (!stu) return null;
                return (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-[#F8FAFC]"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar src={stu.photoUrl} name={stu.firstName} size="md" />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900">
                            {stu.firstName} {stu.lastName}
                          </span>
                          <span className="text-xs font-medium text-slate-500">
                            ({stu.className})
                          </span>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                              p.status === 'paye'
                                ? 'bg-emerald-50 text-emerald-700'
                                : p.status === 'partiel'
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {p.status === 'paye'
                              ? 'Payé'
                              : p.status === 'partiel'
                              ? 'Partiel'
                              : 'En retard'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          {p.monthLabel} · {p.method}
                          {p.reference ? ` (${p.reference})` : ''}
                          {p.discountPercent > 0 && (
                            <span className="ml-1 font-bold text-[#EA580C]">
                              · -{p.discountPercent}% ({p.discountReason})
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 tabular-nums">
                      <div className="text-right">
                        <p className="text-sm font-extrabold text-slate-900">
                          {formatFCFA(p.amount)}
                        </p>
                        {p.status === 'partiel' && (
                          <p className="text-[11px] text-amber-700">
                            Versé : {formatFCFA(p.paidAmount)}
                          </p>
                        )}
                      </div>

                      {p.status !== 'paye' ? (
                        <button
                          type="button"
                          onClick={() => setMomoTarget(p)}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#F97316] px-3 py-2 text-xs font-bold text-white hover:bg-[#EA580C]"
                        >
                          <Smartphone className="h-3.5 w-3.5" /> Payer Mobile Money
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            generateReceiptPDF(school, stu, p);
                            onToast(`Reçu PDF ${p.receiptNo} téléchargé.`);
                          }}
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-[#EFF6FF] px-3 py-2 text-xs font-bold text-[#0F3D8A] hover:bg-[#DBEAFE]"
                        >
                          <FileText className="h-3.5 w-3.5" /> Reçu PDF
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ONGLET 2 : CANTINE (500 FCFA/J) & BUS (10 000 FCFA/MOIS) */}
      {subTab === 'cantine_bus' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="flex items-center gap-2 text-base font-extrabold text-[#0F3D8A]">
              <Utensils className="h-4 w-4 text-[#F97316]" /> Cantine scolaire — 500 FCFA / jour
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Inscrivez un élève ou générez la facture cantine mensuelle.
            </p>
            <div className="mt-4 space-y-3">
              <select
                value={canteenStudentId}
                onChange={(e) => setCanteenStudentId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                {state.students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.firstName} {s.lastName} ({s.className})
                  </option>
                ))}
              </select>
              <input
                inputMode="numeric"
                value={canteenDays}
                onChange={(e) => setCanteenDays(sanitizeNumericString(e.target.value))}
                placeholder="Nombre de jours (ex: 20)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <p className="text-sm font-extrabold text-[#0F3D8A] tabular-nums">
                Total estimé : {formatFCFA(parseNumericString(canteenDays, 20) * 500)}
              </p>
              <button
                type="button"
                onClick={() => {
                  const days = parseNumericString(canteenDays, 20);
                  onAddExtraPayment(
                    canteenStudentId,
                    'cantine',
                    `Cantine (${days} j × 500 FCFA)`,
                    days * 500
                  );
                  onToast('Facture cantine ajoutée !');
                }}
                className="w-full rounded-lg bg-[#0F3D8A] py-2.5 text-xs font-bold text-white"
              >
                Créer la facture cantine
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="flex items-center gap-2 text-base font-extrabold text-[#0F3D8A]">
              <Bus className="h-4 w-4 text-[#F97316]" /> Bus scolaire — 10 000 FCFA / mois
            </h3>
            <div className="mt-3 divide-y divide-slate-100">
              {state.students.map((s) => {
                const disc = computeSiblingDiscount(s, state.students);
                return (
                  <div key={s.id} className="flex items-center justify-between py-2.5 text-xs">
                    <div>
                      <p className="font-bold text-slate-900">
                        {s.firstName} {s.lastName} ({s.className})
                      </p>
                      <p className="text-slate-500">
                        {s.canteenSubscribed ? 'Cantine ✓' : 'Sans cantine'} ·{' '}
                        {s.busSubscribed ? 'Bus ✓' : 'Sans bus'}
                        {disc.percent > 0 && ` · Remise -${disc.percent}%`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onAddExtraPayment(s.id, 'bus', 'Bus scolaire mensuel', 10000);
                        onToast(`Abonnement bus (10 000 FCFA) ajouté pour ${s.firstName}.`);
                      }}
                      className="rounded-lg bg-[#FFF7ED] px-2.5 py-1.5 font-bold text-[#EA580C] hover:bg-orange-100"
                    >
                      + Facturer Bus
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ONGLET 3 : SALAIRES ENSEIGNANTS (150 000 - 30 000 = 120 000 NET) & FICHE PDF */}
      {subTab === 'salaires' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {state.teachers.map((t) => {
            const net = Math.max(0, t.baseSalary - t.salaryAdvance);
            return (
              <div key={t.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar src={t.photoUrl} name={`${t.firstName} ${t.lastName}`} size="lg" />
                    <div>
                      <h3 className="font-extrabold text-slate-900">
                        {t.title} {t.firstName} {t.lastName}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {t.subject} · {t.phone}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-2 rounded-xl bg-[#F8FAFC] p-3.5 text-sm tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Salaire brut</span>
                    <span className="font-bold text-slate-900">{formatFCFA(t.baseSalary)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Avance déjà reçue</span>
                    <input
                      inputMode="numeric"
                      value={t.salaryAdvance === 0 ? '' : String(t.salaryAdvance)}
                      placeholder="0"
                      onChange={(e) =>
                        onUpdateTeacherAdvance(
                          t.id,
                          Math.min(t.baseSalary, parseNumericString(e.target.value, 0))
                        )
                      }
                      className="w-28 rounded border border-slate-300 bg-white px-2 py-1 text-right text-xs font-bold text-red-600"
                    />
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2">
                    <span className="font-extrabold text-[#0F3D8A]">Net à payer</span>
                    <span className="font-extrabold text-[#EA580C]">{formatFCFA(net)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const month = new Date().toLocaleDateString('fr-FR', {
                      month: 'long',
                      year: 'numeric',
                    });
                    generatePayslipPDF(school, t, month);
                    onToast(`Fiche de paie PDF de ${t.title} ${t.firstName} téléchargée.`);
                  }}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F3D8A] py-2.5 text-xs font-bold text-white hover:bg-[#154CA8]"
                >
                  <FileText className="h-4 w-4" /> Télécharger Fiche de Paie PDF
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* MODALE PAIEMENT MOBILE MONEY (Airtel Money / MTN MoMo) */}
      {momoTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleConfirmMoMo}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold uppercase text-[#EA580C]">
                  Paiement Mobile Money Congo
                </p>
                <h3 className="mt-0.5 text-lg font-extrabold text-[#0F3D8A]">
                  {momoTarget.monthLabel}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setMomoTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 rounded-xl bg-[#EFF6FF] p-3 text-center tabular-nums">
              <p className="text-xs text-slate-600">Montant net à régler</p>
              <p className="text-2xl font-extrabold text-[#0F3D8A]">
                {formatFCFA(Math.max(0, momoTarget.amount - momoTarget.paidAmount))}
              </p>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {(['Airtel Money', 'MTN MoMo'] as const).map((prov) => (
                <button
                  key={prov}
                  type="button"
                  onClick={() => setMomoProvider(prov)}
                  className={`rounded-xl border py-3 text-xs font-extrabold transition ${
                    momoProvider === prov
                      ? prov === 'Airtel Money'
                        ? 'border-red-600 bg-red-600 text-white'
                        : 'border-amber-400 bg-amber-400 text-slate-900'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  {prov}
                </button>
              ))}
            </div>

            <div className="mt-4">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Numéro {momoProvider}
              </label>
              <input
                required
                value={momoPhone}
                onChange={(e) => setMomoPhone(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-4 w-4" /> Confirmer &amp; générer Reçu PDF
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

import React from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import type { MobileMoneyProvider, PaymentRecord, ScolaProState } from '../../types';
import { formatFCFA } from '../../utils/storage';
import { HorizontalBarChart, PaymentDonutChart } from '../Charts';
import { FinancesView, type FinancesSubTab } from './FinancesView';

export type AccountantTab = 'paiements' | 'cantine_bus' | 'salaires' | 'stats';

interface AccountantPortalViewProps {
  tab: AccountantTab;
  state: ScolaProState;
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

export const AccountantPortalView: React.FC<AccountantPortalViewProps> = ({
  tab,
  state,
  onMarkPaymentPaid,
  onAddExtraPayment,
  onUpdateTeacherAdvance,
  onToast,
}) => {
  const school = state.schools.find((s) => s.id === state.activeSchoolId) || state.schools[0];
  const recettes = state.payments.reduce((acc, p) => acc + p.paidAmount, 0);
  const impayes = state.payments
    .filter((p) => p.status !== 'paye')
    .reduce((acc, p) => acc + Math.max(0, p.amount - p.paidAmount), 0);
  const depensesTravaux = state.repairs.reduce((acc, r) => acc + r.estimatedCost, 0);
  const salairesNet = state.teachers.reduce(
    (acc, t) => acc + Math.max(0, t.baseSalary - t.salaryAdvance),
    0
  );

  if (tab === 'stats') {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-[#FFD700]/30 bg-[#0B0D12] px-4 py-3 text-xs text-slate-300">
          <strong className="text-[#FFD700]">Espace Comptable — Statistiques financières</strong> ({school.name}).
          Aucune note, bulletin, discipline ni abonnement UnivPro accessible ici.
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-emerald-500/35 bg-[#0B0D12] p-4">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Recettes</span>
              <TrendingUp className="h-4 w-4 text-[#10B981]" />
            </div>
            <p className="mt-2 text-lg font-extrabold text-[#10B981] tabular-nums">{formatFCFA(recettes)}</p>
          </div>
          <div className="rounded-2xl border border-amber-500/35 bg-[#0B0D12] p-4">
            <div className="text-xs text-slate-300">Impayés minerval</div>
            <p className="mt-2 text-lg font-extrabold text-[#FFD700] tabular-nums">{formatFCFA(impayes)}</p>
          </div>
          <div className="rounded-2xl border border-red-500/35 bg-[#0B0D12] p-4">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Dépenses / Travaux</span>
              <TrendingDown className="h-4 w-4 text-[#F87171]" />
            </div>
            <p className="mt-2 text-lg font-extrabold text-[#F87171] tabular-nums">{formatFCFA(depensesTravaux)}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#0B0D12] p-4">
            <div className="text-xs text-slate-300">Salaires nets à payer</div>
            <p className="mt-2 text-lg font-extrabold text-white tabular-nums">{formatFCFA(salairesNet)}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 univpro-dark-module">
          <PaymentDonutChart
            paid={state.payments.filter((p) => p.status === 'paye').length}
            unpaid={state.payments.filter((p) => p.status !== 'paye').length}
            title="Répartition des paiements (Payés vs Impayés)"
          />
          <HorizontalBarChart
            title="Postes de dépenses (en dizaines de mille FCFA)"
            subtitle="Suivi budgétaire école"
            items={state.repairs.slice(0, 4).map((r) => ({
              label: r.title.slice(0, 14),
              value: Math.max(1, Math.round(r.estimatedCost / 10000)),
              highlight: r.urgency === 'Urgent',
            }))}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#FFD700]/30 bg-[#0B0D12] px-4 py-3 text-xs text-slate-300">
        <strong className="text-[#FFD700]">Espace Comptable</strong> — Minerval, reçus PDF, Mobile Money, cantine/bus, fratrie -10%, salaires et fiches de paie PDF.
        (Pas d&apos;accès aux notes, bulletins, discipline ni abonnements.)
      </div>
      <div className="univpro-dark-module">
        <FinancesView
          state={state}
          initialSubTab={tab as FinancesSubTab}
          onMarkPaymentPaid={onMarkPaymentPaid}
          onAddExtraPayment={onAddExtraPayment}
          onUpdateTeacherAdvance={onUpdateTeacherAdvance}
          onToast={onToast}
        />
      </div>
    </div>
  );
};

import React, {useState} from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileDown,
  Lock,
  Plus,
  Smartphone,
  X,
} from 'lucide-react';
import {
  RDC_PAYMENT_METHODS,
  RDC_TRIMESTERS,
  buildWhatsAppTrimesterReminderUrl,
  formatCDF,
  formatDateFR,
  formatDual,
  formatUSD,
  getQuarterRemainingUSD,
  getQuarterStatus,
  isMobileMoneyMethod,
  normalizePaymentAmounts,
  roundUSD,
  usdToCdf,
} from '../currency';
import {generateRDCReceiptPDF} from '../pdfGenerator';
import type {
  RDCAppDatabase,
  RDCCurrency,
  RDCPaymentMethod,
  RDCRole,
  RDCSchool,
  RDCStudent,
  RDCTransaction,
  RDCTrimester,
} from '../types';

interface FinancesViewRDCProps {
  db: RDCAppDatabase;
  school: RDCSchool;
  role: RDCRole;
  linkedStudentId?: string;
  isReadOnly?: boolean;
  onAddPayment: (tx: RDCTransaction, studentUpdate?: RDCStudent) => void;
}

const WhatsAppIcon: React.FC<{className?: string}> = ({className = 'w-4 h-4'}) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.82c0 4.55-3.69 8.24-8.23 8.24Zm4.52-6.17c-.25-.12-1.47-.72-1.7-.81-.23-.08-.39-.12-.56.13-.16.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.12-.56-1.35-.77-1.85-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.44.06-.67.31-.23.25-.87.85-.87 2.08s.89 2.41 1.02 2.58c.12.17 1.76 2.68 4.26 3.76.59.26 1.06.41 1.42.52.6.19 1.14.16 1.57.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.08.15-1.18-.07-.11-.23-.17-.48-.29Z" />
  </svg>
);

export const FinancesViewRDC: React.FC<FinancesViewRDCProps> = ({
  db,
  school,
  role,
  linkedStudentId,
  isReadOnly = false,
  onAddPayment,
}) => {
  const rate = db.exchangeRate;
  const [tab, setTab] = useState<'trimestres' | 'inscriptions' | 'journal'>('trimestres');
  const [selectedTrimester, setSelectedTrimester] = useState<'all' | RDCTrimester>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Retard' | 'Partiel' | 'Non payé' | 'Payé'>('all');

  // Modal de paiement
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [payKind, setPayKind] = useState<'trimestre' | 'inscription' | 'autre' | 'depense'>('trimestre');
  const [targetStudentId, setTargetStudentId] = useState('');
  const [targetTrimester, setTargetTrimester] = useState<RDCTrimester>('1er Trimestre');
  const [paidCurrency, setPaidCurrency] = useState<RDCCurrency>('USD');
  const [amountInput, setAmountInput] = useState<string>('50');
  const [paymentMethod, setPaymentMethod] = useState<RDCPaymentMethod>('M-Pesa');
  const [payerPhone, setPayerPhone] = useState('+243 ');
  const [transactionCode, setTransactionCode] = useState('');
  const [description, setDescription] = useState('');
  const [notice, setNotice] = useState('');

  const canAccess = ['direction', 'comptable', 'etudiant'].includes(role);
  const canRecord = !isReadOnly && ['direction', 'comptable'].includes(role);

  if (!canAccess) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-8 text-center space-y-2">
        <Lock className="w-8 h-8 text-[#0B6B4A] dark:text-[#F2B705] mx-auto" />
        <p className="text-sm font-semibold text-[#0B6B4A] dark:text-white">
          La comptabilité USD/CDF est réservée au Comptable et à la Direction.
        </p>
      </div>
    );
  }

  const schoolStudents = db.students.filter((s) =>
    role === 'etudiant' ? s.id === linkedStudentId : s.schoolId === school.id
  );
  const schoolTxs = db.transactions.filter((t) =>
    role === 'etudiant' ? t.studentId === linkedStudentId : t.schoolId === school.id
  );

  // Aplatir les trimestres de chaque élève
  const quarterRows = schoolStudents.flatMap((student) => {
    const cls = db.classes.find((c) => c.id === student.classId);
    return student.quarterFees.map((qf) => ({
      student,
      cls,
      qf,
      remainingUSD: getQuarterRemainingUSD(qf),
      status: getQuarterStatus(qf),
    }));
  });

  const filteredQuarterRows = quarterRows.filter((row) => {
    if (selectedTrimester !== 'all' && row.qf.trimester !== selectedTrimester) return false;
    if (statusFilter !== 'all' && row.status !== statusFilter) return false;
    return true;
  });

  const lateCount = quarterRows.filter((r) => r.status === 'Retard').length;
  const totalLateUSD = quarterRows
    .filter((r) => r.status === 'Retard' || r.status === 'Partiel' || r.status === 'Non payé')
    .reduce((acc, r) => acc + r.remainingUSD, 0);

  const pendingRegistrations = schoolStudents.filter(
    (s) => s.registrationStatus === 'En attente'
  );

  const totalRecettesUSD = schoolTxs
    .filter((t) => t.type === 'recette')
    .reduce((acc, t) => acc + t.amountUSD, 0);
  const totalDepensesUSD = schoolTxs
    .filter((t) => t.type === 'depense')
    .reduce((acc, t) => acc + t.amountUSD, 0);

  const liveConverted = normalizePaymentAmounts(
    Number(amountInput) || 0,
    paidCurrency,
    rate
  );

  const openQuarterPayment = (st: RDCStudent, trimester: RDCTrimester, suggestedUSD: number) => {
    setPayKind('trimestre');
    setTargetStudentId(st.id);
    setTargetTrimester(trimester);
    setPaidCurrency('USD');
    setAmountInput(String(roundUSD(suggestedUSD)));
    setPaymentMethod('M-Pesa');
    setPayerPhone(st.parentPhone || '+243 ');
    setTransactionCode('');
    setDescription(`Frais de scolarité (${trimester}) — ${st.lastName.toUpperCase()} ${st.firstName}`);
    setPayModalOpen(true);
  };

  const openRegistrationPayment = (st: RDCStudent) => {
    const restUSD = Math.max(0, roundUSD(st.registrationFeeDueUSD - st.registrationFeePaidUSD));
    setPayKind('inscription');
    setTargetStudentId(st.id);
    setPaidCurrency('USD');
    setAmountInput(String(restUSD > 0 ? restUSD : school.registrationFeeUSD));
    setPaymentMethod('Cash');
    setPayerPhone(st.parentPhone || '+243 ');
    setTransactionCode('');
    setDescription(`Frais d'inscription — ${st.lastName.toUpperCase()} ${st.firstName}`);
    setPayModalOpen(true);
  };

  const openNewGenericPayment = () => {
    setPayKind('trimestre');
    const first = schoolStudents[0];
    setTargetStudentId(first?.id ?? '');
    setTargetTrimester('2ème Trimestre');
    setPaidCurrency('USD');
    setAmountInput('50');
    setPaymentMethod('M-Pesa');
    setPayerPhone(first?.parentPhone ?? '+243 ');
    setTransactionCode('');
    setDescription('');
    setPayModalOpen(true);
  };

  const handleSubmitPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;
    const rawNum = Math.max(0, Number(amountInput) || 0);
    if (rawNum <= 0) return;

    const {amountUSD, amountCDF} = normalizePaymentAmounts(rawNum, paidCurrency, rate);
    const st = db.students.find((s) => s.id === targetStudentId);
    const cls = st ? db.classes.find((c) => c.id === st.classId) : undefined;

    const isMobile = isMobileMoneyMethod(paymentMethod);
    const prefix = payKind === 'inscription' ? 'INS' : payKind === 'depense' ? 'DEP' : 'RDC';
    const receiptNumber = `${prefix}-${school.logoText}-2026-${String(
      db.transactions.length + 101
    )}`;

    const descText =
      description.trim() ||
      (payKind === 'inscription' && st
        ? `Frais d'inscription — ${st.lastName.toUpperCase()} ${st.firstName}`
        : payKind === 'trimestre' && st
        ? `Frais scolaires (${targetTrimester}) — ${st.lastName.toUpperCase()} ${st.firstName}`
        : payKind === 'depense'
        ? 'Dépense de fonctionnement'
        : 'Recette diverse');

    const tx: RDCTransaction = {
      id: `rdc-tx-${Date.now()}`,
      schoolId: school.id,
      type: payKind === 'depense' ? 'depense' : 'recette',
      category:
        payKind === 'inscription'
          ? "Frais d'inscription"
          : payKind === 'trimestre'
          ? 'Frais scolaires (Trimestre)'
          : payKind === 'depense'
          ? 'Fonctionnement'
          : 'Autre recette',
      trimester: payKind === 'trimestre' ? targetTrimester : undefined,
      description: descText,
      studentId: st?.id,
      paidCurrency,
      amountInput: rawNum,
      amountUSD,
      amountCDF,
      exchangeRate: rate,
      paymentMethod,
      payerPhone: isMobile ? payerPhone.trim() : undefined,
      transactionCode: isMobile ? transactionCode.trim() : undefined,
      date: new Date().toISOString().slice(0, 10),
      receiptNumber,
    };

    let updatedStudent: RDCStudent | undefined;
    if (st && payKind === 'trimestre') {
      updatedStudent = {
        ...st,
        quarterFees: st.quarterFees.map((qf) =>
          qf.trimester === targetTrimester
            ? {
                ...qf,
                paidUSD: roundUSD(qf.paidUSD + amountUSD),
                markedLate: roundUSD(qf.paidUSD + amountUSD) >= qf.dueUSD ? false : qf.markedLate,
              }
            : qf
        ),
      };
    } else if (st && payKind === 'inscription') {
      const nextPaidUSD = roundUSD(st.registrationFeePaidUSD + amountUSD);
      const isValidated = nextPaidUSD >= st.registrationFeeDueUSD - 0.01;
      updatedStudent = {
        ...st,
        registrationFeePaidUSD: nextPaidUSD,
        registrationStatus: isValidated ? 'Validée' : 'En attente',
        status: isValidated ? 'Actif' : 'En attente',
      };
    }

    onAddPayment(tx, updatedStudent);
    generateRDCReceiptPDF(school, tx, updatedStudent ?? st, cls);
    setNotice(
      `Paiement enregistré (${formatUSD(amountUSD)} / ${formatCDF(amountCDF)}) via ${paymentMethod} — Reçu PDF généré.`
    );
    setPayModalOpen(false);
  };

  const statusBadgeClass = (st: string) => {
    if (st === 'Payé' || st === 'Validée') {
      return 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400';
    }
    if (st === 'Retard') {
      return 'bg-red-100 dark:bg-red-950/70 text-red-700 dark:text-red-400';
    }
    if (st === 'Partiel') {
      return 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300';
    }
    return 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300';
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#0B6B4A] dark:text-[#F2B705]">
            Comptabilité USD / CDF &amp; Paiements par Trimestre
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Taux actif : <strong>1 USD = {rate.toLocaleString('fr-FR')} CDF</strong> · Cash, M-Pesa, Airtel Money, Orange Money, Banque
          </p>
        </div>

        {canRecord && (
          <button
            type="button"
            onClick={openNewGenericPayment}
            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2 rounded-xl bg-[#0B6B4A] hover:bg-[#085038] text-white text-sm font-bold shadow-sm cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4 text-[#F2B705]" />
            <span>Nouveau paiement</span>
          </button>
        )}
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center justify-between gap-2">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Synthèse double devise */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 tabular-nums">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-4 sm:p-5">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Total encaissé (Recettes)
          </div>
          <div className="text-lg font-bold text-[#0B6B4A] dark:text-emerald-400 mt-1">
            {formatUSD(totalRecettesUSD)}
          </div>
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
            {formatCDF(usdToCdf(totalRecettesUSD, rate))}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-red-200 dark:border-red-900 shadow-sm p-4 sm:p-5">
          <div className="text-xs font-semibold text-red-600 dark:text-red-400">
            Reste trimestres à recouvrer ({lateCount} en retard)
          </div>
          <div className="text-lg font-bold text-red-700 dark:text-red-400 mt-1">
            {formatUSD(totalLateUSD)}
          </div>
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
            {formatCDF(usdToCdf(totalLateUSD, rate))}
          </div>
        </div>

        <div className="bg-[#0B6B4A] text-white rounded-2xl p-4 sm:p-5 border-2 border-[#F2B705]/70 shadow-md">
          <div className="text-xs font-bold text-[#F2B705]">Solde net (Recettes - Dépenses)</div>
          <div className="text-lg font-bold mt-1">
            {formatUSD(totalRecettesUSD - totalDepensesUSD)}
          </div>
          <div className="text-xs text-emerald-100 mt-0.5">
            {formatCDF(usdToCdf(totalRecettesUSD - totalDepensesUSD, rate))}
          </div>
        </div>
      </div>

      {/* Onglets */}
      <div className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
        {(
          [
            {id: 'trimestres', label: `Trimestres & Retards (${lateCount})`},
            ...(role !== 'etudiant'
              ? [{id: 'inscriptions', label: `Frais d'Inscription (${pendingRegistrations.length})`} as const]
              : []),
            {id: 'journal', label: `Journal & Reçus (${schoolTxs.length})`},
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${
              tab === item.id
                ? 'bg-[#0B6B4A] text-white shadow-sm'
                : 'text-slate-700 dark:text-slate-300 hover:bg-[#0B6B4A]/10 hover:text-[#0B6B4A]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Trimestres & Retards */}
      {tab === 'trimestres' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <select
              value={selectedTrimester}
              onChange={(e) => setSelectedTrimester(e.target.value as 'all' | RDCTrimester)}
              className="min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold shadow-sm"
            >
              <option value="all">Tous les trimestres</option>
              {RDC_TRIMESTERS.map((tr) => (
                <option key={tr} value={tr}>
                  {tr}
                </option>
              ))}
            </select>

            {(['all', 'Retard', 'Partiel', 'Non payé', 'Payé'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-bold cursor-pointer transition-all shadow-sm ${
                  statusFilter === st
                    ? 'bg-[#F2B705] text-[#073B2A] border-[#d9a304]'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-[#0B6B4A]/50'
                }`}
              >
                {st === 'all' ? 'Tous statuts' : st}
              </button>
            ))}
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#0B6B4A] text-white text-xs uppercase tracking-wide border-b-2 border-[#F2B705]">
                    <th className="py-3.5 px-4 font-bold whitespace-nowrap">Élève / Étudiant</th>
                    <th className="py-3.5 px-4 font-bold whitespace-nowrap">Trimestre</th>
                    <th className="py-3.5 px-4 font-bold whitespace-nowrap">À payer (USD / CDF)</th>
                    <th className="py-3.5 px-4 font-bold whitespace-nowrap">Payé (USD / CDF)</th>
                    <th className="py-3.5 px-4 font-bold whitespace-nowrap">Reste (USD / CDF)</th>
                    <th className="py-3.5 px-4 font-bold whitespace-nowrap">Statut</th>
                    <th className="py-3.5 px-4 font-bold whitespace-nowrap text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs tabular-nums">
                  {filteredQuarterRows.map(({student, cls, qf, remainingUSD, status}) => {
                    const waUrl =
                      status === 'Retard'
                        ? buildWhatsAppTrimesterReminderUrl({
                            parentPhone: student.parentPhone,
                            parentName: student.parentName,
                            schoolName: student.establishmentName || school.shortName,
                            studentName: `${student.lastName.toUpperCase()} ${student.firstName}`,
                            className: cls?.name ?? 'sa classe',
                            trimester: qf.trimester,
                            paidUSD: qf.paidUSD,
                            dueUSD: qf.dueUSD,
                            remainingUSD,
                            exchangeRate: rate,
                          })
                        : '';
                    return (
                      <tr
                        key={`${student.id}-${qf.trimester}`}
                        className="hover:bg-[#0B6B4A]/5 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-bold text-sm text-[#0B6B4A] dark:text-white">
                            {student.lastName.toUpperCase()} {student.firstName}
                          </div>
                          <div className="text-slate-500 dark:text-slate-400">
                            {cls?.name} · {student.parentPhone}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap font-bold text-[#0B6B4A] dark:text-[#F2B705]">
                          {qf.trimester}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap font-semibold">
                          {formatDual(qf.dueUSD, rate)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap font-semibold text-[#0B6B4A] dark:text-emerald-400">
                          {formatDual(qf.paidUSD, rate)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap font-bold text-amber-700 dark:text-amber-400">
                          {formatDual(remainingUSD, rate)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold ${statusBadgeClass(status)}`}>
                            {status === 'Retard' && <AlertCircle className="w-3.5 h-3.5" />}
                            {status === 'Payé' && <CheckCircle2 className="w-3.5 h-3.5" />}
                            {status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            {status === 'Retard' && role !== 'etudiant' && (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white font-bold cursor-pointer shadow-sm"
                              >
                                <WhatsAppIcon className="w-4 h-4 shrink-0" />
                                <span>WhatsApp Tuteur</span>
                              </a>
                            )}
                            {remainingUSD > 0.01 && canRecord && (
                              <button
                                type="button"
                                onClick={() =>
                                  openQuarterPayment(student, qf.trimester, remainingUSD)
                                }
                                className="min-h-[38px] px-3.5 rounded-xl bg-[#F2B705] hover:bg-[#d9a304] text-[#073B2A] font-bold cursor-pointer shadow-sm transition-colors"
                              >
                                Encaisser
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Frais d'Inscription (Validation par Comptabilité) */}
      {tab === 'inscriptions' && role !== 'etudiant' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0B6B4A] text-white text-xs uppercase tracking-wide border-b-2 border-[#F2B705]">
                  <th className="py-3.5 px-4 font-bold whitespace-nowrap">Élève / Étudiant</th>
                  <th className="py-3.5 px-4 font-bold whitespace-nowrap">Classe</th>
                  <th className="py-3.5 px-4 font-bold whitespace-nowrap">Frais d'inscription</th>
                  <th className="py-3.5 px-4 font-bold whitespace-nowrap">Déjà payé</th>
                  <th className="py-3.5 px-4 font-bold whitespace-nowrap">Statut</th>
                  <th className="py-3.5 px-4 font-bold whitespace-nowrap text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs tabular-nums">
                {schoolStudents.map((st) => {
                  const cls = db.classes.find((c) => c.id === st.classId);
                  const remaining = Math.max(0, roundUSD(st.registrationFeeDueUSD - st.registrationFeePaidUSD));
                  return (
                    <tr key={st.id} className="hover:bg-[#0B6B4A]/5 dark:hover:bg-slate-800/40">
                      <td className="py-3.5 px-4 font-bold text-sm text-[#0B6B4A] dark:text-white whitespace-nowrap">
                        {st.lastName.toUpperCase()} {st.firstName}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">{cls?.name ?? '—'}</td>
                      <td className="py-3.5 px-4 whitespace-nowrap font-semibold">
                        {formatDual(st.registrationFeeDueUSD, rate)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap font-semibold text-[#0B6B4A] dark:text-emerald-400">
                        {formatDual(st.registrationFeePaidUSD, rate)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`px-2.5 py-1 rounded-full font-bold ${statusBadgeClass(st.registrationStatus === 'Validée' ? 'Validée' : 'Retard')}`}>
                          {st.registrationStatus === 'Validée'
                            ? 'Inscription Validée'
                            : 'Inscription Non Payée'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        {remaining > 0.01 && canRecord && (
                          <button
                            type="button"
                            onClick={() => openRegistrationPayment(st)}
                            className="min-h-[38px] px-3.5 rounded-xl bg-[#F2B705] hover:bg-[#d9a304] text-[#073B2A] font-bold cursor-pointer shadow-sm"
                          >
                            Encaisser &amp; Valider
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Journal & Reçus PDF */}
      {tab === 'journal' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm divide-y divide-slate-100 dark:divide-slate-800">
          {schoolTxs.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Aucune transaction enregistrée.
            </div>
          ) : (
            schoolTxs.map((tx) => {
              const st = tx.studentId
                ? db.students.find((s) => s.id === tx.studentId)
                : undefined;
              const cls = st ? db.classes.find((c) => c.id === st.classId) : undefined;
              return (
                <div
                  key={tx.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#0B6B4A]/5 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-[#0B6B4A] dark:text-[#F2B705]">
                        {tx.receiptNumber}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="tabular-nums text-slate-500">
                        {formatDateFR(tx.date)}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#F3F5F4] dark:bg-slate-800 font-bold text-[#0B6B4A] dark:text-[#F2B705]">
                        {tx.paymentMethod}
                      </span>
                    </div>
                    <div className="font-bold text-sm text-slate-900 dark:text-white">
                      {tx.description}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                      <span>Payé en {tx.paidCurrency}</span>
                      {tx.transactionCode && (
                        <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#0B6B4A] dark:text-emerald-400">
                          <Smartphone className="w-3.5 h-3.5" />
                          Code : {tx.transactionCode}
                        </span>
                      )}
                      {tx.payerPhone && <span>({tx.payerPhone})</span>}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 tabular-nums">
                    <div className="sm:text-right">
                      <div className="font-bold text-sm text-[#0B6B4A] dark:text-emerald-400">
                        {tx.type === 'depense' ? '-' : '+'} {formatUSD(tx.amountUSD)}
                      </div>
                      <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {formatCDF(tx.amountCDF)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => generateRDCReceiptPDF(school, tx, st, cls)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-[#0B6B4A] hover:bg-[#085038] text-white text-xs font-bold shadow-sm cursor-pointer"
                    >
                      <FileDown className="w-4 h-4 text-[#F2B705]" />
                      <span>Reçu PDF</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Modal Paiement Double Devise + Mobile Money */}
      {payModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="sticky top-0 bg-[#0B6B4A] px-6 py-4 flex items-center justify-between border-b-4 border-[#F2B705]">
              <h3 className="text-base font-bold text-white">
                Enregistrer un paiement (USD / CDF)
              </h3>
              <button
                type="button"
                onClick={() => setPayModalOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-emerald-100 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitPayment} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Type d'opération
                  </label>
                  <select
                    value={payKind}
                    onChange={(e) =>
                      setPayKind(e.target.value as 'trimestre' | 'inscription' | 'autre' | 'depense')
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  >
                    <option value="trimestre">Frais Trimestre</option>
                    <option value="inscription">Frais d'inscription</option>
                    <option value="autre">Autre recette</option>
                    <option value="depense">Dépense</option>
                  </select>
                </div>

                {payKind === 'trimestre' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Trimestre
                    </label>
                    <select
                      value={targetTrimester}
                      onChange={(e) => setTargetTrimester(e.target.value as RDCTrimester)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                    >
                      {RDC_TRIMESTERS.map((tr) => (
                        <option key={tr} value={tr}>
                          {tr}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {(payKind === 'trimestre' || payKind === 'inscription') && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Élève / Étudiant
                  </label>
                  <select
                    value={targetStudentId}
                    onChange={(e) => setTargetStudentId(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  >
                    {schoolStudents.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.lastName.toUpperCase()} {s.firstName} ({s.matricule})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Sélecteur de monnaie : Payé en USD ou Payé en CDF */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Devise du paiement (conversion automatique)
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaidCurrency('USD')}
                    className={`min-h-[44px] rounded-xl border-2 text-sm font-bold cursor-pointer transition-all ${
                      paidCurrency === 'USD'
                        ? 'bg-[#0B6B4A] text-white border-[#F2B705] shadow-sm'
                        : 'bg-[#F3F5F4] dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    Payé en USD ($)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaidCurrency('CDF')}
                    className={`min-h-[44px] rounded-xl border-2 text-sm font-bold cursor-pointer transition-all ${
                      paidCurrency === 'CDF'
                        ? 'bg-[#0B6B4A] text-white border-[#F2B705] shadow-sm'
                        : 'bg-[#F3F5F4] dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    Payé en CDF (FC)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Montant en {paidCurrency} *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    step={paidCurrency === 'USD' ? '0.01' : '100'}
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-base font-bold tabular-nums focus:outline-none focus:border-[#0B6B4A]"
                  />
                </div>
                <div className="p-3 rounded-xl bg-[#F3F5F4] dark:bg-slate-800 border border-[#0B6B4A]/20 flex flex-col justify-center tabular-nums">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Conversion (1 USD = {rate.toLocaleString('fr-FR')} CDF)
                  </div>
                  <div className="text-sm font-bold text-[#0B6B4A] dark:text-[#F2B705] mt-0.5">
                    {formatUSD(liveConverted.amountUSD)} / {formatCDF(liveConverted.amountCDF)}
                  </div>
                </div>
              </div>

              {/* Mode de paiement RDC */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Mode de paiement *
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as RDCPaymentMethod)}
                  className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold"
                >
                  {RDC_PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              {isMobileMoneyMethod(paymentMethod) && (
                <div className="p-4 rounded-2xl bg-[#0B6B4A]/8 border border-[#0B6B4A]/25 space-y-3">
                  <div className="text-xs font-bold text-[#0B6B4A] dark:text-[#F2B705] flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4" />
                    <span>Informations {paymentMethod}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Téléphone du payeur
                      </label>
                      <input
                        type="tel"
                        value={payerPhone}
                        onChange={(e) => setPayerPhone(e.target.value)}
                        placeholder="+243 81 ..."
                        className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Code de transaction
                      </label>
                      <input
                        type="text"
                        value={transactionCode}
                        onChange={(e) => setTransactionCode(e.target.value)}
                        placeholder="Ex. MP261219.1234.X"
                        className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono uppercase"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Libellé / Détail
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ex. Paiement 2ème Trimestre..."
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] rounded-xl bg-[#0B6B4A] hover:bg-[#085038] text-white font-bold text-sm shadow-sm cursor-pointer transition-colors"
              >
                Valider &amp; Générer le Reçu PDF
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

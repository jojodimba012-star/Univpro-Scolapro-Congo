import React, {useEffect, useState} from 'react';
import {AlertCircle, CheckCircle2, FileDown, Lock, Plus, X} from 'lucide-react';
import type {AppDatabase, School, Transaction, UserRole} from '../../types';
import {formatDateFR, formatFCFA, generateReceiptPDF} from '../../utils/pdfGenerator';

export type FinancesMode = 'all' | 'payments' | 'receipts' | 'expenses';

interface FinancesViewProps {
  db: AppDatabase;
  activeSchool: School;
  isSuperAdminAllMode: boolean;
  role: UserRole;
  linkedStudentId?: string;
  initialMode?: FinancesMode;
  onAddTransaction: (tx: Transaction) => void;
}

export const FinancesView: React.FC<FinancesViewProps> = ({
  db,
  activeSchool,
  isSuperAdminAllMode,
  role,
  linkedStudentId,
  initialMode = 'all',
  onAddTransaction,
}) => {
  const [viewMode, setViewMode] = useState<FinancesMode>(initialMode);
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<'all' | 'late' | 'paid'>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    setViewMode(initialMode);
  }, [initialMode]);

  const canAccess = ['recteur', 'comptable', 'etudiant'].includes(role);
  const canRecord = ['recteur', 'comptable'].includes(role);

  const scopedStudents = db.students.filter((s) =>
    isSuperAdminAllMode ? true : s.schoolId === activeSchool.id
  );

  // Modal form
  const [txType, setTxType] = useState<'recette' | 'depense'>(
    initialMode === 'expenses' ? 'depense' : 'recette'
  );
  const [category, setCategory] = useState(
    initialMode === 'expenses' ? 'Fonctionnement' : 'Frais de scolarité'
  );
  const [studentId, setStudentId] = useState(scopedStudents[0]?.id ?? '');
  const [amount, setAmount] = useState(100000);
  const [paymentMethod, setPaymentMethod] = useState<
    'Espèces' | 'Mobile Money' | 'Virement bancaire'
  >('Mobile Money');
  const [description, setDescription] = useState('');

  if (!canAccess) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-2">
        <Lock className="w-8 h-8 text-[#D4AF37] mx-auto" />
        <p className="text-sm font-semibold text-[#0A1931] dark:text-white">
          L'accès à la comptabilité et aux finances est réservé au Comptable et au Recteur / Directeur.
        </p>
      </div>
    );
  }

  const allSchoolTransactions = db.transactions.filter((tr) => {
    if (role === 'etudiant' && linkedStudentId) {
      return tr.studentId === linkedStudentId;
    }
    return isSuperAdminAllMode ? true : tr.schoolId === activeSchool.id;
  });

  const totalRecettes = allSchoolTransactions
    .filter((t) => t.type === 'recette')
    .reduce((acc, t) => acc + t.amount, 0);
  const totalDepenses = allSchoolTransactions
    .filter((t) => t.type === 'depense')
    .reduce((acc, t) => acc + t.amount, 0);

  const displayedTransactions = allSchoolTransactions.filter((tr) => {
    if (viewMode === 'receipts') return tr.type === 'recette';
    if (viewMode === 'expenses') return tr.type === 'depense';
    return true;
  });

  const lateStudents = scopedStudents.filter((s) => s.totalFeeDue > s.totalFeePaid);
  const paidStudents = scopedStudents.filter((s) => s.totalFeeDue <= s.totalFeePaid);
  const totalLateAmount = lateStudents.reduce(
    (acc, s) => acc + Math.max(0, s.totalFeeDue - s.totalFeePaid),
    0
  );

  const filteredPaymentStudents = scopedStudents.filter((s) => {
    if (paymentStatusFilter === 'late') return s.totalFeeDue > s.totalFeePaid;
    if (paymentStatusFilter === 'paid') return s.totalFeeDue <= s.totalFeePaid;
    return true;
  });

  const openModalFor = (
    type: 'recette' | 'depense',
    cat: string,
    targetStudentId?: string,
    suggestedAmount?: number
  ) => {
    setTxType(type);
    setCategory(cat);
    setStudentId(targetStudentId ?? scopedStudents[0]?.id ?? '');
    if (suggestedAmount && suggestedAmount > 0) {
      setAmount(suggestedAmount);
    }
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetStudent =
      txType === 'recette' && category === 'Frais de scolarité'
        ? db.students.find((s) => s.id === studentId)
        : undefined;
    const targetSchoolId = targetStudent?.schoolId ?? activeSchool.id;
    const schoolObj = db.schools.find((s) => s.id === targetSchoolId) ?? activeSchool;

    const receiptPrefix = txType === 'recette' ? 'REC' : 'DEP';
    const receiptNumber = `${receiptPrefix}-${schoolObj.logoText}-2026-${String(
      db.transactions.length + 101
    )}`;

    const descText =
      description.trim() ||
      (targetStudent
        ? `Frais de scolarité — ${targetStudent.firstName} ${targetStudent.lastName}`
        : category);

    onAddTransaction({
      id: `tr-${Date.now()}`,
      schoolId: targetSchoolId,
      type: txType,
      category,
      description: descText,
      amount: Number(amount) || 0,
      date: new Date().toISOString().slice(0, 10),
      studentId: targetStudent?.id,
      paymentMethod,
      receiptNumber,
    });

    setDescription('');
    setIsModalOpen(false);
  };

  const handleDownloadPDF = (tr: Transaction) => {
    const school = db.schools.find((s) => s.id === tr.schoolId) ?? activeSchool;
    const student = tr.studentId
      ? db.students.find((s) => s.id === tr.studentId)
      : undefined;
    const studentClass = student
      ? db.classes.find((c) => c.id === student.classId)
      : undefined;
    generateReceiptPDF(school, tr, student, studentClass);
  };

  const pageTitle =
    role === 'etudiant'
      ? 'Mes Frais de Scolarité & Reçus'
      : viewMode === 'payments'
      ? 'Paiements & Retards de paiement'
      : viewMode === 'receipts'
      ? 'Recettes (Inscriptions & Scolarité)'
      : viewMode === 'expenses'
      ? 'Dépenses & Charges'
      : 'Comptabilité & Reçus PDF';

  const pageSubtitle =
    role === 'etudiant'
      ? 'Suivi de vos règlements et reçus officiels'
      : viewMode === 'payments'
      ? 'Suivi des élèves soldés, restes à payer et encaissements rapides'
      : viewMode === 'receipts'
      ? "Frais d'inscription, scolarité et quittances PDF"
      : viewMode === 'expenses'
      ? 'Charges de fonctionnement, équipements et sorties de caisse'
      : 'Recettes, dépenses, paiements de scolarité et quittances officielles';

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#0A1931] dark:text-white">{pageTitle}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">{pageSubtitle}</p>
        </div>

        {canRecord && (
          <button
            type="button"
            onClick={() =>
              openModalFor(
                viewMode === 'expenses' ? 'depense' : 'recette',
                viewMode === 'expenses' ? 'Fonctionnement' : 'Frais de scolarité'
              )
            }
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#0A1931] dark:bg-[#162C52] dark:border dark:border-[#D4AF37]/50 text-[#D4AF37] text-sm font-bold hover:bg-[#12284B] dark:hover:bg-[#1E3B6E] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>
              {viewMode === 'expenses'
                ? 'Enregistrer une dépense'
                : viewMode === 'receipts' || viewMode === 'payments'
                ? 'Encaisser un paiement'
                : 'Enregistrer opération'}
            </span>
          </button>
        )}
      </div>

      {/* Résumé chiffré */}
      {viewMode === 'payments' && role !== 'etudiant' ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Dossiers soldés
            </div>
            <div className="text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
              {paidStudents.length} / {scopedStudents.length}
            </div>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-amber-300 dark:border-amber-800 p-4 sm:p-5">
            <div className="text-xs font-semibold text-amber-700 dark:text-amber-400">
              Retards de paiement
            </div>
            <div className="text-xl font-bold text-amber-700 dark:text-amber-400 mt-1 tabular-nums">
              {lateStudents.length} élève{lateStudents.length > 1 ? 's' : ''}
            </div>
          </div>
          <div className="bg-[#0A1931] dark:bg-[#13294B] dark:border dark:border-[#D4AF37]/40 rounded-2xl p-4 sm:p-5 text-white">
            <div className="text-xs font-semibold text-[#D4AF37]">Reste à recouvrer</div>
            <div className="text-xl font-bold mt-1 tabular-nums">
              {formatFCFA(totalLateAmount)}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {role === 'etudiant' ? 'Total réglé' : 'Recettes'}
            </div>
            <div className="text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
              {formatFCFA(totalRecettes)}
            </div>
          </div>
          {role !== 'etudiant' && (
            <>
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Dépenses
                </div>
                <div className="text-xl font-bold text-red-600 dark:text-red-400 mt-1 tabular-nums">
                  {formatFCFA(totalDepenses)}
                </div>
              </div>
              <div className="bg-[#0A1931] dark:bg-[#13294B] dark:border dark:border-[#D4AF37]/40 rounded-2xl p-4 sm:p-5 text-white">
                <div className="text-xs font-semibold text-[#D4AF37]">Solde net</div>
                <div className="text-xl font-bold mt-1 tabular-nums">
                  {formatFCFA(totalRecettes - totalDepenses)}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Navigation interne entre sous-vues comptables */}
      {role !== 'etudiant' && (
        <div className="inline-flex flex-wrap p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800 gap-1">
          {(
            [
              {id: 'all', label: 'Toutes'},
              {id: 'payments', label: `Paiements & Retards (${lateStudents.length})`},
              {id: 'receipts', label: 'Recettes'},
              {id: 'expenses', label: 'Dépenses'},
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewMode(tab.id)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === tab.id
                  ? 'bg-[#0A1931] dark:bg-[#162C52] text-[#D4AF37] dark:border dark:border-[#D4AF37]/40'
                  : 'text-slate-700 dark:text-slate-300 hover:text-[#0A1931] dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Vue Paiements & Retards de paiement */}
      {viewMode === 'payments' && role !== 'etudiant' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                {id: 'all', label: `Tous (${scopedStudents.length})`},
                {id: 'late', label: `Retards de paiement (${lateStudents.length})`},
                {id: 'paid', label: `Soldés (${paidStudents.length})`},
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setPaymentStatusFilter(f.id)}
                className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                  paymentStatusFilter === f.id
                    ? 'bg-[#0A1931] text-[#D4AF37] border-[#D4AF37]'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
            {filteredPaymentStudents.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                Aucun dossier correspondant.
              </div>
            ) : (
              filteredPaymentStudents.map((st) => {
                const cls = db.classes.find((c) => c.id === st.classId);
                const remaining = Math.max(0, st.totalFeeDue - st.totalFeePaid);
                const isLate = remaining > 0;
                return (
                  <div
                    key={st.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[#0A1931] dark:text-white">
                          {st.lastName.toUpperCase()} {st.firstName}
                        </span>
                        <span className="font-mono text-xs text-slate-400">{st.matricule}</span>
                        {isLate ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 text-[11px] font-bold">
                            <AlertCircle className="w-3 h-3" />
                            Retard de paiement
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400 text-[11px] font-bold">
                            <CheckCircle2 className="w-3 h-3" />
                            Soldé
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {cls?.name ?? 'Classe'} · Tuteur : {st.parentName} ({st.parentPhone})
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <div className="text-right text-xs tabular-nums">
                        <div className="font-bold text-[#0A1931] dark:text-white">
                          Payé : {formatFCFA(st.totalFeePaid)} / {formatFCFA(st.totalFeeDue)}
                        </div>
                        <div
                          className={`font-semibold ${
                            isLate
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {isLate ? `Reste : ${formatFCFA(remaining)}` : 'À jour'}
                        </div>
                      </div>
                      {isLate && canRecord && (
                        <button
                          type="button"
                          onClick={() =>
                            openModalFor('recette', 'Frais de scolarité', st.id, remaining)
                          }
                          className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#0A1931] dark:bg-[#162C52] dark:border dark:border-[#D4AF37]/50 text-[#D4AF37] text-xs font-bold hover:bg-[#12284B] cursor-pointer whitespace-nowrap"
                        >
                          Encaisser
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        /* Liste des transactions avec Reçu PDF */
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          {displayedTransactions.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Aucune transaction enregistrée.
            </div>
          ) : (
            displayedTransactions.map((tr) => (
              <div
                key={tr.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#B59024] dark:text-[#D4AF37]">
                      {tr.receiptNumber}
                    </span>
                    <span className="text-xs text-slate-400">·</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatDateFR(tr.date)}
                    </span>
                  </div>
                  <div className="font-semibold text-sm text-[#0A1931] dark:text-white mt-1">
                    {tr.description}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {tr.category} · {tr.paymentMethod}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <div
                    className={`font-bold text-sm tabular-nums ${
                      tr.type === 'recette'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {tr.type === 'recette' ? '+' : '-'} {formatFCFA(tr.amount)}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDownloadPDF(tr)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg bg-[#0A1931] dark:bg-[#162C52] dark:border dark:border-[#D4AF37]/50 text-[#D4AF37] hover:bg-[#12284B] dark:hover:bg-[#1E3B6E] text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>Reçu PDF</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="bg-[#0A1931] px-6 py-4 flex items-center justify-between border-b-2 border-[#D4AF37]">
              <h3 className="text-base font-bold text-white">Nouvelle opération financière</h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTxType('recette');
                    setCategory('Frais de scolarité');
                  }}
                  className={`min-h-[44px] rounded-xl font-semibold text-sm border cursor-pointer ${
                    txType === 'recette'
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  Recette (+)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTxType('depense');
                    setCategory('Fonctionnement');
                  }}
                  className={`min-h-[44px] rounded-xl font-semibold text-sm border cursor-pointer ${
                    txType === 'depense'
                      ? 'bg-red-700 text-white border-red-700'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  Dépense (-)
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Catégorie
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {txType === 'recette' ? (
                    <>
                      <option value="Frais de scolarité">Frais de scolarité</option>
                      <option value="Inscription">Frais d'inscription</option>
                      <option value="Subvention">Subvention / Don</option>
                    </>
                  ) : (
                    <>
                      <option value="Salaires">Salaires du personnel</option>
                      <option value="Équipement">Équipement &amp; Labo</option>
                      <option value="Fonctionnement">Fonctionnement &amp; Fournitures</option>
                    </>
                  )}
                </select>
              </div>

              {txType === 'recette' && category === 'Frais de scolarité' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Étudiant concerné
                  </label>
                  <select
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    {scopedStudents.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.lastName} {s.firstName} ({s.matricule})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Montant (FCFA) *
                  </label>
                  <input
                    type="number"
                    min={100}
                    required
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Mode
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) =>
                      setPaymentMethod(
                        e.target.value as 'Espèces' | 'Mobile Money' | 'Virement bancaire'
                      )
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="Mobile Money">Mobile Money</option>
                    <option value="Espèces">Espèces</option>
                    <option value="Virement bancaire">Virement bancaire</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Libellé / Détail
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ex. 2ème Tranche scolarité"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white dark:placeholder-slate-400"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] rounded-xl bg-[#0A1931] dark:bg-[#162C52] dark:border dark:border-[#D4AF37]/50 text-[#D4AF37] font-bold text-sm hover:bg-[#12284B] dark:hover:bg-[#1E3B6E] cursor-pointer"
              >
                Valider et générer le reçu
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

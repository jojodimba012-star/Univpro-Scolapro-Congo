import React, {useEffect, useState} from 'react';
import {AlertCircle, CheckCircle2, FileDown, Lock, Plus, X} from 'lucide-react';
import type {AppDatabase, School, Student, Transaction, UserRole} from '../../types';
import {
  formatDateFR,
  formatFCFA,
  generateReceiptPDF,
  generateRegistrationReceiptPDF,
} from '../../utils/pdfGenerator';
import {
  getStudentRegistrationFeeInfo,
  isStudentValidatedForClassList,
} from '../../utils/storage';
import {parseNumericString, sanitizeNumericString} from '../../utils/numberInput';

export type FinancesMode = 'all' | 'payments' | 'registration_fees' | 'receipts' | 'expenses';

interface FinancesViewProps {
  db: AppDatabase;
  activeSchool: School;
  isSuperAdminAllMode: boolean;
  role: UserRole;
  linkedStudentId?: string;
  initialMode?: FinancesMode;
  onAddTransaction: (tx: Transaction) => void;
  onCollectRegistrationFee: (params: {
    student: Student;
    amount: number;
    paymentMethod: Transaction['paymentMethod'];
    date: string;
  }) => {
    transaction: Transaction;
    updatedStudent: Student;
    due: number;
    paid: number;
    remaining: number;
    isValidated: boolean;
  };
  isReadOnly?: boolean;
}

function buildWhatsAppReminderUrl(params: {
  parentPhone: string;
  parentName: string;
  schoolName: string;
  studentName: string;
  className: string;
  amountPaid: string;
  amountTotal: string;
  amountRemaining: string;
}): string {
  let digits = params.parentPhone.replace(/\D/g, '');
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.length === 9 && (digits.startsWith('04') || digits.startsWith('05') || digits.startsWith('06'))) {
    digits = `242${digits}`;
  }

  const cleanParent = params.parentName.trim();
  const hasHonorific = /^(mme|m\.|mr\.?|madame|monsieur|m\/mme)\b/i.test(cleanParent);
  const greeting = cleanParent
    ? hasHonorific
      ? `Bonjour ${cleanParent}`
      : `Bonjour Mme / M. ${cleanParent}`
    : 'Bonjour Mme / M.';

  const message = `${greeting}, c'est ${params.schoolName}. Nous vous rappelons que le paiement des frais de scolarité de ${params.studentName}, en classe de ${params.className}, est en retard. Montant déjà payé : ${params.amountPaid} / ${params.amountTotal}. Reste à payer : ${params.amountRemaining}. Merci de bien vouloir régulariser rapidement. Merci.`;

  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

const WhatsAppIcon: React.FC<{className?: string}> = ({className = 'w-5 h-5'}) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.82c0 4.55-3.69 8.24-8.23 8.24Zm4.52-6.17c-.25-.12-1.47-.72-1.7-.81-.23-.08-.39-.12-.56.13-.16.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.12-.56-1.35-.77-1.85-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.44.06-.67.31-.23.25-.87.85-.87 2.08s.89 2.41 1.02 2.58c.12.17 1.76 2.68 4.26 3.76.59.26 1.06.41 1.42.52.6.19 1.14.16 1.57.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.08.15-1.18-.07-.11-.23-.17-.48-.29Z" />
  </svg>
);

export const FinancesView: React.FC<FinancesViewProps> = ({
  db,
  activeSchool,
  isSuperAdminAllMode,
  role,
  linkedStudentId,
  initialMode = 'all',
  onAddTransaction,
  onCollectRegistrationFee,
  isReadOnly = false,
}) => {
  const [viewMode, setViewMode] = useState<FinancesMode>(initialMode);
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<'all' | 'late' | 'paid'>('all');
  const [regFilter, setRegFilter] = useState<'all' | 'unpaid' | 'partial' | 'paid'>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Modal d'encaissement des Frais d'Inscription
  const [regTargetStudent, setRegTargetStudent] = useState<Student | null>(null);
  const [regPayAmount, setRegPayAmount] = useState<string>('');
  const [regPayMethod, setRegPayMethod] =
    useState<Transaction['paymentMethod']>('Espèces');
  const [regPayDate, setRegPayDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );
  const [regNotice, setRegNotice] = useState<string>('');

  useEffect(() => {
    setViewMode(initialMode);
  }, [initialMode]);

  const isFamilyReadOnly = role === 'etudiant' || role === 'parent';
  const canAccess = ['recteur', 'comptable', 'etudiant', 'parent'].includes(role);
  const canRecord = !isReadOnly && ['recteur', 'comptable'].includes(role);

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
  const [amount, setAmount] = useState<string>('');
  const [paymentMethod, setPaymentMethod] =
    useState<Transaction['paymentMethod']>('Espèces');
  const [description, setDescription] = useState('');

  if (!canAccess) {
    return (
      <div className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-8 text-center space-y-2">
        <Lock className="w-8 h-8 text-[#FACC15] mx-auto" />
        <p className="text-sm font-semibold text-[#FFFFFF]">
          L'accès à la comptabilité et aux finances est réservé au Comptable et au Recteur / Directeur.
        </p>
      </div>
    );
  }

  const allSchoolTransactions = db.transactions.filter((tr) => {
    if (isFamilyReadOnly) {
      return Boolean(linkedStudentId) && tr.studentId === linkedStudentId;
    }
    return isSuperAdminAllMode ? true : tr.schoolId === activeSchool.id;
  });

  const myStudent =
    isFamilyReadOnly && linkedStudentId
      ? db.students.find((s) => s.id === linkedStudentId)
      : undefined;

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

  const activeTuitionStudents = scopedStudents.filter(isStudentValidatedForClassList);
  const lateStudents = activeTuitionStudents.filter((s) => s.totalFeeDue > s.totalFeePaid);
  const paidStudents = activeTuitionStudents.filter((s) => s.totalFeeDue <= s.totalFeePaid);
  const totalLateAmount = lateStudents.reduce(
    (acc, s) => acc + Math.max(0, s.totalFeeDue - s.totalFeePaid),
    0
  );

  const filteredPaymentStudents = activeTuitionStudents.filter((s) => {
    if (paymentStatusFilter === 'late') return s.totalFeeDue > s.totalFeePaid;
    if (paymentStatusFilter === 'paid') return s.totalFeeDue <= s.totalFeePaid;
    return true;
  });

  // Données Frais d'Inscription (École et Université / Institut)
  const registrationRows = scopedStudents.map((st) => {
    const cls = db.classes.find((c) => c.id === st.classId);
    const schoolObj = db.schools.find((s) => s.id === st.schoolId) ?? activeSchool;
    const fee = getStudentRegistrationFeeInfo(st, schoolObj, cls);
    return {student: st, cls, schoolObj, fee};
  });
  const pendingRegRows = registrationRows.filter((r) => !r.fee.isValidated);
  const unpaidRegRows = registrationRows.filter((r) => r.fee.paymentLabel === 'Non Payée');
  const partialRegRows = registrationRows.filter((r) => r.fee.paymentLabel === 'Partielle');
  const paidRegRows = registrationRows.filter((r) => r.fee.paymentLabel === 'Payée');
  const totalRegCollected = registrationRows.reduce((acc, r) => acc + r.fee.paid, 0);

  const filteredRegRows = registrationRows.filter((r) => {
    if (regFilter === 'unpaid') return r.fee.paymentLabel === 'Non Payée';
    if (regFilter === 'partial') return r.fee.paymentLabel === 'Partielle';
    if (regFilter === 'paid') return r.fee.paymentLabel === 'Payée';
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
      setAmount(String(suggestedAmount));
    } else {
      setAmount('');
    }
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;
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
      amount: parseNumericString(amount, 0),
      date: new Date().toISOString().slice(0, 10),
      studentId: targetStudent?.id,
      paymentMethod,
      receiptNumber,
    });

    setAmount('');
    setDescription('');
    setIsModalOpen(false);
  };

  const openCollectRegModal = (st: Student) => {
    const cls = db.classes.find((c) => c.id === st.classId);
    const schoolObj = db.schools.find((s) => s.id === st.schoolId) ?? activeSchool;
    const fee = getStudentRegistrationFeeInfo(st, schoolObj, cls);
    setRegTargetStudent(st);
    const suggestedReg = fee.remaining > 0 ? fee.remaining : fee.due;
    setRegPayAmount(suggestedReg > 0 ? String(suggestedReg) : '');
    setRegPayMethod('Espèces');
    setRegPayDate(new Date().toISOString().slice(0, 10));
    setRegNotice('');
  };

  const handleConfirmCollectReg = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly || !regTargetStudent) return;
    const amountNum = parseNumericString(regPayAmount, 0);
    if (amountNum <= 0) return;

    const result = onCollectRegistrationFee({
      student: regTargetStudent,
      amount: amountNum,
      paymentMethod: regPayMethod,
      date: regPayDate,
    });
    const schoolObj =
      db.schools.find((s) => s.id === regTargetStudent.schoolId) ?? activeSchool;
    const clsObj = db.classes.find((c) => c.id === regTargetStudent.classId);

    generateRegistrationReceiptPDF(schoolObj, result.transaction, result.updatedStudent, clsObj, {
      due: result.due,
      paid: result.paid,
      remaining: result.remaining,
      isValidated: result.isValidated,
    });

    setRegNotice(
      result.isValidated
        ? `Inscription validée pour ${regTargetStudent.lastName.toUpperCase()} ${regTargetStudent.firstName} (élève désormais Actif) — Reçu généré.`
        : `Paiement partiel enregistré (${formatFCFA(amountNum)}) pour ${regTargetStudent.lastName.toUpperCase()} ${regTargetStudent.firstName} — Reçu généré.`
    );
    setRegTargetStudent(null);
  };

  const handleDownloadRegReceiptForStudent = (st: Student) => {
    const schoolObj = db.schools.find((s) => s.id === st.schoolId) ?? activeSchool;
    const clsObj = db.classes.find((c) => c.id === st.classId);
    const fee = getStudentRegistrationFeeInfo(st, schoolObj, clsObj);
    const existingTx = db.transactions.find(
      (tr) => tr.studentId === st.id && tr.category === "Frais d'inscription"
    );
    const tx: Transaction = existingTx ?? {
      id: `tr-insc-reprint-${st.id}`,
      schoolId: st.schoolId,
      type: 'recette',
      category: "Frais d'inscription",
      description: `Frais d'inscription — ${st.lastName.toUpperCase()} ${st.firstName} (${clsObj?.name ?? ''})`,
      amount: fee.paid,
      date: st.enrollmentDate || new Date().toISOString().slice(0, 10),
      studentId: st.id,
      paymentMethod: 'Espèces',
      receiptNumber: `INS-${schoolObj.logoText}-${st.matricule}`,
    };
    generateRegistrationReceiptPDF(schoolObj, tx, st, clsObj, {
      due: fee.due,
      paid: fee.paid,
      remaining: fee.remaining,
      isValidated: fee.isValidated,
    });
  };

  const handleDownloadPDF = (tr: Transaction) => {
    const school = db.schools.find((s) => s.id === tr.schoolId) ?? activeSchool;
    const student = tr.studentId
      ? db.students.find((s) => s.id === tr.studentId)
      : undefined;
    const studentClass = student
      ? db.classes.find((c) => c.id === student.classId)
      : undefined;
    if (tr.category === "Frais d'inscription" && student) {
      const fee = getStudentRegistrationFeeInfo(student, school, studentClass);
      generateRegistrationReceiptPDF(school, tr, student, studentClass, {
        due: fee.due,
        paid: fee.paid,
        remaining: fee.remaining,
        isValidated: fee.isValidated,
      });
      return;
    }
    generateReceiptPDF(school, tr, student, studentClass);
  };

  const pageTitle =
    role === 'parent'
      ? 'Paiements & Reçus de mon Enfant'
      : role === 'etudiant'
      ? 'Mes Frais de Scolarité & Reçus'
      : viewMode === 'registration_fees'
      ? "Frais d'Inscription & Validation"
      : viewMode === 'payments'
      ? 'Paiements & Retards de paiement'
      : viewMode === 'receipts'
      ? 'Recettes (Inscriptions & Scolarité)'
      : viewMode === 'expenses'
      ? 'Dépenses & Charges'
      : 'Comptabilité & Reçus PDF';

  const pageSubtitle =
    role === 'parent'
      ? 'Suivi des règlements et reçus officiels de votre enfant'
      : role === 'etudiant'
      ? 'Suivi de vos règlements et reçus officiels'
      : viewMode === 'registration_fees'
      ? "Encaissement des fiches d'inscription, validation des élèves et reçus PDF dédiés"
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
          <h2 className="text-xl font-bold text-[#FFFFFF]">{pageTitle}</h2>
          <p className="text-xs text-[#CBD5E1]">{pageSubtitle}</p>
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
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#000000] text-[#FACC15] text-sm font-bold hover:bg-[#1A1A1A] cursor-pointer"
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
      {viewMode === 'registration_fees' && !isFamilyReadOnly ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-4 sm:p-5">
            <div className="text-xs font-semibold text-[#CBD5E1]">
              Inscriptions validées
            </div>
            <div className="text-xl font-bold text-emerald-400 mt-1 tabular-nums">
              {paidRegRows.length} / {registrationRows.length}
            </div>
          </div>
          <div className="bg-[#111111] rounded-2xl border border-[#D4AF37] p-4 sm:p-5">
            <div className="text-xs font-semibold text-[#FACC15]">
              En attente de validation
            </div>
            <div className="text-xl font-bold text-[#FACC15] mt-1 tabular-nums">
              {pendingRegRows.length} élève{pendingRegRows.length > 1 ? 's' : ''}
            </div>
          </div>
          <div className="bg-[#000000] rounded-2xl p-4 sm:p-5 text-[#FFFFFF]">
            <div className="text-xs font-semibold text-[#FACC15]">
              Total encaissé (inscriptions)
            </div>
            <div className="text-xl font-bold mt-1 tabular-nums">
              {formatFCFA(totalRegCollected)}
            </div>
          </div>
        </div>
      ) : viewMode === 'payments' && !isFamilyReadOnly ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-4 sm:p-5">
            <div className="text-xs font-semibold text-[#CBD5E1]">
              Dossiers soldés
            </div>
            <div className="text-xl font-bold text-emerald-400 mt-1 tabular-nums">
              {paidStudents.length} / {activeTuitionStudents.length}
            </div>
          </div>
          <div className="bg-[#111111] rounded-2xl border border-[#D4AF37] p-4 sm:p-5">
            <div className="text-xs font-semibold text-[#FACC15]">
              Retards de paiement
            </div>
            <div className="text-xl font-bold text-[#FACC15] mt-1 tabular-nums">
              {lateStudents.length} élève{lateStudents.length > 1 ? 's' : ''}
            </div>
          </div>
          <div className="bg-[#000000] rounded-2xl p-4 sm:p-5 text-[#FFFFFF]">
            <div className="text-xs font-semibold text-[#FACC15]">Reste à recouvrer</div>
            <div className="text-xl font-bold mt-1 tabular-nums">
              {formatFCFA(totalLateAmount)}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-4 sm:p-5">
            <div className="text-xs font-semibold text-[#CBD5E1]">
              {isFamilyReadOnly ? 'Déjà payé' : 'Recettes'}
            </div>
            <div className="text-xl font-bold text-emerald-400 mt-1 tabular-nums">
              {formatFCFA(isFamilyReadOnly ? myStudent?.totalFeePaid ?? 0 : totalRecettes)}
            </div>
          </div>
          {isFamilyReadOnly ? (
            <>
              <div className="bg-[#111111] rounded-2xl border border-[#D4AF37] p-4 sm:p-5">
                <div className="text-xs font-semibold text-[#FACC15]">
                  Reste à payer
                </div>
                <div className="text-xl font-bold text-[#FACC15] mt-1 tabular-nums">
                  {formatFCFA(
                    myStudent
                      ? Math.max(0, myStudent.totalFeeDue - myStudent.totalFeePaid)
                      : 0
                  )}
                </div>
              </div>
              <div className="bg-[#000000] rounded-2xl p-4 sm:p-5 text-[#FFFFFF]">
                <div className="text-xs font-semibold text-[#FACC15]">Montant total</div>
                <div className="text-xl font-bold mt-1 tabular-nums">
                  {formatFCFA(myStudent?.totalFeeDue ?? 0)}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-4 sm:p-5">
                <div className="text-xs font-semibold text-[#CBD5E1]">
                  Dépenses
                </div>
                <div className="text-xl font-bold text-red-400 mt-1 tabular-nums">
                  {formatFCFA(totalDepenses)}
                </div>
              </div>
              <div className="bg-[#000000] rounded-2xl p-4 sm:p-5 text-[#FFFFFF]">
                <div className="text-xs font-semibold text-[#FACC15]">Solde net</div>
                <div className="text-xl font-bold mt-1 tabular-nums">
                  {formatFCFA(totalRecettes - totalDepenses)}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Navigation interne entre sous-vues comptables */}
      {!isFamilyReadOnly && (
        <div className="inline-flex flex-wrap p-1 rounded-xl bg-[#000000] gap-1">
          {(
            [
              {id: 'all', label: 'Toutes'},
              {
                id: 'registration_fees',
                label: `Frais d'Inscription (${pendingRegRows.length})`,
              },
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
                  ? 'bg-[#000000] text-[#FACC15]'
                  : 'text-[#CBD5E1] hover:text-[#FACC15]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Vue Frais d'Inscription (Validation par la Comptabilité) */}
      {viewMode === 'registration_fees' && !isFamilyReadOnly ? (
        <div className="space-y-4">
          {regNotice && (
            <div className="p-3.5 rounded-xl bg-[#111111] border border-emerald-500/70 text-emerald-400 text-xs font-bold flex items-center justify-between gap-3">
              <span>{regNotice}</span>
              <button
                type="button"
                onClick={() => setRegNotice('')}
                className="text-emerald-400 cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {(
              [
                {id: 'all', label: `Toutes (${registrationRows.length})`},
                {id: 'unpaid', label: `Non Payées (${unpaidRegRows.length})`},
                {id: 'partial', label: `Partielles (${partialRegRows.length})`},
                {id: 'paid', label: `Validées (${paidRegRows.length})`},
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setRegFilter(f.id)}
                className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                  regFilter === f.id
                    ? 'bg-[#000000] text-[#FACC15] border-[#D4AF37]'
                    : 'bg-[#111111] text-[#CBD5E1] border-[#D4AF37]/50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 overflow-hidden">
            {filteredRegRows.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#CBD5E1]">
                Aucun dossier correspondant.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#000000] text-[#FACC15] text-xs uppercase tracking-wide">
                      <th className="py-3.5 px-4 font-bold whitespace-nowrap">Nom de l'élève</th>
                      <th className="py-3.5 px-4 font-bold whitespace-nowrap">Classe</th>
                      <th className="py-3.5 px-4 font-bold whitespace-nowrap">Montant inscription</th>
                      <th className="py-3.5 px-4 font-bold whitespace-nowrap">Montant payé</th>
                      <th className="py-3.5 px-4 font-bold whitespace-nowrap">Reste</th>
                      <th className="py-3.5 px-4 font-bold whitespace-nowrap">Statut</th>
                      <th className="py-3.5 px-4 font-bold whitespace-nowrap text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D4AF37]/25 text-sm">
                    {filteredRegRows.map(({student: st, cls, fee}) => (
                      <tr
                        key={st.id}
                        className="hover:bg-[#1A1A1A] transition-colors"
                      >
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-bold text-[#FFFFFF]">
                            {st.lastName.toUpperCase()} {st.firstName}
                          </div>
                          <div className="text-xs font-mono text-[#CBD5E1]">
                            {st.matricule}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-[#CBD5E1]">
                          {cls?.name ?? '—'}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap font-semibold tabular-nums text-[#FFFFFF]">
                          {formatFCFA(fee.due)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap font-semibold tabular-nums text-emerald-400">
                          {formatFCFA(fee.paid)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap font-semibold tabular-nums text-[#FACC15]">
                          {formatFCFA(fee.remaining)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${
                              fee.isValidated
                                ? 'bg-[#111111] text-emerald-400'
                                : fee.paymentLabel === 'Partielle'
                                ? 'bg-[#111111] text-[#FACC15]'
                                : 'bg-[#111111] text-red-400'
                            }`}
                          >
                            {fee.isValidated
                              ? 'Inscription Validée'
                              : fee.paymentLabel === 'Partielle'
                              ? 'Partielle — En attente'
                              : 'Inscription Non Payée'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            {fee.remaining > 0 && canRecord && (
                              <button
                                type="button"
                                onClick={() => openCollectRegModal(st)}
                                className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#000000] text-[#FACC15] text-xs font-bold hover:bg-[#1A1A1A] cursor-pointer whitespace-nowrap"
                              >
                                Encaisser Inscription
                              </button>
                            )}
                            {fee.paid > 0 && (
                              <button
                                type="button"
                                onClick={() => handleDownloadRegReceiptForStudent(st)}
                                className="inline-flex items-center gap-1.5 min-h-[42px] px-3 py-2 rounded-xl border border-[#D4AF37]/50 text-[#FFFFFF] hover:bg-[#1A1A1A] text-xs font-semibold whitespace-nowrap cursor-pointer"
                              >
                                <FileDown className="w-4 h-4 text-[#FACC15]" />
                                <span>Reçu PDF</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : viewMode === 'payments' && !isFamilyReadOnly ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                {id: 'all', label: `Tous (${activeTuitionStudents.length})`},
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
                    ? 'bg-[#000000] text-[#FACC15] border-[#D4AF37]'
                    : 'bg-[#111111] text-[#CBD5E1] border-[#D4AF37]/50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 divide-y divide-[#D4AF37]/25">
            {filteredPaymentStudents.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#CBD5E1]">
                Aucun dossier correspondant.
              </div>
            ) : (
              filteredPaymentStudents.map((st) => {
                const cls = db.classes.find((c) => c.id === st.classId);
                const schoolObj = db.schools.find((s) => s.id === st.schoolId) ?? activeSchool;
                const remaining = Math.max(0, st.totalFeeDue - st.totalFeePaid);
                const isLate = remaining > 0;
                const whatsappHref = isLate
                  ? buildWhatsAppReminderUrl({
                      parentPhone: st.parentPhone,
                      parentName: st.parentName,
                      schoolName: st.establishmentName?.trim() || schoolObj.shortName || schoolObj.name,
                      studentName: `${st.lastName.toUpperCase()} ${st.firstName}`,
                      className: cls?.name ?? 'sa classe',
                      amountPaid: formatFCFA(st.totalFeePaid),
                      amountTotal: formatFCFA(st.totalFeeDue),
                      amountRemaining: formatFCFA(remaining),
                    })
                  : '';
                return (
                  <div
                    key={st.id}
                    className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[#FFFFFF]">
                          {st.lastName.toUpperCase()} {st.firstName}
                        </span>
                        <span className="font-mono text-xs text-[#CBD5E1]">{st.matricule}</span>
                        {isLate ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#111111] text-[#FACC15] text-[13px] font-bold">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Retard de paiement
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#111111] text-emerald-400 text-[13px] font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Soldé
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#CBD5E1]">
                        {cls?.name ?? 'Classe'} · Tuteur : {st.parentName} ({st.parentPhone})
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 pt-2">
                        {Array.from({length: 9}, (_, i) => {
                          const monthNum = i + 1;
                          const monthlyFee = (st.totalFeeDue || 250000) / 9;
                          const isPaidMonth = st.totalFeePaid >= monthNum * monthlyFee;
                          return (
                            <span
                              key={monthNum}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border ${
                                isPaidMonth
                                  ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-400'
                                  : 'bg-[#000000] border-[#D4AF37]/40 text-[#CBD5E1]'
                              }`}
                            >
                              <span>Mois {monthNum}</span>
                              <span className={isPaidMonth ? 'text-emerald-400 font-bold' : 'text-[#FACC15]'}>
                                {isPaidMonth ? 'Payé' : 'Non payé'}
                              </span>
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between lg:justify-end gap-3 shrink-0">
                      <div className="sm:text-right text-xs tabular-nums">
                        <div className="font-bold text-[#FFFFFF]">
                          Payé : {formatFCFA(st.totalFeePaid)} / {formatFCFA(st.totalFeeDue)}
                        </div>
                        <div
                          className={`font-semibold ${
                            isLate
                              ? 'text-[#FACC15]'
                              : 'text-emerald-400'
                          }`}
                        >
                          {isLate ? `Reste : ${formatFCFA(remaining)}` : 'À jour'}
                        </div>
                      </div>
                      {isLate && canRecord && (
                        <div className="flex flex-wrap items-center gap-2.5">
                          <a
                            href={whatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Relancer ${st.parentName} sur WhatsApp`}
                            className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white text-sm font-bold shadow-sm transition-colors cursor-pointer whitespace-nowrap touch-manipulation"
                          >
                            <WhatsAppIcon className="w-5 h-5 shrink-0" />
                            <span>WhatsApp Tuteur</span>
                          </a>
                          <button
                            type="button"
                            onClick={() =>
                              openModalFor('recette', 'Frais de scolarité', st.id, remaining)
                            }
                            className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#000000] text-[#FACC15] text-sm font-bold hover:bg-[#1A1A1A] cursor-pointer whitespace-nowrap touch-manipulation"
                          >
                            Encaisser
                          </button>
                        </div>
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
        <div className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 divide-y divide-[#D4AF37]/25">
          {displayedTransactions.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#CBD5E1]">
              Aucune transaction enregistrée.
            </div>
          ) : (
            displayedTransactions.map((tr) => (
              <div
                key={tr.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#FACC15]">
                      {tr.receiptNumber}
                    </span>
                    <span className="text-xs text-[#CBD5E1]">·</span>
                    <span className="text-xs text-[#CBD5E1] tabular-nums">
                      {formatDateFR(tr.date)}
                    </span>
                  </div>
                  <div className="font-semibold text-sm text-[#FFFFFF] mt-1">
                    {tr.description}
                  </div>
                  <div className="text-xs text-[#CBD5E1] mt-0.5">
                    {tr.category} · {tr.paymentMethod}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <div
                    className={`font-bold text-sm tabular-nums ${
                      tr.type === 'recette'
                        ? 'text-emerald-400'
                        : 'text-red-400'
                    }`}
                  >
                    {tr.type === 'recette' ? '+' : '-'} {formatFCFA(tr.amount)}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDownloadPDF(tr)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg bg-[#000000] text-[#FACC15] hover:bg-[#1A1A1A] text-xs font-semibold whitespace-nowrap cursor-pointer"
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
          className="fixed inset-0 z-[95] flex flex-col justify-end sm:justify-center items-center bg-[#000000]/85 backdrop-blur-sm p-0 sm:p-4 pb-20 sm:pb-4 overflow-hidden"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-xl max-h-[85vh] sm:max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#111111] border border-[#D4AF37]/50 shadow-2xl overflow-hidden">
            <div className="sticky top-0 z-20 bg-[#000000] px-4 sm:px-6 py-4 flex items-center justify-between border-b-2 border-[#D4AF37]">
              <h3 className="text-base font-bold text-[#FFFFFF]">Nouvelle opération financière</h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#CBD5E1] hover:text-[#FFFFFF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 pb-32"
              style={{ WebkitOverflowScrolling: 'touch' }}
            >
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTxType('recette');
                    setCategory('Frais de scolarité');
                  }}
                  className={`min-h-[46px] rounded-xl font-semibold text-sm border cursor-pointer ${
                    txType === 'recette'
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-[#000000] text-[#CBD5E1] border-[#D4AF37]/50'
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
                  className={`min-h-[46px] rounded-xl font-semibold text-sm border cursor-pointer ${
                    txType === 'depense'
                      ? 'bg-red-700 text-white border-red-700'
                      : 'bg-[#000000] text-[#CBD5E1] border-[#D4AF37]/50'
                  }`}
                >
                  Dépense (-)
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                  Catégorie
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  onFocus={(e) => { setTimeout(() => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300); }}
                  className="w-full min-h-[46px] px-3 rounded-xl border border-[#D4AF37]/50 text-sm bg-[#000000] text-[#FFFFFF] focus:ring-2 focus:ring-[#FACC15]"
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
                  <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                    Étudiant concerné
                  </label>
                  <select
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    onFocus={(e) => { setTimeout(() => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300); }}
                    className="w-full min-h-[46px] px-3 rounded-xl border border-[#D4AF37]/50 text-sm bg-[#000000] text-[#FFFFFF] focus:ring-2 focus:ring-[#FACC15]"
                  >
                    {scopedStudents.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.lastName} {s.firstName} ({s.matricule})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                    Montant (FCFA) *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    required
                    value={amount}
                    placeholder="Ex. 100000"
                    onChange={(e) => setAmount(sanitizeNumericString(e.target.value))}
                    onFocus={(e) => {
                      if (e.target.value === '0') setAmount('');
                      setTimeout(() => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300);
                    }}
                    className="w-full min-h-[46px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] placeholder-[#CBD5E1]/50 tabular-nums focus:ring-2 focus:ring-[#FACC15]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                    Mode de paiement
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) =>
                      setPaymentMethod(e.target.value as Transaction['paymentMethod'])
                    }
                    onFocus={(e) => { setTimeout(() => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300); }}
                    className="w-full min-h-[46px] px-3 rounded-xl border border-[#D4AF37]/50 text-sm bg-[#000000] text-[#FFFFFF] focus:ring-2 focus:ring-[#FACC15]"
                  >
                    <option value="Espèces">Espèces</option>
                    <option value="MTN MoMo">MTN MoMo</option>
                    <option value="Airtel Money">Airtel Money</option>
                    <option value="Virement bancaire">Virement bancaire</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                  Libellé / Détail
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  onFocus={(e) => { setTimeout(() => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300); }}
                  placeholder="Ex. Mois 2 scolarité"
                  className="w-full min-h-[46px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#000000] text-sm text-[#FFFFFF] focus:ring-2 focus:ring-[#FACC15]"
                />
              </div>

              {/* Sticky footer */}
              <div className="sticky bottom-0 z-20 bg-[#000000] p-4 sm:p-6 border-t border-[#D4AF37]/40 mt-4 -mx-4 sm:-mx-6 -mb-4 sm:-mb-6 pb-6">
                <button
                  type="submit"
                  className="w-full min-h-[52px] rounded-xl bg-[#FACC15] text-[#000000] font-extrabold text-base hover:bg-[#EAB308] cursor-pointer shadow-xl flex items-center justify-center gap-2"
                >
                  <span>Valider et générer le reçu</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Encaisser Inscription (Frais d'Inscription séparés des frais mensuels) */}
      {regTargetStudent && (() => {
        const clsObj = db.classes.find((c) => c.id === regTargetStudent.classId);
        const schObj = db.schools.find((s) => s.id === regTargetStudent.schoolId) ?? activeSchool;
        const fee = getStudentRegistrationFeeInfo(regTargetStudent, schObj, clsObj);
        return (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#000000]/80 backdrop-blur-sm p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#111111] border border-[#D4AF37]/50 shadow-2xl overflow-hidden">
              <div className="bg-[#000000] px-6 py-4 flex items-center justify-between border-b-2 border-[#D4AF37]">
                <div>
                  <h3 className="text-base font-bold text-[#FFFFFF]">Encaisser Frais d'Inscription</h3>
                  <p className="text-xs text-[#FACC15]">
                    {regTargetStudent.lastName.toUpperCase()} {regTargetStudent.firstName} · {clsObj?.name ?? '—'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRegTargetStudent(null)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#CBD5E1] hover:text-[#FFFFFF] cursor-pointer"
                  aria-label="Fermer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleConfirmCollectReg} className="p-6 space-y-4">
                <div className="p-3.5 rounded-xl bg-[#000000] border border-[#D4AF37]/50 grid grid-cols-3 gap-2 text-center text-xs tabular-nums">
                  <div>
                    <div className="text-[#CBD5E1]">Montant dû</div>
                    <div className="font-bold text-[#FFFFFF] mt-0.5">
                      {formatFCFA(fee.due)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#CBD5E1]">Déjà payé</div>
                    <div className="font-bold text-emerald-400 mt-0.5">
                      {formatFCFA(fee.paid)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#CBD5E1]">Reste</div>
                    <div className="font-bold text-[#FACC15] mt-0.5">
                      {formatFCFA(fee.remaining)}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                    Montant encaissé (FCFA) *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    required
                    value={regPayAmount}
                    placeholder="Ex. 5000"
                    onChange={(e) => setRegPayAmount(sanitizeNumericString(e.target.value))}
                    onFocus={(e) => { if (e.target.value === '0') setRegPayAmount(''); }}
                    className="w-full min-h-[48px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-base font-bold text-[#FFFFFF] placeholder-[#CBD5E1]/50 tabular-nums"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                      Mode de paiement
                    </label>
                    <select
                      value={regPayMethod}
                      onChange={(e) =>
                        setRegPayMethod(e.target.value as Transaction['paymentMethod'])
                      }
                      className="w-full min-h-[46px] px-3 rounded-xl border border-[#D4AF37]/50 text-sm bg-[#111111] text-[#FFFFFF]"
                    >
                      <option value="Espèces">Espèces</option>
                      <option value="MTN MoMo">MTN MoMo</option>
                      <option value="Airtel Money">Airtel Money</option>
                      <option value="Virement bancaire">Virement bancaire</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">
                      Date
                    </label>
                    <input
                      type="date"
                      required
                      value={regPayDate}
                      onChange={(e) => setRegPayDate(e.target.value)}
                      className="w-full min-h-[46px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
                    />
                  </div>
                </div>

                <p className="text-xs text-[#CBD5E1]">
                  {Number(regPayAmount) >= fee.remaining
                    ? "Le total sera soldé : le statut passera à « Inscription Validée » et l'élève deviendra « Actif »."
                    : "Paiement partiel : l'élève restera « En attente » jusqu'au solde complet."}
                </p>

                <button
                  type="submit"
                  className="w-full min-h-[50px] rounded-xl bg-[#000000] text-[#FACC15] font-bold text-sm hover:bg-[#1A1A1A] cursor-pointer"
                >
                  Encaisser &amp; Générer Reçu d'Inscription
                </button>
              </form>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

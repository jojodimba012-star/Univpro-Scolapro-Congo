import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type {
  AttendanceRecord,
  AuthSession,
  BehaviorNote,
  DetentionRecord,
  GradeEntry,
  HomeworkItem,
  InfirmaryRecord,
  MobileMoneyProvider,
  PaymentRecord,
  PlanCycle,
  RepairItem,
  School,
  ScolaProState,
  Student,
  TeacherEvaluation,
  TeacherSupply,
  UserRole,
} from './types';
import {
  computeSiblingDiscount,
  findDuplicateStudent,
  loadState,
  resetState,
  saveState,
} from './utils/storage';
import { localDateISO } from './data/seedData';
import { PublicLanding } from './components/PublicLanding';
import { WorkspaceApp } from './components/WorkspaceApp';

export function App() {
  const [state, setState] = useState<ScolaProState>(() => loadState());
  const [activeRole, setActiveRole] = useState<UserRole | null>(null);
  const [activeSession, setActiveSession] = useState<AuthSession | undefined>(undefined);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3600);
  }, []);

  const enqueueIfOffline = (prev: ScolaProState, action: string) => {
    if (!prev.offlineMode) return prev.offlineQueue;
    return [
      { id: `oq-${Date.now()}`, action, createdAt: new Date().toLocaleTimeString('fr-FR') },
      ...prev.offlineQueue,
    ];
  };

  const activeSchool =
    state.schools.find((s) => s.id === state.activeSchoolId) || state.schools[0];

  const handleActivatePlan = (schoolId: string, cycle: PlanCycle) => {
    const days = cycle === 'annuel' ? 365 : cycle === 'trimestriel' ? 90 : 30;
    const start = localDateISO(0);
    const end = localDateISO(days);
    setState((prev) => ({
      ...prev,
      schools: prev.schools.map((s) =>
        s.id === schoolId
          ? { ...s, planCycle: cycle, status: 'Actif', subscriptionStart: start, subscriptionEnd: end }
          : s
      ),
      offlineQueue: enqueueIfOffline(prev, `Activation abonnement ${cycle}`),
    }));
    const msg =
      cycle === 'annuel'
        ? 'Abonnement annuel activé pour 1 an'
        : cycle === 'trimestriel'
        ? 'Abonnement trimestriel activé pour 3 mois'
        : 'Abonnement mensuel activé pour 1 mois';
    showToast(msg);
  };

  const handleToggleBlockSchool = (schoolId: string) => {
    const target = state.schools.find((s) => s.id === schoolId);
    if (!target) return;
    const isBlocked = target.status === 'Bloqué';
    const nextStatus = isBlocked ? 'Actif' : 'Bloqué';
    setState((prev) => ({
      ...prev,
      schools: prev.schools.map((s) =>
        s.id === schoolId ? { ...s, status: nextStatus } : s
      ),
    }));
    showToast(
      isBlocked
        ? `${target.name} débloqué — accès rétabli.`
        : `${target.name} bloqué pour défaut de paiement.`
    );
  };

  const handleChangeSuperAdminPassword = (oldPwd: string, newPwd: string): boolean => {
    if (oldPwd !== state.superAdminPassword) return false;
    setState((prev) => ({ ...prev, superAdminPassword: newPwd }));
    return true;
  };

  const handleResetSuperAdminPassword = (email: string, newPassword: string) => {
    setState((prev) => ({
      ...prev,
      superAdminRecoveryEmail: email,
      superAdminPassword: newPassword,
    }));
  };

  const handleAddSchool = (schoolData: Omit<School, 'id'>) => {
    const newSch: School = { ...schoolData, id: `sch-${Date.now()}` };
    setState((prev) => ({
      ...prev,
      schools: [newSch, ...prev.schools],
      offlineQueue: enqueueIfOffline(prev, `Ajout établissement ${newSch.name}`),
    }));
    showToast(`Établissement « ${newSch.name} » ajouté.`);
  };

  const handleAddStudent = (studentData: Omit<Student, 'id' | 'matricule'>) => {
    const seq = String(state.students.length + 1).padStart(3, '0');
    const newStu: Student = {
      ...studentData,
      id: `s-${Date.now()}`,
      matricule: `ELG-2026-${seq}`,
    };
    setState((prev) => ({
      ...prev,
      students: [newStu, ...prev.students],
      offlineQueue: enqueueIfOffline(prev, `Inscription ${newStu.firstName}`),
    }));
    showToast(`${newStu.firstName} ${newStu.lastName} inscrit (${newStu.matricule}).`);
  };

  const handleDeleteStudent = (studentId: string) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== studentId),
    }));
    showToast('Dossier supprimé.');
  };

  const handleUpdateStudent = (studentId: string, patch: Partial<Student>) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === studentId ? { ...s, ...patch } : s)),
    }));
  };

  const handleTransferStudent = (studentId: string, targetSchoolId: string, reason: string) => {
    const targetSchool = state.schools.find((s) => s.id === targetSchoolId);
    const fromSchool = state.schools.find((s) => s.id === state.activeSchoolId) || activeSchool;
    if (!targetSchool) return;
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId
          ? {
              ...s,
              schoolId: targetSchool.id,
              status: 'Transféré',
              transferLog: [
                {
                  date: localDateISO(0),
                  fromSchool: fromSchool.name,
                  fromCity: fromSchool.city,
                  toSchool: targetSchool.name,
                  toCity: targetSchool.city,
                  reason,
                },
                ...(s.transferLog || []),
              ],
            }
          : s
      ),
    }));
    showToast(`Transfert vers ${targetSchool.name} (${targetSchool.city}) effectué !`);
  };

  const handleAddGrade = (entry: Omit<GradeEntry, 'id'>) => {
    setState((prev) => ({
      ...prev,
      grades: [{ ...entry, id: `g-${Date.now()}` }, ...prev.grades],
      offlineQueue: enqueueIfOffline(prev, `Note ${entry.subject} ${entry.score}/20`),
    }));
  };

  const handleAddAttendance = (entry: Omit<AttendanceRecord, 'id'>) => {
    setState((prev) => ({
      ...prev,
      attendance: [{ ...entry, id: `att-${Date.now()}` }, ...prev.attendance],
      offlineQueue: enqueueIfOffline(prev, `Présence ${entry.type}`),
    }));
  };

  const handleAddHomework = (item: Omit<HomeworkItem, 'id'>) => {
    setState((prev) => ({
      ...prev,
      homework: [{ ...item, id: `hw-${Date.now()}` }, ...prev.homework],
    }));
  };

  const handleToggleHomeworkCheck = (homeworkId: string, studentId: string) => {
    setState((prev) => ({
      ...prev,
      homework: prev.homework.map((hw) =>
        hw.id === homeworkId
          ? { ...hw, studentChecks: { ...hw.studentChecks, [studentId]: !hw.studentChecks[studentId] } }
          : hw
      ),
    }));
  };

  const handleAddBehavior = (entry: Omit<BehaviorNote, 'id'>) => {
    setState((prev) => ({ ...prev, behaviorNotes: [{ ...entry, id: `bn-${Date.now()}` }, ...prev.behaviorNotes] }));
  };

  const handleAddInfirmary = (entry: Omit<InfirmaryRecord, 'id'>) => {
    setState((prev) => ({ ...prev, infirmary: [{ ...entry, id: `inf-${Date.now()}` }, ...prev.infirmary] }));
  };

  const handleAddDetention = (entry: Omit<DetentionRecord, 'id'>) => {
    setState((prev) => ({ ...prev, detentions: [{ ...entry, id: `det-${Date.now()}` }, ...prev.detentions] }));
  };

  const handleMarkPaymentPaid = (
    paymentId: string,
    method: MobileMoneyProvider,
    reference: string
  ): PaymentRecord | undefined => {
    const existing = state.payments.find((p) => p.id === paymentId);
    if (!existing) return undefined;
    const updated: PaymentRecord = {
      ...existing,
      status: 'paye',
      paidAmount: existing.amount,
      method,
      reference,
      paidAt: localDateISO(0),
    };
    setState((prev) => ({
      ...prev,
      payments: prev.payments.map((p) => (p.id === paymentId ? updated : p)),
      offlineQueue: enqueueIfOffline(prev, `Paiement ${method} (${reference})`),
    }));
    return updated;
  };

  const handleAddExtraPayment = (
    studentId: string,
    category: 'cantine' | 'bus' | 'scolarite',
    label: string,
    baseAmount: number
  ) => {
    const stu = state.students.find((s) => s.id === studentId);
    if (!stu) return;
    const disc = category === 'scolarite' ? computeSiblingDiscount(stu, state.students) : { percent: 0 };
    const finalAmount = Math.round(baseAmount * (1 - disc.percent / 100));
    const newPay: PaymentRecord = {
      id: `pay-${Date.now()}`,
      receiptNo: `REC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`,
      studentId: stu.id,
      schoolId: stu.schoolId,
      monthLabel: label,
      category,
      baseAmount,
      discountPercent: disc.percent,
      discountReason: disc.reason,
      amount: finalAmount,
      paidAmount: 0,
      status: 'en_retard',
      method: 'Airtel Money',
      dueDate: localDateISO(5),
    };
    setState((prev) => ({ ...prev, payments: [newPay, ...prev.payments] }));
  };

  const handleUpdateTeacherAdvance = (teacherId: string, advance: number) => {
    setState((prev) => ({
      ...prev,
      teachers: prev.teachers.map((t) => (t.id === teacherId ? { ...t, salaryAdvance: advance } : t)),
    }));
  };

  const handleSendMessage = (
    text: string,
    senderRole: 'parent' | 'enseignant',
    meta?: { threadKey?: string; studentId?: string; senderName?: string }
  ) => {
    setState((prev) => ({
      ...prev,
      chatMessages: [
        ...prev.chatMessages,
        {
          id: `msg-${Date.now()}`,
          threadKey: meta?.threadKey || 'fam-moukala__t-paul',
          studentId: meta?.studentId || 's-kevin',
          senderRole,
          senderName:
            meta?.senderName ||
            (senderRole === 'parent' ? 'M. Roger Moukala' : 'M. Paul Ngoma'),
          text,
          sentAt: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
          read: true,
        },
      ],
    }));
  };

  const handleSubmitOnlineRegistration = (data: {
    studentFirstName: string;
    studentLastName: string;
    birthDate: string;
    desiredClass: string;
    parentName: string;
    parentPhone: string;
    previousSchool: string;
    canteen: boolean;
    bus: boolean;
  }) => {
    const dup = findDuplicateStudent(
      data.studentFirstName,
      data.studentLastName,
      state.students,
      (sid) => state.schools.find((x) => x.id === sid)?.name || ''
    );
    const duplicateWarning = dup
      ? `Attention, élève déjà inscrit à ${state.schools.find((x) => x.id === dup.schoolId)?.name || activeSchool.name} (${dup.matricule})`
      : undefined;

    setState((prev) => ({
      ...prev,
      onlineRegistrations: [
        {
          id: `reg-${Date.now()}`,
          submittedAt: localDateISO(0),
          ...data,
          status: 'En attente',
          duplicateWarning,
          offlineCreated: prev.offlineMode,
        },
        ...prev.onlineRegistrations,
      ],
    }));
    showToast(duplicateWarning ? duplicateWarning : 'Inscription en ligne envoyée.');
    return { duplicateWarning };
  };

  const handleApproveRegistration = (regId: string) => {
    const reg = state.onlineRegistrations.find((r) => r.id === regId);
    if (!reg) return;
    const cls = state.classes.find((c) => c.name === reg.desiredClass) || state.classes[0];
    setState((prev) => ({
      ...prev,
      onlineRegistrations: prev.onlineRegistrations.map((r) =>
        r.id === regId ? { ...r, status: 'Validée' } : r
      ),
      students: [
        {
          id: `s-${Date.now()}`,
          matricule: `ELG-2026-${String(prev.students.length + 1).padStart(3, '0')}`,
          schoolId: prev.activeSchoolId,
          firstName: reg.studentFirstName,
          lastName: reg.studentLastName,
          gender: 'F',
          birthDate: reg.birthDate,
          birthPlace: 'Brazzaville',
          photoUrl: '',
          classId: cls.id,
          className: cls.name,
          parentName: reg.parentName,
          parentPhone: reg.parentPhone,
          parentEmail: '',
          address: activeSchool.city,
          scholarship: false,
          preRegisteredNextYear: false,
          canteenSubscribed: reg.canteen,
          busSubscribed: reg.bus,
          tuitionStatus: 'partiel',
          medical: { bloodGroup: 'O+', allergies: 'À préciser', chronicIllness: 'Aucune', emergencyContactName: reg.parentName, emergencyPhone: reg.parentPhone, notes: 'Inscription en ligne.' },
          history: [{ year: '2026', className: cls.name, average: 12.0, rank: '—', decision: 'Inscrit' }],
          status: 'Actif',
          enrolledAt: localDateISO(0),
        },
        ...prev.students,
      ],
    }));
    showToast(`${reg.studentFirstName} validé(e) !`);
  };

  const handleAddRepair = (item: Omit<RepairItem, 'id'>) => {
    setState((prev) => ({ ...prev, repairs: [{ ...item, id: `rep-${Date.now()}` }, ...prev.repairs] }));
  };

  const handleCycleRepairStatus = (repairId: string) => {
    const nextMap: Record<RepairItem['status'], RepairItem['status']> = {
      'À faire': 'En cours',
      'En cours': 'Réparé',
      Réparé: 'À faire',
    };
    setState((prev) => ({
      ...prev,
      repairs: prev.repairs.map((r) => (r.id === repairId ? { ...r, status: nextMap[r.status] } : r)),
    }));
  };

  const handleToggleTeacherLeave = (teacherId: string) => {
    setState((prev) => ({
      ...prev,
      teachers: prev.teachers.map((t) =>
        t.id === teacherId
          ? { ...t, isOnLeaveToday: !t.isOnLeaveToday, replacementName: !t.isOnLeaveToday ? 'Mme Nadège Okemba' : undefined }
          : t
      ),
    }));
    showToast('Statut enseignant mis à jour.');
  };

  const handleVoteTeacher = (teacherId: string) => {
    const prevVote = state.votedTeacherIds['parent-moukala'];
    if (prevVote === teacherId) {
      showToast('Vote déjà enregistré pour ce professeur.');
      return;
    }
    setState((prev) => ({
      ...prev,
      votedTeacherIds: { ...prev.votedTeacherIds, 'parent-moukala': teacherId },
      teachers: prev.teachers.map((t) => {
        if (t.id === teacherId) return { ...t, votesCount: t.votesCount + 1 };
        if (t.id === prevVote) return { ...t, votesCount: Math.max(0, t.votesCount - 1) };
        return t;
      }),
    }));
    showToast('Vote enregistré !');
  };

  const handleAddEvaluation = (teacherId: string, evalData: Omit<TeacherEvaluation, 'id'>) => {
    setState((prev) => ({
      ...prev,
      teachers: prev.teachers.map((t) =>
        t.id === teacherId
          ? { ...t, evaluations: [...t.evaluations, { ...evalData, id: `ev-${Date.now()}` }] }
          : t
      ),
    }));
  };

  const handleAddTeacherSupply = (supply: Omit<TeacherSupply, 'id'>) => {
    setState((prev) => ({ ...prev, teacherSupplies: [{ ...supply, id: `ts-${Date.now()}` }, ...prev.teacherSupplies] }));
  };

  const handleSyncOfflineQueue = () => {
    const now = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    setState((prev) => ({ ...prev, offlineMode: false, offlineQueue: [], lastSyncedAt: now }));
    showToast(`Synchronisation terminée (${now}).`);
  };

  return (
    <>
      {!activeRole ? (
        <PublicLanding
          school={activeSchool}
          schools={state.schools}
          classes={state.classes}
          students={state.students}
          superAdminPassword={state.superAdminPassword}
          onEnterRole={(role, schoolId, customSession) => {
            if (schoolId) setState((prev) => ({ ...prev, activeSchoolId: schoolId }));
            setActiveSession(customSession);
            setActiveRole(role);
          }}
          onResetSuperAdminPassword={handleResetSuperAdminPassword}
          onSubmitOnlineRegistration={handleSubmitOnlineRegistration}
          onToast={showToast}
        />
      ) : (
        <WorkspaceApp
          role={activeRole}
          session={activeSession}
          state={state}
          onChangeRole={(role) => setActiveRole(role)}
          onBackHome={() => {
            setActiveRole(null);
            setActiveSession(undefined);
          }}
          onResetDemo={() => {
            setState(resetState());
            showToast('Données UnivPro ScolaPro réinitialisées.');
          }}
          onToggleOffline={() =>
            setState((prev) => {
              const next = !prev.offlineMode;
              showToast(next ? 'Mode hors-connexion activé.' : 'Connexion rétablie.');
              return { ...prev, offlineMode: next };
            })
          }
          onSyncOfflineQueue={handleSyncOfflineQueue}
          onChangeSuperAdminPassword={handleChangeSuperAdminPassword}
          onActivatePlan={handleActivatePlan}
          onToggleBlockSchool={handleToggleBlockSchool}
          onAddSchool={handleAddSchool}
          onSelectActiveSchool={(schoolId) => {
            setState((prev) => ({ ...prev, activeSchoolId: schoolId }));
            showToast('Établissement actif sélectionné.');
          }}
          onAddStudent={handleAddStudent}
          onDeleteStudent={handleDeleteStudent}
          onUpdateStudent={handleUpdateStudent}
          onTransferStudent={handleTransferStudent}
          onAddGrade={handleAddGrade}
          onAddAttendance={handleAddAttendance}
          onAddHomework={handleAddHomework}
          onToggleHomeworkCheck={handleToggleHomeworkCheck}
          onAddBehavior={handleAddBehavior}
          onAddInfirmary={handleAddInfirmary}
          onAddDetention={handleAddDetention}
          onMarkPaymentPaid={handleMarkPaymentPaid}
          onAddExtraPayment={handleAddExtraPayment}
          onUpdateTeacherAdvance={handleUpdateTeacherAdvance}
          onSendMessage={handleSendMessage}
          onApproveRegistration={handleApproveRegistration}
          onAddRepair={handleAddRepair}
          onCycleRepairStatus={handleCycleRepairStatus}
          onToggleTeacherLeave={handleToggleTeacherLeave}
          onVoteTeacher={handleVoteTeacher}
          onAddEvaluation={handleAddEvaluation}
          onAddTeacherSupply={handleAddTeacherSupply}
          onToast={showToast}
        />
      )}

      {toast && (
        <div className="no-print fixed bottom-24 left-1/2 z-[100] flex max-w-[92vw] -translate-x-1/2 items-center gap-2.5 rounded-xl border border-[#F5C518]/50 bg-[#081226] px-4 py-3 text-[15px] leading-snug font-bold text-[#F5C518] shadow-2xl lg:bottom-6">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </>
  );
}

export default App;

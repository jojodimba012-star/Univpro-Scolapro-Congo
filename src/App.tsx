/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useEffect, useState} from 'react';
import {ContactModal} from './components/ContactModal';
import {LoginModal} from './components/LoginModal';
import {OfflineBanner} from './components/OfflineBanner';
import {OnlineRegistrationModal} from './components/OnlineRegistrationModal';
import {PublicPortal} from './components/PublicPortal';
import {WorkspaceShell} from './components/WorkspaceShell';
import {useThemeMode} from './hooks/useThemeMode';
import type {
  AppDatabase,
  AttendanceRecord,
  ContactRequest,
  DashboardTab,
  GradeEntry,
  OnlineApplication,
  ScheduleSlot,
  School,
  SchoolClass,
  SchoolSubscription,
  Student,
  Subject,
  Teacher,
  Transaction,
  UserAccount,
  UserRole,
} from './types';
import {
  loadDatabase,
  loadSessionUserId,
  saveDatabase,
  saveSessionUserId,
} from './utils/storage';

export default function App() {
  const [db, setDb] = useState<AppDatabase>(() => loadDatabase());
  const [currentUserId, setCurrentUserId] = useState<string | null>(() =>
    loadSessionUserId()
  );
  const [viewMode, setViewMode] = useState<'public' | 'workspace'>(() =>
    loadSessionUserId() ? 'workspace' : 'public'
  );

  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [loginDefaultSchool, setLoginDefaultSchool] = useState<string>('isbft');
  const [loginDefaultRole, setLoginDefaultRole] = useState<UserRole>('recteur');
  const [workspaceInitialTab, setWorkspaceInitialTab] = useState<DashboardTab>('dashboard');
  const [isRegistrationOpen, setIsRegistrationOpen] = useState(false);
  const [registrationSchoolId, setRegistrationSchoolId] = useState<string>('isbft');
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [contactOfferSummary, setContactOfferSummary] = useState<string | undefined>(undefined);
  const {themeMode, isDark, setThemeMode, toggleLightDark} = useThemeMode();

  useEffect(() => {
    saveDatabase(db);
  }, [db]);

  const currentUser: UserAccount | undefined = db.users.find(
    (u) => u.id === currentUserId
  );

  const handleLoginSuccess = (user: UserAccount) => {
    setCurrentUserId(user.id);
    saveSessionUserId(user.id);
    setIsLoginOpen(false);
    setWorkspaceInitialTab(user.role === 'super_admin' ? 'subscriptions' : 'dashboard');
    setViewMode('workspace');
  };

  const handleLogout = () => {
    setCurrentUserId(null);
    saveSessionUserId(null);
    setWorkspaceInitialTab('dashboard');
    setViewMode('public');
  };

  const handleSaveStudent = (student: Student) => {
    setDb((prev) => {
      const exists = prev.students.some((s) => s.id === student.id);
      const students = exists
        ? prev.students.map((s) => (s.id === student.id ? student : s))
        : [student, ...prev.students];
      return {...prev, students};
    });
  };

  const handleDeleteStudent = (studentId: string) => {
    setDb((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== studentId),
    }));
  };

  const handleSaveTeacher = (teacher: Teacher) => {
    setDb((prev) => ({
      ...prev,
      teachers: [teacher, ...prev.teachers],
    }));
  };

  const handleDeleteTeacher = (teacherId: string) => {
    setDb((prev) => ({
      ...prev,
      teachers: prev.teachers.filter((t) => t.id !== teacherId),
    }));
  };

  const handleToggleSalaryPaid = (teacher: Teacher) => {
    const nextPaid = !teacher.salaryPaidThisMonth;
    setDb((prev) => {
      const teachers = prev.teachers.map((t) =>
        t.id === teacher.id ? {...t, salaryPaidThisMonth: nextPaid} : t
      );
      if (nextPaid) {
        const school = prev.schools.find((s) => s.id === teacher.schoolId);
        const salaryTx: Transaction = {
          id: `tr-sal-${Date.now()}`,
          schoolId: teacher.schoolId,
          type: 'depense',
          category: 'Salaires',
          description: `Salaire mensuel — ${teacher.fullName}`,
          amount: teacher.monthlySalary,
          date: new Date().toISOString().slice(0, 10),
          paymentMethod: 'Virement bancaire',
          receiptNumber: `SAL-${school?.logoText ?? 'UP'}-${String(
            prev.transactions.length + 101
          )}`,
        };
        return {...prev, teachers, transactions: [salaryTx, ...prev.transactions]};
      }
      return {...prev, teachers};
    });
  };

  const handleSaveClass = (cls: SchoolClass) => {
    setDb((prev) => ({...prev, classes: [...prev.classes, cls]}));
  };

  const handleDeleteClass = (classId: string) => {
    setDb((prev) => ({
      ...prev,
      classes: prev.classes.filter((c) => c.id !== classId),
    }));
  };

  const handleSaveSubject = (sub: Subject) => {
    setDb((prev) => ({...prev, subjects: [...prev.subjects, sub]}));
  };

  const handleDeleteSubject = (subjectId: string) => {
    setDb((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((s) => s.id !== subjectId),
    }));
  };

  const handleAddTransaction = (tx: Transaction) => {
    setDb((prev) => {
      let students = prev.students;
      if (tx.type === 'recette' && tx.studentId) {
        students = prev.students.map((st) =>
          st.id === tx.studentId
            ? {...st, totalFeePaid: st.totalFeePaid + tx.amount}
            : st
        );
      }
      return {
        ...prev,
        students,
        transactions: [tx, ...prev.transactions],
      };
    });
  };

  const handleSaveGrade = (entry: GradeEntry) => {
    setDb((prev) => {
      const idx = prev.grades.findIndex(
        (g) =>
          g.studentId === entry.studentId &&
          g.subjectId === entry.subjectId &&
          g.term === entry.term
      );
      const grades =
        idx >= 0
          ? prev.grades.map((g, i) => (i === idx ? entry : g))
          : [...prev.grades, entry];
      return {...prev, grades};
    });
  };

  const handleSaveSlot = (slot: ScheduleSlot) => {
    setDb((prev) => ({
      ...prev,
      scheduleSlots: [...prev.scheduleSlots, slot],
    }));
  };

  const handleDeleteSlot = (slotId: string) => {
    setDb((prev) => ({
      ...prev,
      scheduleSlots: prev.scheduleSlots.filter((s) => s.id !== slotId),
    }));
  };

  const handleSetAttendance = (record: AttendanceRecord) => {
    setDb((prev) => {
      const idx = prev.attendance.findIndex(
        (a) => a.studentId === record.studentId && a.date === record.date
      );
      const attendance =
        idx >= 0
          ? prev.attendance.map((a, i) => (i === idx ? record : a))
          : [record, ...prev.attendance];
      return {...prev, attendance};
    });
  };

  const buildValidatedStudentEntries = (
    prev: AppDatabase,
    app: OnlineApplication
  ): {newStudent: Student; newUser: UserAccount; feeTx?: Transaction} => {
    const school = prev.schools.find((s) => s.id === app.schoolId);
    const cls = prev.classes.find((c) => c.id === app.desiredClassId);
    const matricule = `${school?.logoText ?? 'UP'}-2026-${String(
      prev.students.length + 1
    ).padStart(3, '0')}`;
    const newStudentId = `st-${Date.now()}`;
    const paidAmount = Math.max(0, Number(app.registrationFeePaid) || 0);
    const dueAmount = Number(app.tuitionFee ?? cls?.annualFee ?? 200000);

    const newStudent: Student = {
      id: newStudentId,
      schoolId: app.schoolId,
      matricule,
      firstName: app.firstName,
      lastName: app.lastName,
      gender: app.gender,
      birthDate: app.birthDate,
      classId: app.desiredClassId,
      filiere: app.filiere,
      academicYear: app.academicYear ?? '2026 - 2027',
      photo: app.photo,
      parentName: app.parentName,
      parentPhone: app.parentPhone,
      totalFeeDue: dueAmount,
      totalFeePaid: paidAmount,
      enrollmentDate: new Date().toISOString().slice(0, 10),
      status: 'Actif',
      registrationStatus: 'Validée',
    };

    const newUser: UserAccount = {
      id: `u-etu-${Date.now()}`,
      schoolId: app.schoolId,
      role: 'etudiant',
      fullName: `${app.firstName} ${app.lastName}`,
      identifier: matricule,
      password: 'etudiant2026',
      linkedStudentId: newStudentId,
    };

    let feeTx: Transaction | undefined;
    if (paidAmount > 0) {
      const normalizedMethod: Transaction['paymentMethod'] =
        app.paymentMethod === 'Virement'
          ? 'Virement bancaire'
          : app.paymentMethod === 'Mobile Money'
          ? 'Mobile Money'
          : 'Espèces';

      feeTx = {
        id: `tr-insc-${Date.now()}`,
        schoolId: app.schoolId,
        type: 'recette',
        category: "Frais d'inscription",
        description: `Frais d'inscription — ${app.lastName.toUpperCase()} ${app.firstName} (${cls?.name ?? ''})`,
        amount: paidAmount,
        date: new Date().toISOString().slice(0, 10),
        studentId: newStudentId,
        paymentMethod: normalizedMethod,
        receiptNumber: `REC-${school?.logoText ?? 'UP'}-2026-${String(
          prev.transactions.length + 101
        )}`,
      };
    }

    return {newStudent, newUser, feeTx};
  };

  const handleSubmitApplication = (
    app: OnlineApplication,
    validateImmediately: boolean
  ) => {
    setDb((prev) => {
      if (!validateImmediately) {
        return {
          ...prev,
          applications: [app, ...prev.applications],
        };
      }
      const validatedApp: OnlineApplication = {...app, status: 'Validée'};
      const {newStudent, newUser, feeTx} = buildValidatedStudentEntries(prev, validatedApp);
      return {
        ...prev,
        applications: [validatedApp, ...prev.applications],
        students: [newStudent, ...prev.students],
        users: [...prev.users, newUser],
        transactions: feeTx ? [feeTx, ...prev.transactions] : prev.transactions,
      };
    });
  };

  const handleApproveApplication = (app: OnlineApplication) => {
    setDb((prev) => {
      const {newStudent, newUser, feeTx} = buildValidatedStudentEntries(prev, app);
      return {
        ...prev,
        applications: prev.applications.map((a) =>
          a.id === app.id ? {...a, status: 'Validée'} : a
        ),
        students: [newStudent, ...prev.students],
        users: [...prev.users, newUser],
        transactions: feeTx ? [feeTx, ...prev.transactions] : prev.transactions,
      };
    });
  };

  const handleSubmitContact = (req: ContactRequest) => {
    setDb((prev) => ({
      ...prev,
      contactRequests: [req, ...(prev.contactRequests ?? [])],
    }));
  };

  const handleRejectApplication = (appId: string) => {
    setDb((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.id === appId ? {...a, status: 'Refusée'} : a
      ),
    }));
  };

  const handleSaveSchool = (school: School) => {
    setDb((prev) => ({
      ...prev,
      schools: prev.schools.map((s) => (s.id === school.id ? school : s)),
    }));
  };

  const handleToggleContactStatus = (contactId: string) => {
    setDb((prev) => ({
      ...prev,
      contactRequests: (prev.contactRequests ?? []).map((c) =>
        c.id === contactId
          ? {...c, status: c.status === 'Contacté' ? 'Nouvelle' : 'Contacté'}
          : c
      ),
    }));
  };

  const handleUpdateSubscription = (sub: SchoolSubscription) => {
    setDb((prev) => ({
      ...prev,
      subscriptions: (prev.subscriptions ?? []).map((s) =>
        s.id === sub.id ? sub : s
      ),
    }));
  };

  const handleAddSubscription = (sub: SchoolSubscription) => {
    setDb((prev) => ({
      ...prev,
      subscriptions: [sub, ...(prev.subscriptions ?? [])],
    }));
  };

  const handleCreateStaffAccount = (user: UserAccount, newTeacher?: Teacher) => {
    setDb((prev) => ({
      ...prev,
      users: [...prev.users, user],
      teachers: newTeacher ? [newTeacher, ...prev.teachers] : prev.teachers,
    }));
  };

  return (
    <>
      <OfflineBanner />

      {viewMode === 'workspace' && currentUser ? (
        <WorkspaceShell
          db={db}
          currentUser={currentUser}
          themeMode={themeMode}
          isDark={isDark}
          onSetThemeMode={setThemeMode}
          onToggleLightDark={toggleLightDark}
          onLogout={handleLogout}
          onViewPublicSite={() => setViewMode('public')}
          onOpenNewApplication={() => {
            if (!['super_admin', 'recteur', 'secretaire'].includes(currentUser.role)) {
              return;
            }
            setRegistrationSchoolId(
              currentUser.schoolId === 'all' ? 'isbft' : currentUser.schoolId
            );
            setIsRegistrationOpen(true);
          }}
          onSaveStudent={handleSaveStudent}
          onDeleteStudent={handleDeleteStudent}
          onSaveTeacher={handleSaveTeacher}
          onDeleteTeacher={handleDeleteTeacher}
          onToggleSalaryPaid={handleToggleSalaryPaid}
          onSaveClass={handleSaveClass}
          onDeleteClass={handleDeleteClass}
          onSaveSubject={handleSaveSubject}
          onDeleteSubject={handleDeleteSubject}
          onAddTransaction={handleAddTransaction}
          onSaveGrade={handleSaveGrade}
          onSaveSlot={handleSaveSlot}
          onDeleteSlot={handleDeleteSlot}
          onSetAttendance={handleSetAttendance}
          onApproveApplication={handleApproveApplication}
          onRejectApplication={handleRejectApplication}
          onSaveSchool={handleSaveSchool}
          onToggleContactStatus={handleToggleContactStatus}
          onUpdateSubscription={handleUpdateSubscription}
          onAddSubscription={handleAddSubscription}
          onCreateStaffAccount={handleCreateStaffAccount}
          initialTab={workspaceInitialTab}
        />
      ) : (
        <>
          {currentUser && (
            <div className="bg-[#061021] text-white px-4 py-2 text-xs flex items-center justify-between border-b border-[#D4AF37]/40">
              <span>
                Session active : <strong className="text-[#D4AF37]">{currentUser.fullName}</strong>
              </span>
              <button
                type="button"
                onClick={() => setViewMode('workspace')}
                className="px-3 py-1 rounded-lg bg-[#D4AF37] text-[#0A1931] font-bold cursor-pointer"
              >
                Retour au tableau de bord
              </button>
            </div>
          )}

          <PublicPortal
            db={db}
            isDark={isDark}
            onToggleLightDark={toggleLightDark}
            onOpenLogin={(schoolId) => {
              if (currentUser) {
                setWorkspaceInitialTab(
                  currentUser.role === 'super_admin' ? 'subscriptions' : 'dashboard'
                );
                setViewMode('workspace');
              } else {
                setLoginDefaultRole('recteur');
                setLoginDefaultSchool(schoolId ?? 'isbft');
                setIsLoginOpen(true);
              }
            }}
            onOpenCeoLogin={() => {
              if (currentUser && currentUser.role === 'super_admin') {
                setWorkspaceInitialTab('subscriptions');
                setViewMode('workspace');
              } else {
                setLoginDefaultRole('super_admin');
                setLoginDefaultSchool('all');
                setIsLoginOpen(true);
              }
            }}
            onOpenContact={(offerSummary) => {
              setContactOfferSummary(offerSummary);
              setIsContactOpen(true);
            }}
          />
        </>
      )}

      <LoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        schools={db.schools}
        users={db.users}
        defaultSchoolId={loginDefaultSchool}
        defaultRole={loginDefaultRole}
        onLoginSuccess={handleLoginSuccess}
      />

      <ContactModal
        isOpen={isContactOpen}
        onClose={() => setIsContactOpen(false)}
        prefilledOffer={contactOfferSummary}
        onSubmitContact={handleSubmitContact}
      />

      {currentUser && ['super_admin', 'recteur', 'secretaire'].includes(currentUser.role) && (
        <OnlineRegistrationModal
          isOpen={isRegistrationOpen}
          onClose={() => setIsRegistrationOpen(false)}
          schools={db.schools}
          classes={db.classes}
          defaultSchoolId={registrationSchoolId}
          userRole={currentUser.role}
          onSubmitApplication={handleSubmitApplication}
        />
      )}
    </>
  );
}

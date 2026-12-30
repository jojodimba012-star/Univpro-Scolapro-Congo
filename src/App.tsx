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
import {useFontSize} from './hooks/useFontSize';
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
  PRESCHOOL_CLASSES,
  PRESCHOOL_SUBJECTS,
  getEffectiveRegistrationFee,
  getSubscriptionAccessInfo,
  isPreschoolSchool,
  loadDatabase,
  loadSessionUserId,
  saveDatabase,
  saveSessionUserId,
} from './utils/storage';

const FlagWatermark: React.FC = () => (
  <div className="flag-watermark" aria-hidden="true"></div>
);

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
  const [customEstablishmentName, setCustomEstablishmentName] = useState<string>(() => {
    try {
      return localStorage.getItem('univpro_custom_establishment') ?? '';
    } catch {
      return '';
    }
  });
  const [customEstablishments, setCustomEstablishments] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('univpro_custom_establishments');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
  const {themeMode, isDark, setThemeMode, toggleLightDark} = useThemeMode();
  const {fontSize, setFontSize} = useFontSize(currentUserId);

  useEffect(() => {
    saveDatabase(db);
  }, [db]);

  const currentUser: UserAccount | undefined = db.users.find(
    (u) => u.id === currentUserId
  );

  const currentUserSub =
    currentUser && currentUser.role !== 'super_admin'
      ? (db.subscriptions ?? []).find((s) => s.schoolId === currentUser.schoolId)
      : undefined;
  const isSchoolReadOnly =
    Boolean(currentUser) &&
    currentUser?.role !== 'super_admin' &&
    getSubscriptionAccessInfo(currentUserSub).isBlockedReadOnly;

  const handleLoginSuccess = (user: UserAccount, typedEstablishment?: string) => {
    const cleanEst = typedEstablishment?.trim() ?? '';
    setCustomEstablishmentName(cleanEst);
    try {
      if (cleanEst) {
        localStorage.setItem('univpro_custom_establishment', cleanEst);
      } else {
        localStorage.removeItem('univpro_custom_establishment');
      }
    } catch {
      // ignore storage errors
    }

    if (cleanEst) {
      const existsInSchools = db.schools.some(
        (s) =>
          s.name.toLowerCase() === cleanEst.toLowerCase() ||
          s.shortName.toLowerCase() === cleanEst.toLowerCase()
      );
      if (!existsInSchools) {
        setCustomEstablishments((prev) => {
          if (prev.some((p) => p.toLowerCase() === cleanEst.toLowerCase())) return prev;
          const next = [cleanEst, ...prev].slice(0, 12);
          try {
            localStorage.setItem('univpro_custom_establishments', JSON.stringify(next));
          } catch {
            // ignore storage errors
          }
          return next;
        });
      }
    }

    setCurrentUserId(user.id);
    saveSessionUserId(user.id);
    setIsLoginOpen(false);
    setWorkspaceInitialTab(
      user.role === 'super_admin'
        ? 'subscriptions'
        : user.role === 'parent'
        ? 'students'
        : 'dashboard'
    );
    setViewMode('workspace');
  };

  const handleLogout = () => {
    setCurrentUserId(null);
    saveSessionUserId(null);
    setWorkspaceInitialTab('dashboard');
    setViewMode('public');
  };

  const handleSaveStudent = (student: Student) => {
    if (isSchoolReadOnly) return;
    setDb((prev) => {
      const exists = prev.students.some((s) => s.id === student.id);
      const students = exists
        ? prev.students.map((s) => (s.id === student.id ? student : s))
        : [student, ...prev.students];
      return {...prev, students};
    });
  };

  const handleDeleteStudent = (studentId: string) => {
    if (isSchoolReadOnly) return;
    setDb((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== studentId),
    }));
  };

  const handleSaveTeacher = (teacher: Teacher) => {
    if (isSchoolReadOnly) return;
    setDb((prev) => ({
      ...prev,
      teachers: [teacher, ...prev.teachers],
    }));
  };

  const handleDeleteTeacher = (teacherId: string) => {
    if (isSchoolReadOnly) return;
    setDb((prev) => ({
      ...prev,
      teachers: prev.teachers.filter((t) => t.id !== teacherId),
    }));
  };

  const handleToggleSalaryPaid = (teacher: Teacher) => {
    if (isSchoolReadOnly) return;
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
    if (isSchoolReadOnly) return;
    setDb((prev) => {
      const exists = prev.classes.some((c) => c.id === cls.id);
      return {
        ...prev,
        classes: exists
          ? prev.classes.map((c) => (c.id === cls.id ? cls : c))
          : [...prev.classes, cls],
      };
    });
  };

  const handleDeleteClass = (classId: string) => {
    if (isSchoolReadOnly) return;
    setDb((prev) => ({
      ...prev,
      classes: prev.classes.filter((c) => c.id !== classId),
    }));
  };

  const handleSaveSubject = (sub: Subject) => {
    if (isSchoolReadOnly) return;
    setDb((prev) => ({...prev, subjects: [...prev.subjects, sub]}));
  };

  const handleDeleteSubject = (subjectId: string) => {
    if (isSchoolReadOnly) return;
    setDb((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((s) => s.id !== subjectId),
    }));
  };

  const handleAddTransaction = (tx: Transaction) => {
    if (isSchoolReadOnly) return;
    setDb((prev) => {
      let students = prev.students;
      if (tx.type === 'recette' && tx.studentId && tx.category !== "Frais d'inscription") {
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

  const handleCollectRegistrationFee = (params: {
    student: Student;
    amount: number;
    paymentMethod: Transaction['paymentMethod'];
    date: string;
  }): {
    transaction: Transaction;
    updatedStudent: Student;
    due: number;
    paid: number;
    remaining: number;
    isValidated: boolean;
  } => {
    const {student, amount, paymentMethod, date} = params;
    const schoolObj = db.schools.find((s) => s.id === student.schoolId) ?? db.schools[0];
    const clsObj = db.classes.find((c) => c.id === student.classId);
    const due =
      typeof student.registrationFeeDue === 'number' && student.registrationFeeDue >= 0
        ? student.registrationFeeDue
        : getEffectiveRegistrationFee(schoolObj, clsObj);
    const prevPaid =
      student.registrationStatus !== 'En attente' &&
      student.status !== 'En attente' &&
      typeof student.registrationFeePaid !== 'number'
        ? due
        : Math.max(0, Number(student.registrationFeePaid) || 0);
    const paidNow = Math.max(0, Number(amount) || 0);
    const newPaid = prevPaid + paidNow;
    const remaining = Math.max(0, due - newPaid);
    const isValidated = newPaid >= due;

    const updatedStudent: Student = {
      ...student,
      registrationFeeDue: due,
      registrationFeePaid: newPaid,
      registrationStatus: isValidated ? 'Validée' : 'En attente',
      status: isValidated ? 'Actif' : 'En attente',
    };

    const tx: Transaction = {
      id: `tr-insc-${Date.now()}`,
      schoolId: student.schoolId,
      type: 'recette',
      category: "Frais d'inscription",
      description: `Frais d'inscription — ${student.lastName.toUpperCase()} ${student.firstName} (${clsObj?.name ?? ''})`,
      amount: paidNow,
      date: date || new Date().toISOString().slice(0, 10),
      studentId: student.id,
      paymentMethod,
      receiptNumber: `INS-${schoolObj?.logoText ?? 'UP'}-2026-${String(
        db.transactions.length + 101
      )}`,
    };

    setDb((prev) => ({
      ...prev,
      students: prev.students.map((st) => (st.id === student.id ? updatedStudent : st)),
      applications: isValidated
        ? prev.applications.map((a) =>
            a.linkedStudentId === student.id ||
            (a.schoolId === student.schoolId &&
              a.status === 'En attente' &&
              a.firstName.toLowerCase() === student.firstName.toLowerCase() &&
              a.lastName.toLowerCase() === student.lastName.toLowerCase())
              ? {...a, status: 'Validée', linkedStudentId: student.id}
              : a
          )
        : prev.applications,
      transactions: [tx, ...prev.transactions],
    }));

    return {transaction: tx, updatedStudent, due, paid: newPaid, remaining, isValidated};
  };

  const handleSaveGrade = (entry: GradeEntry) => {
    if (isSchoolReadOnly) return;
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
    if (isSchoolReadOnly) return;
    setDb((prev) => ({
      ...prev,
      scheduleSlots: [...prev.scheduleSlots, slot],
    }));
  };

  const handleDeleteSlot = (slotId: string) => {
    if (isSchoolReadOnly) return;
    setDb((prev) => ({
      ...prev,
      scheduleSlots: prev.scheduleSlots.filter((s) => s.id !== slotId),
    }));
  };

  const handleSetAttendance = (record: AttendanceRecord) => {
    if (isSchoolReadOnly) return;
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

  const buildStudentFromApplication = (
    prev: AppDatabase,
    app: OnlineApplication,
    forceValidated: boolean
  ): {newStudent: Student; newUser: UserAccount; feeTx?: Transaction} => {
    const school = prev.schools.find((s) => s.id === app.schoolId) ?? prev.schools[0];
    const cls = prev.classes.find((c) => c.id === app.desiredClassId);
    const matricule = `${school?.logoText ?? 'UP'}-2026-${String(
      prev.students.length + 1
    ).padStart(3, '0')}`;
    const newStudentId = app.linkedStudentId ?? `st-${Date.now()}`;
    const regFeeDue = school ? getEffectiveRegistrationFee(school, cls) : 5000;
    const paidAmount = forceValidated
      ? Math.max(Number(app.registrationFeePaid) || 0, regFeeDue)
      : Math.max(0, Number(app.registrationFeePaid) || 0);
    const isPaid = forceValidated || paidAmount >= regFeeDue;
    const dueAmount = Number(app.tuitionFee ?? cls?.annualFee ?? 200000);

    const newStudent: Student = {
      id: newStudentId,
      schoolId: app.schoolId,
      establishmentName: app.establishmentName,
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
      totalFeePaid: 0,
      enrollmentDate: new Date().toISOString().slice(0, 10),
      status: isPaid ? 'Actif' : 'En attente',
      registrationStatus: isPaid ? 'Validée' : 'En attente',
      registrationFeeDue: regFeeDue,
      registrationFeePaid: paidAmount,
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
        app.paymentMethod === 'MTN MoMo'
          ? 'MTN MoMo'
          : app.paymentMethod === 'Airtel Money'
          ? 'Airtel Money'
          : app.paymentMethod === 'Virement bancaire' || app.paymentMethod === 'Virement'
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
        receiptNumber: `INS-${school?.logoText ?? 'UP'}-2026-${String(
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
    if (isSchoolReadOnly) return;
    setDb((prev) => {
      const {newStudent, newUser, feeTx} = buildStudentFromApplication(
        prev,
        app,
        validateImmediately
      );
      const isValidated = newStudent.registrationStatus === 'Validée';
      const storedApp: OnlineApplication = {
        ...app,
        linkedStudentId: newStudent.id,
        status: isValidated ? 'Validée' : 'En attente',
      };
      return {
        ...prev,
        applications: [storedApp, ...prev.applications],
        students: [newStudent, ...prev.students],
        users: isValidated ? [...prev.users, newUser] : prev.users,
        transactions: feeTx ? [feeTx, ...prev.transactions] : prev.transactions,
      };
    });
  };

  const handleApproveApplication = (app: OnlineApplication) => {
    if (isSchoolReadOnly) return;
    setDb((prev) => {
      const existingStudent = app.linkedStudentId
        ? prev.students.find((s) => s.id === app.linkedStudentId)
        : undefined;
      if (existingStudent) {
        const school = prev.schools.find((s) => s.id === app.schoolId) ?? prev.schools[0];
        const cls = prev.classes.find((c) => c.id === existingStudent.classId);
        const regFeeDue =
          typeof existingStudent.registrationFeeDue === 'number'
            ? existingStudent.registrationFeeDue
            : getEffectiveRegistrationFee(school, cls);
        const updatedStudent: Student = {
          ...existingStudent,
          registrationFeeDue: regFeeDue,
          registrationFeePaid: Math.max(existingStudent.registrationFeePaid ?? 0, regFeeDue),
          registrationStatus: 'Validée',
          status: 'Actif',
        };
        return {
          ...prev,
          applications: prev.applications.map((a) =>
            a.id === app.id ? {...a, status: 'Validée'} : a
          ),
          students: prev.students.map((s) =>
            s.id === existingStudent.id ? updatedStudent : s
          ),
        };
      }
      const {newStudent, newUser, feeTx} = buildStudentFromApplication(prev, app, true);
      return {
        ...prev,
        applications: prev.applications.map((a) =>
          a.id === app.id ? {...a, status: 'Validée', linkedStudentId: newStudent.id} : a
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
    if (isSchoolReadOnly) return;
    setDb((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.id === appId ? {...a, status: 'Refusée'} : a
      ),
    }));
  };

  const handleSaveSchool = (school: School) => {
    if (isSchoolReadOnly) return;
    setDb((prev) => {
      const existingClasses = prev.classes.filter((c) => c.schoolId === school.id);
      const existingSubjects = prev.subjects.filter((s) => s.schoolId === school.id);
      const shouldSeedPreschool = isPreschoolSchool(school);
      const newClasses: SchoolClass[] = [];
      const newSubjects: Subject[] = [];

      if (shouldSeedPreschool) {
        const ts = Date.now();
        PRESCHOOL_CLASSES.forEach((secName, idx) => {
          const exists = existingClasses.some(
            (c) => c.name.trim().toLowerCase() === secName.toLowerCase()
          );
          if (!exists) {
            newClasses.push({
              id: `c-pre-${ts}-${idx}`,
              schoolId: school.id,
              name: secName,
              level: 'Préscolaire',
              capacity: 30,
              annualFee: 100000,
              registrationFee: 5000,
            });
          }
        });
        const firstPreClassId = newClasses[0]?.id ?? existingClasses[0]?.id;
        if (firstPreClassId && existingSubjects.length === 0) {
          PRESCHOOL_SUBJECTS.forEach((subName, idx) => {
            newSubjects.push({
              id: `sub-pre-${ts}-${idx}`,
              schoolId: school.id,
              classId: firstPreClassId,
              name: subName,
              coefficient: 1,
              weeklyHours: 3,
              teacherId: '',
            });
          });
        }
      }

      return {
        ...prev,
        schools: prev.schools.map((s) => (s.id === school.id ? school : s)),
        classes: newClasses.length > 0 ? [...prev.classes, ...newClasses] : prev.classes,
        subjects: newSubjects.length > 0 ? [...prev.subjects, ...newSubjects] : prev.subjects,
        subscriptions: (prev.subscriptions ?? []).map((sub) =>
          sub.schoolId === school.id
            ? {
                ...sub,
                installFeeStatus:
                  typeof school.installFeePaid === 'boolean'
                    ? school.installFeePaid
                      ? 'Payé'
                      : 'Non payé'
                    : sub.installFeeStatus,
                installFeeAmount:
                  typeof school.installFeeAmount === 'number'
                    ? Math.max(0, school.installFeeAmount)
                    : sub.installFeeAmount,
              }
            : sub
        ),
      };
    });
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

  const handleUpdateSuperAdminPassword = (
    newPassword: string,
    newRecoveryEmail?: string
  ) => {
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.role === 'super_admin'
          ? {
              ...u,
              password: newPassword,
              ...(newRecoveryEmail && newRecoveryEmail.trim()
                ? {identifier: newRecoveryEmail.trim()}
                : {}),
            }
          : u
      ),
    }));
  };

  const handleUpdateSubscription = (sub: SchoolSubscription) => {
    setDb((prev) => ({
      ...prev,
      subscriptions: (prev.subscriptions ?? []).map((s) =>
        s.id === sub.id ? sub : s
      ),
      schools: sub.schoolId
        ? prev.schools.map((sch) =>
            sch.id === sub.schoolId
              ? {
                  ...sch,
                  installFeePaid: sub.installFeeStatus === 'Payé',
                  installFeeAmount:
                    typeof sub.installFeeAmount === 'number'
                      ? Math.max(0, sub.installFeeAmount)
                      : sch.installFeeAmount,
                }
              : sch
          )
        : prev.schools,
    }));
  };

  const handleAddSubscription = (sub: SchoolSubscription) => {
    setDb((prev) => {
      const ts = Date.now();
      const linkedSchoolId = sub.schoolId ?? `sch-${ts}`;
      const existingSchool = prev.schools.find((s) => s.id === linkedSchoolId);
      const isPreschool = sub.establishmentType === 'Préscolaire';

      const newSchool: School | null = existingSchool
        ? null
        : {
            id: linkedSchoolId,
            name: sub.schoolName,
            shortName: sub.schoolName,
            type:
              sub.establishmentType === 'Préscolaire'
                ? 'Préscolaire'
                : sub.establishmentType === 'Université'
                ? 'Université'
                : sub.establishmentType === 'Institut'
                ? 'Institut Supérieur & Technique'
                : 'École',
            city: 'Brazzaville',
            address: '',
            phone: sub.phone,
            email: '',
            website: '',
            slogan: '',
            description: '',
            programs: isPreschool ? [...PRESCHOOL_CLASSES] : [],
            heroImage: prev.schools[0]?.heroImage ?? '',
            logoText: sub.schoolName
              .split(/\s+/)
              .map((w) => w[0])
              .join('')
              .slice(0, 4)
              .toUpperCase() || 'UP',
            directorName: sub.directorName,
            foundedYear: new Date().getFullYear(),
            hours: '',
            registrationFee: isPreschool ? 5000 : sub.establishmentType === 'École' ? 5000 : 10000,
            installFeePaid: sub.installFeeStatus === 'Payé',
            installFeeAmount: sub.installFeeAmount,
          };

      const seededClasses: SchoolClass[] =
        isPreschool && !existingSchool
          ? PRESCHOOL_CLASSES.map((secName, idx) => ({
              id: `c-pre-${ts}-${idx}`,
              schoolId: linkedSchoolId,
              name: secName,
              level: 'Préscolaire',
              capacity: 30,
              annualFee: 100000,
              registrationFee: 5000,
            }))
          : [];

      const seededSubjects: Subject[] =
        isPreschool && seededClasses.length > 0
          ? PRESCHOOL_SUBJECTS.map((subName, idx) => ({
              id: `sub-pre-${ts}-${idx}`,
              schoolId: linkedSchoolId,
              classId: seededClasses[0].id,
              name: subName,
              coefficient: 1,
              weeklyHours: 3,
              teacherId: '',
            }))
          : [];

      const linkedSub: SchoolSubscription = {
        ...sub,
        schoolId: linkedSchoolId,
      };

      return {
        ...prev,
        schools: newSchool ? [...prev.schools, newSchool] : prev.schools,
        classes: seededClasses.length > 0 ? [...prev.classes, ...seededClasses] : prev.classes,
        subjects: seededSubjects.length > 0 ? [...prev.subjects, ...seededSubjects] : prev.subjects,
        subscriptions: [linkedSub, ...(prev.subscriptions ?? [])],
      };
    });
  };

  const handleCreateStaffAccount = (user: UserAccount, newTeacher?: Teacher) => {
    setDb((prev) => ({
      ...prev,
      users: [...prev.users, user],
      teachers: newTeacher ? [newTeacher, ...prev.teachers] : prev.teachers,
    }));
  };

  const handleSaveStudentAccount = (
    student: Student,
    identifier: string,
    password: string
  ) => {
    const cleanId = identifier.trim();
    const cleanPassword = password;
    setDb((prev) => {
      const existing = prev.users.find(
        (u) => u.role === 'etudiant' && u.linkedStudentId === student.id
      );
      if (existing) {
        return {
          ...prev,
          users: prev.users.map((u) =>
            u.id === existing.id
              ? {
                  ...u,
                  schoolId: student.schoolId,
                  fullName: `${student.firstName} ${student.lastName}`,
                  identifier: cleanId,
                  password: cleanPassword,
                }
              : u
          ),
        };
      }
      const newUser: UserAccount = {
        id: `u-etu-${Date.now()}`,
        schoolId: student.schoolId,
        role: 'etudiant',
        fullName: `${student.firstName} ${student.lastName}`,
        identifier: cleanId,
        password: cleanPassword,
        linkedStudentId: student.id,
        blocked: false,
      };
      return {
        ...prev,
        users: [...prev.users, newUser],
      };
    });
  };

  const handleToggleBlockStudentAccount = (userId: string) => {
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId && u.role === 'etudiant' ? {...u, blocked: !u.blocked} : u
      ),
    }));
  };

  return (
    <div className="congo-theme min-h-screen">
      <OfflineBanner />

      {viewMode === 'workspace' && currentUser ? (
        <>
          <FlagWatermark />
          <WorkspaceShell
          db={db}
          currentUser={currentUser}
          themeMode={themeMode}
          isDark={isDark}
          onSetThemeMode={setThemeMode}
          onToggleLightDark={toggleLightDark}
          fontSize={fontSize}
          onSetFontSize={setFontSize}
          onLogout={handleLogout}
          onViewPublicSite={() => setViewMode('public')}
          onOpenNewApplication={() => {
            if (isSchoolReadOnly) return;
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
          onCollectRegistrationFee={handleCollectRegistrationFee}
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
          onSaveStudentAccount={handleSaveStudentAccount}
          onToggleBlockStudentAccount={handleToggleBlockStudentAccount}
          onUpdateSuperAdminPassword={handleUpdateSuperAdminPassword}
          initialTab={workspaceInitialTab}
        />
        </>
      ) : (
        <>
          {currentUser && (
            <div className="bg-[#000000] text-[#FFFFFF] px-4 py-2 text-xs flex items-center justify-between border-b border-[#D4AF37]/60">
              <span>
                Session active : <strong className="text-[#FACC15]">{currentUser.fullName}</strong>
              </span>
              <button
                type="button"
                onClick={() => setViewMode('workspace')}
                className="px-3 py-1 rounded-lg bg-[#FACC15] text-[#000000] font-bold hover:bg-[#EAB308] cursor-pointer"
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
                  currentUser.role === 'super_admin'
                    ? 'subscriptions'
                    : currentUser.role === 'parent'
                    ? 'students'
                    : 'dashboard'
                );
                setViewMode('workspace');
              } else {
                setLoginDefaultRole('recteur');
                setLoginDefaultSchool(schoolId ?? 'isbft');
                setIsLoginOpen(true);
              }
            }}
            onOpenCeoLogin={() => {
              setLoginDefaultRole('super_admin');
              setLoginDefaultSchool('all');
              setIsLoginOpen(true);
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
        customEstablishments={customEstablishments}
        onLoginSuccess={handleLoginSuccess}
        onResetSuperAdminPassword={(newPwd) => handleUpdateSuperAdminPassword(newPwd)}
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
          defaultEstablishmentName={customEstablishmentName}
          customEstablishments={customEstablishments}
          userRole={currentUser.role}
          onSubmitApplication={handleSubmitApplication}
        />
      )}
    </div>
  );
}

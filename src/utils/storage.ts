import {INITIAL_DATABASE} from '../data/seedData';
import type {
  AppDatabase,
  GradeEntry,
  ScheduleSlot,
  School,
  SchoolClass,
  SchoolSubscription,
  Student,
  Subject,
  SubscriptionStatus,
} from '../types';

const STORAGE_KEY = 'univpro_scolapro_db_v1';
const SESSION_KEY = 'univpro_scolapro_session_v1';

export function loadDatabase(): AppDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_DATABASE));
      return INITIAL_DATABASE;
    }
    const parsed = JSON.parse(raw) as AppDatabase;
    // Garanti que les établissements initiaux restent présents
    if (!parsed.schools || parsed.schools.length < 3) {
      return INITIAL_DATABASE;
    }

    const seedMotomoto = INITIAL_DATABASE.schools.find((s) => s.id === 'motomoto')!;
    const seedPreschool = INITIAL_DATABASE.schools.find((s) => s.id === 'lespetitsanges')!;

    // 1. Restauration d'École Primaire Moto Moto si écrasée par un ancien build + ajout de lespetitsanges
    let schools: School[] = (parsed.schools ?? []).map((sch) => {
      if (sch.id === 'motomoto' && isPreschoolSchool(sch)) {
        return seedMotomoto;
      }
      return sch;
    });
    if (!schools.some((s) => s.id === 'lespetitsanges')) {
      schools = [...schools, seedPreschool];
    }

    const preschoolSchoolIds = new Set(
      schools.filter((s) => isPreschoolSchool(s)).map((s) => s.id)
    );

    // 2. Classes : restaure CM2 A / CE2 B / CP1 A pour motomoto et interdit toute classe Primaire dans Préscolaire
    const seedMotoClasses = INITIAL_DATABASE.classes.filter((c) => c.schoolId === 'motomoto');
    const seedPreClasses = INITIAL_DATABASE.classes.filter((c) => c.schoolId === 'lespetitsanges');

    let classes: SchoolClass[] = (parsed.classes ?? []).map((cls) => {
      if (cls.schoolId === 'motomoto') {
        const lower = cls.name.toLowerCase();
        if (lower.includes('section') || cls.level.toLowerCase().includes('préscolaire')) {
          return seedMotoClasses.find((sc) => sc.id === cls.id) ?? cls;
        }
      }
      return cls;
    });
    // Supprime toute classe non-préscolaire (CM2, CE2, CP1, etc.) présente par erreur dans un établissement préscolaire
    classes = classes.filter((cls) => {
      if (preschoolSchoolIds.has(cls.schoolId)) {
        return isValidPreschoolClassName(cls.name);
      }
      // Et empêche une classe de type "Petite/Moyenne/Grande Section" d'apparaître dans motomoto
      if (cls.schoolId === 'motomoto' && isValidPreschoolClassName(cls.name)) {
        return false;
      }
      return true;
    });
    // Garantit les 3 sections exactement pour lespetitsanges
    seedPreClasses.forEach((sc) => {
      if (!classes.some((c) => c.id === sc.id)) {
        classes.push(sc);
      }
    });
    seedMotoClasses.forEach((sc) => {
      if (!classes.some((c) => c.id === sc.id)) {
        classes.push(sc);
      }
    });

    // 3. Enseignants : garantit Mme MBOKO pour lespetitsanges
    const seedPreTeachers = INITIAL_DATABASE.teachers.filter((t) => t.schoolId === 'lespetitsanges');
    const teachers = [...(parsed.teachers ?? [])];
    seedPreTeachers.forEach((st) => {
      if (!teachers.some((t) => t.id === st.id)) {
        teachers.push(st);
      }
    });

    // 4. Matières / Activités : garantit les activités d'éveil pour lespetitsanges et supprime les matières Primaire de lespetitsanges
    const seedPreSubjects = INITIAL_DATABASE.subjects.filter((s) => s.schoolId === 'lespetitsanges');
    const validPreClassIds = new Set(
      classes.filter((c) => preschoolSchoolIds.has(c.schoolId)).map((c) => c.id)
    );
    const subjects = (parsed.subjects ?? []).filter((sub) => {
      if (preschoolSchoolIds.has(sub.schoolId)) {
        return validPreClassIds.has(sub.classId);
      }
      return true;
    });
    seedPreSubjects.forEach((ss) => {
      if (!subjects.some((s) => s.id === ss.id)) {
        subjects.push(ss);
      }
    });

    // 5. Élèves / Enfants : restaure s-moto-1 si écrasé en PRE-2026-001, garantit s-pre-1 dans lespetitsanges uniquement
    const seedMotoStudent1 = INITIAL_DATABASE.students.find((s) => s.id === 's-moto-1')!;
    const seedPreStudent1 = INITIAL_DATABASE.students.find((s) => s.id === 's-pre-1')!;
    let students: Student[] = (parsed.students ?? [])
      .map((st) => {
        if (st.id === 's-moto-1' && st.matricule.startsWith('PRE-')) {
          return seedMotoStudent1;
        }
        return st;
      })
      .filter((st) => {
        // Un enfant préscolaire (PRE-*) ne doit jamais apparaître dans un établissement non-préscolaire
        if (!preschoolSchoolIds.has(st.schoolId) && (st.id.startsWith('s-pre-') || st.matricule.startsWith('PRE-'))) {
          return false;
        }
        // Un élève de Primaire (EMM-*) ne doit jamais apparaître dans un établissement préscolaire
        if (preschoolSchoolIds.has(st.schoolId) && st.matricule.startsWith('EMM-')) {
          return false;
        }
        return true;
      });
    // Garantit que tout enfant de lespetitsanges est rattaché à une section valide (Petite/Moyenne/Grande)
    students = students.map((st) => {
      if (st.schoolId === 'lespetitsanges' && !validPreClassIds.has(st.classId)) {
        return {...st, classId: 'c-pre-ms'};
      }
      return st;
    });
    if (!students.some((s) => s.id === 's-pre-1')) {
      students.push(seedPreStudent1);
    }

    // 6. Comptes utilisateurs : restaure motomoto si écrasé en @petitsanges.cg, retire u-moto-parent de motomoto, injecte u-pre-*
    const seedMotoUsers = INITIAL_DATABASE.users.filter((u) => u.schoolId === 'motomoto');
    const seedPreUsers = INITIAL_DATABASE.users.filter((u) => u.schoolId === 'lespetitsanges');
    const users = (parsed.users ?? [])
      .filter((u) => u.id !== 'u-moto-parent')
      .map((u) => {
        if (u.id === 'u-sa' && u.role === 'super_admin') {
          return {
            ...u,
            fullName: 'Pasteur Josué (Super Admin)',
            password: u.password === 'admin2026' || !u.password ? '1234' : u.password,
          };
        }
        if (u.schoolId === 'motomoto' && u.identifier.toLowerCase().includes('petitsanges')) {
          return seedMotoUsers.find((su) => su.id === u.id) ?? u;
        }
        if (u.role === 'parent') {
          return {
            ...u,
            schoolId: 'lespetitsanges',
            linkedStudentId: 's-pre-1',
          };
        }
        return u;
      });
    seedPreUsers.forEach((su) => {
      if (!users.some((u) => u.id === su.id || (su.role === 'parent' && u.role === 'parent'))) {
        users.push(su);
      }
    });

    // 7. Transactions : garantit les paiements préscolaires pour s-pre-1
    const seedPreTx = INITIAL_DATABASE.transactions.filter((tr) => tr.schoolId === 'lespetitsanges');
    const transactions = [...(parsed.transactions ?? [])];
    seedPreTx.forEach((stx) => {
      if (!transactions.some((tr) => tr.id === stx.id)) {
        transactions.push(stx);
      }
    });

    // 8. Présences : garantit la présence de s-pre-1 dans Moyenne Section
    const seedPreAtt = INITIAL_DATABASE.attendance.filter((a) => a.schoolId === 'lespetitsanges');
    const attendance = [...(parsed.attendance ?? [])];
    seedPreAtt.forEach((sa) => {
      if (!attendance.some((a) => a.id === sa.id)) {
        attendance.push(sa);
      }
    });

    // 9. Abonnements : garantit sub-lespetitsanges
    const seedPreSub = (INITIAL_DATABASE.subscriptions ?? []).find(
      (sub) => sub.schoolId === 'lespetitsanges'
    );
    const subscriptions = (
      parsed.subscriptions && parsed.subscriptions.length > 0
        ? [...parsed.subscriptions]
        : [...(INITIAL_DATABASE.subscriptions ?? [])]
    ).map((sub) => ({
      ...sub,
      installFeeAmount:
        typeof sub.installFeeAmount === 'number'
          ? sub.installFeeAmount
          : sub.establishmentType === 'Institut' ||
            sub.establishmentType === 'Université'
          ? 50000
          : 25000,
    }));
    if (seedPreSub && !subscriptions.some((sub) => sub.schoolId === 'lespetitsanges')) {
      subscriptions.push({
        ...seedPreSub,
        installFeeAmount: 25000,
      });
    }

    // 10. Notes / Emploi du temps : retire toute note ou créneau Primaire (CM2) qui serait lié à lespetitsanges
    const grades = (parsed.grades ?? []).filter((g) => {
      if (preschoolSchoolIds.has(g.schoolId)) {
        return validPreClassIds.has(g.classId);
      }
      return true;
    });
    const scheduleSlots = (parsed.scheduleSlots ?? []).filter((sl) => {
      if (preschoolSchoolIds.has(sl.schoolId)) {
        return validPreClassIds.has(sl.classId) && !sl.room.toLowerCase().includes('cm2');
      }
      return true;
    });

    return {
      ...parsed,
      schools,
      classes,
      teachers,
      subjects,
      students,
      users,
      transactions,
      attendance,
      grades,
      scheduleSlots,
      applications: (parsed.applications ?? []).map((app) => ({
        ...app,
        status: app.status === 'Approuvée' ? 'Validée' : app.status,
      })),
      contactRequests: (parsed.contactRequests ?? []).map((req) => {
        const legacy = req as unknown as Record<string, unknown>;
        return {
          ...req,
          directorName: req.directorName ?? (typeof legacy.name === 'string' ? legacy.name : ''),
          city: req.city ?? '—',
          establishmentType: req.establishmentType ?? 'École',
          estimatedStudents: req.estimatedStudents ?? '—',
          status: req.status ?? 'Nouvelle',
        };
      }),
      subscriptions,
    };
  } catch {
    return INITIAL_DATABASE;
  }
}

export function saveDatabase(db: AppDatabase): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (err) {
    console.error('Erreur de sauvegarde locale UnivPro:', err);
  }
}

export function loadSessionUserId(): string | null {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function saveSessionUserId(userId: string | null): void {
  try {
    if (userId) {
      localStorage.setItem(SESSION_KEY, userId);
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function computeSubjectAverage(grade: Pick<GradeEntry, 'devoir1' | 'devoir2' | 'composition'>): number {
  return (grade.devoir1 + grade.devoir2 + grade.composition * 2) / 4;
}

export function computeStudentTermAverage(
  studentId: string,
  classId: string,
  term: string,
  grades: GradeEntry[],
  subjects: Subject[]
): number {
  const classSubjects = subjects.filter((s) => s.classId === classId);
  if (classSubjects.length === 0) return 0;

  let totalWeighted = 0;
  let totalCoeff = 0;

  for (const sub of classSubjects) {
    const g = grades.find(
      (gr) =>
        gr.studentId === studentId &&
        gr.subjectId === sub.id &&
        gr.term === term
    );
    if (g) {
      const avg = computeSubjectAverage(g);
      totalWeighted += avg * sub.coefficient;
      totalCoeff += sub.coefficient;
    }
  }

  return totalCoeff > 0 ? totalWeighted / totalCoeff : 0;
}

export function formatLocalISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayISODate(): string {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return formatLocalISODate(now);
}

export function computeDaysRemaining(endDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(end.getTime())) return 0;
  return Math.round((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function addDaysToISODate(baseDate: string, days: number): string {
  const parsed = new Date(`${baseDate}T00:00:00`);
  const anchor = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  anchor.setHours(0, 0, 0, 0);
  const next = new Date(anchor);
  next.setDate(next.getDate() + days);
  return formatLocalISODate(next);
}

export function getEffectiveSubscriptionStatus(sub: SchoolSubscription): SubscriptionStatus {
  if (sub.status === 'Bloqué') return 'Bloqué';
  if (sub.status === 'En Essai') {
    const trialEnd = sub.trialEndDate || sub.endDate;
    if (computeDaysRemaining(trialEnd) <= 0) return 'Bloqué';
    return 'En Essai';
  }
  if (sub.status === 'En attente') {
    if (sub.trialEndDate && computeDaysRemaining(sub.trialEndDate) <= 0) {
      return 'Bloqué';
    }
    return 'En Essai';
  }
  const activeEnd = sub.paidEndDate || sub.endDate;
  const days = computeDaysRemaining(activeEnd);
  if (sub.status === 'Expiré' || days <= 0) return 'Expiré';
  return 'Actif';
}

export function getSubscriptionAccessInfo(sub: SchoolSubscription | undefined): {
  effectiveStatus: SubscriptionStatus;
  daysRemaining: number;
  activeEndDate: string;
  trialStartDate?: string;
  trialEndDate?: string;
  paidEndDate?: string;
  isTrial: boolean;
  isTrialEndingSoon: boolean;
  isBlockedReadOnly: boolean;
  isTrialExpired: boolean;
} {
  if (!sub) {
    return {
      effectiveStatus: 'Actif',
      daysRemaining: 30,
      activeEndDate: '',
      isTrial: false,
      isTrialEndingSoon: false,
      isBlockedReadOnly: false,
      isTrialExpired: false,
    };
  }
  const effectiveStatus = getEffectiveSubscriptionStatus(sub);
  const isTrialStatus = sub.status === 'En Essai' || sub.status === 'En attente';
  const activeEndDate = isTrialStatus
    ? sub.trialEndDate || sub.endDate
    : sub.paidEndDate || sub.endDate;
  const daysRemaining = computeDaysRemaining(activeEndDate);
  const isTrial = effectiveStatus === 'En Essai';
  const isTrialEndingSoon = isTrial && daysRemaining > 0 && daysRemaining <= 3;
  const isBlockedReadOnly =
    effectiveStatus === 'Bloqué' || effectiveStatus === 'Expiré';
  const isTrialExpired =
    isBlockedReadOnly && (isTrialStatus || Boolean(sub.trialEndDate && !sub.paidEndDate));

  return {
    effectiveStatus,
    daysRemaining: Math.max(0, daysRemaining),
    activeEndDate,
    trialStartDate: sub.trialStartDate,
    trialEndDate: sub.trialEndDate || (isTrialStatus ? sub.endDate : undefined),
    paidEndDate: sub.paidEndDate || (!isTrialStatus ? sub.endDate : undefined),
    isTrial,
    isTrialEndingSoon,
    isBlockedReadOnly,
    isTrialExpired,
  };
}

export function addMonthsToISODate(baseDate: string, months: number): string {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const parsed = new Date(`${baseDate}T00:00:00`);
  const anchor = Number.isNaN(parsed.getTime()) || parsed < today ? today : parsed;
  const next = new Date(anchor);
  next.setMonth(next.getMonth() + months);
  return formatLocalISODate(next);
}

export function getTeacherClassIds(
  teacherId: string | undefined,
  schoolId: string,
  subjects: Subject[],
  scheduleSlots: ScheduleSlot[]
): string[] {
  if (!teacherId) return [];
  const subClasses = subjects
    .filter((s) => s.schoolId === schoolId && s.teacherId === teacherId)
    .map((s) => s.classId);
  const slotClasses = scheduleSlots
    .filter((sl) => sl.schoolId === schoolId && sl.teacherId === teacherId)
    .map((sl) => sl.classId);
  return Array.from(new Set([...subClasses, ...slotClasses]));
}

export const PRESCHOOL_CLASSES = [
  'Petite Section',
  'Moyenne Section',
  'Grande Section',
] as const;

export function isValidPreschoolClassName(name: string): boolean {
  const n = name.trim().toLowerCase();
  return (
    n.includes('petite section') ||
    n.includes('moyenne section') ||
    n.includes('grande section')
  );
}

export const PRESCHOOL_SUBJECTS = [
  'Éveil',
  'Chant',
  'Dessin',
  'Jeux',
  'Langage',
  'Motricité',
] as const;

export const CONGO_CITIES = [
  'Brazzaville',
  'Pointe-Noire',
  'Dolisie',
  'Nkayi',
  'Owando',
  'Ouesso',
  'Gamboma',
  'Impfondo',
] as const;

export function isRdcText(value: string): boolean {
  const normalized = value.toLowerCase();
  return (
    /\b(rdc|kinshasa|congo-kinshasa|lubumbashi|goma|kisangani|bukavu|scolardc|cdf|m-pesa|mpesa|exetat|tenasosp)\b/.test(
      normalized
    ) ||
    normalized.includes('république démocratique') ||
    normalized.includes('republique democratique') ||
    normalized.includes('+243')
  );
}

export function isPreschoolSchool(school: Pick<School, 'type' | 'name'>): boolean {
  const haystack = `${school.type} ${school.name}`.toLowerCase();
  return (
    haystack.includes('préscolaire') ||
    haystack.includes('prescolaire') ||
    haystack.includes('maternelle') ||
    haystack.includes('crèche') ||
    haystack.includes('creche') ||
    haystack.includes('jardin d')
  );
}

export function isUniversitySchool(school: Pick<School, 'type' | 'name'>): boolean {
  const haystack = `${school.type} ${school.name}`.toLowerCase();
  return (
    haystack.includes('institut') ||
    haystack.includes('universit') ||
    haystack.includes('supérieur') ||
    haystack.includes('superieur')
  );
}

export type RegistrationPaymentLabel = 'Payée' | 'Partielle' | 'Non Payée';

export function getDefaultSchoolRegistrationFee(school: Pick<School, 'type' | 'name'>): number {
  return isUniversitySchool(school) ? 10000 : 5000;
}

export function getSchoolRegistrationFee(
  school: Pick<School, 'type' | 'name' | 'registrationFee'>
): number {
  if (typeof school.registrationFee === 'number' && school.registrationFee >= 0) {
    return school.registrationFee;
  }
  return getDefaultSchoolRegistrationFee(school);
}

export function getEffectiveRegistrationFee(
  school: Pick<School, 'type' | 'name' | 'registrationFee'>,
  schoolClass?: Pick<SchoolClass, 'registrationFee'>
): number {
  if (typeof schoolClass?.registrationFee === 'number' && schoolClass.registrationFee >= 0) {
    return schoolClass.registrationFee;
  }
  return getSchoolRegistrationFee(school);
}

export function getStudentRegistrationFeeInfo(
  student: Pick<
    Student,
    'registrationFeeDue' | 'registrationFeePaid' | 'registrationStatus' | 'status'
  >,
  school: Pick<School, 'type' | 'name' | 'registrationFee'>,
  schoolClass?: Pick<SchoolClass, 'registrationFee'>
): {
  due: number;
  paid: number;
  remaining: number;
  paymentLabel: RegistrationPaymentLabel;
  isValidated: boolean;
} {
  const due =
    typeof student.registrationFeeDue === 'number' && student.registrationFeeDue >= 0
      ? student.registrationFeeDue
      : getEffectiveRegistrationFee(school, schoolClass);

  const isLegacyValidated =
    student.registrationStatus !== 'En attente' &&
    student.status !== 'En attente' &&
    typeof student.registrationFeePaid !== 'number';

  const paid = isLegacyValidated
    ? due
    : Math.max(0, Number(student.registrationFeePaid) || 0);

  const remaining = Math.max(0, due - paid);
  const isValidated =
    isLegacyValidated ||
    (student.registrationStatus === 'Validée' && remaining === 0) ||
    (remaining === 0 && student.registrationStatus !== 'En attente');

  const paymentLabel: RegistrationPaymentLabel =
    remaining === 0 && (due === 0 || paid >= due)
      ? 'Payée'
      : paid > 0
      ? 'Partielle'
      : 'Non Payée';

  return {due, paid, remaining, paymentLabel, isValidated};
}

export function isStudentValidatedForClassList(
  student: Pick<Student, 'registrationStatus' | 'status'>
): boolean {
  return student.registrationStatus !== 'En attente' && student.status !== 'En attente';
}


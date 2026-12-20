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
    // Garanti que les 3 établissements initiaux restent présents
    if (!parsed.schools || parsed.schools.length < 3) {
      return INITIAL_DATABASE;
    }
    return {
      ...parsed,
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
      subscriptions: (parsed.subscriptions && parsed.subscriptions.length > 0
        ? parsed.subscriptions
        : INITIAL_DATABASE.subscriptions ?? []
      ).map((sub) => ({
        ...sub,
        installFeeAmount:
          typeof sub.installFeeAmount === 'number'
            ? sub.installFeeAmount
            : sub.establishmentType === 'Préscolaire'
            ? 25000
            : sub.establishmentType === 'Institut'
            ? 150000
            : 100000,
      })),
      users: (() => {
        const mapped = (parsed.users ?? []).map((u) =>
          u.id === 'u-sa' && u.role === 'super_admin'
            ? {...u, fullName: 'Pasteur Josué (Super Admin)'}
            : u
        );
        const hasParent = mapped.some((u) => u.role === 'parent');
        if (!hasParent) {
          const seedParent = INITIAL_DATABASE.users.find((u) => u.role === 'parent');
          if (seedParent) mapped.push(seedParent);
        }
        return mapped;
      })(),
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

export function computeDaysRemaining(endDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(end.getTime())) return 0;
  return Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function addDaysToISODate(baseDate: string, days: number): string {
  const parsed = new Date(`${baseDate}T00:00:00`);
  const anchor = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  anchor.setHours(0, 0, 0, 0);
  const next = new Date(anchor);
  next.setDate(next.getDate() + days);
  return next.toISOString().slice(0, 10);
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
  return next.toISOString().slice(0, 10);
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


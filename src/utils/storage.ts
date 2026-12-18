import {INITIAL_DATABASE} from '../data/seedData';
import type {
  AppDatabase,
  GradeEntry,
  ScheduleSlot,
  SchoolSubscription,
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
      subscriptions:
        parsed.subscriptions && parsed.subscriptions.length > 0
          ? parsed.subscriptions
          : INITIAL_DATABASE.subscriptions ?? [],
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

export function getEffectiveSubscriptionStatus(sub: SchoolSubscription): SubscriptionStatus {
  if (sub.status === 'Bloqué') return 'Bloqué';
  if (sub.status === 'En attente') return 'En attente';
  const days = computeDaysRemaining(sub.endDate);
  if (sub.status === 'Expiré' || days <= 0) return 'Expiré';
  return 'Actif';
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

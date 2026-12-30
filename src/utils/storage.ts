import type { AttendanceRecord, GradeEntry, ScolaProState, Student } from '../types';
import { createSeedState } from '../data/seedData';

const STORAGE_KEY = 'univpro_scolapro_congo_v3';

export function loadState(): ScolaProState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw) as ScolaProState;
    if (!parsed || !parsed.schools?.length || !parsed.students?.length) {
      return createSeedState();
    }
    return {
      ...createSeedState(),
      ...parsed,
      superAdminPassword: parsed.superAdminPassword || '1234',
      superAdminRecoveryEmail: parsed.superAdminRecoveryEmail || 'ceo@univpro.cg',
    };
  } catch {
    return createSeedState();
  }
}

export function saveState(state: ScolaProState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Quota plein ou navigation privée — ignore silencieusement
  }
}

export function resetState(): ScolaProState {
  const seed = createSeedState();
  saveState(seed);
  return seed;
}

/** Formate un montant en FCFA avec séparateur de milliers propre */
export function formatFCFA(amount: number): string {
  const n = Math.round(Number.isFinite(amount) ? amount : 0);
  return `${n.toLocaleString('fr-FR').replace(/\u202f/g, ' ')} FCFA`;
}

/** Calcule la moyenne pondérée d'un élève sur /20 */
export function computeStudentAverage(studentId: string, grades: GradeEntry[]): number {
  const list = grades.filter((g) => g.studentId === studentId);
  if (!list.length) return 0;
  const totalCoef = list.reduce((acc, g) => acc + (g.coef || 1), 0);
  const totalPts = list.reduce((acc, g) => acc + g.score * (g.coef || 1), 0);
  return totalCoef > 0 ? Math.round((totalPts / totalCoef) * 100) / 100 : 0;
}

/** Retourne le rang d'un élève dans sa classe */
export function computeClassRanking(
  classId: string,
  students: Student[],
  grades: GradeEntry[]
): Array<{ student: Student; average: number; rank: number; rankLabel: string }> {
  const inClass = students.filter((s) => s.classId === classId && s.status !== 'Transféré');
  const ranked = inClass
    .map((student) => ({
      student,
      average: computeStudentAverage(student.id, grades),
    }))
    .sort((a, b) => b.average - a.average);

  return ranked.map((item, idx) => ({
    ...item,
    rank: idx + 1,
    rankLabel: idx === 0 ? '1er' : `${idx + 1}ème`,
  }));
}

/** Détecte si un élève a 3 absences consécutives récentes non justifiées */
export function hasThreeConsecutiveAbsences(
  studentId: string,
  attendance: AttendanceRecord[]
): number {
  const absences = attendance
    .filter((a) => a.studentId === studentId && a.type === 'absent')
    .map((a) => a.date)
    .filter((v, i, arr) => arr.indexOf(v) === i)
    .sort();
  if (absences.length < 3) return absences.length;

  let maxStreak = 1;
  let currentStreak = 1;
  for (let i = 1; i < absences.length; i++) {
    const prev = new Date(absences[i - 1] + 'T00:00:00').getTime();
    const curr = new Date(absences[i] + 'T00:00:00').getTime();
    const diffDays = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      currentStreak += 1;
      maxStreak = Math.max(maxStreak, currentStreak);
    } else {
      currentStreak = 1;
    }
  }
  return maxStreak;
}

/** Détecte si c'est l'anniversaire d'un élève aujourd'hui */
export function isBirthdayToday(birthDate: string): { isToday: boolean; age: number } {
  const parts = birthDate.split('-').map(Number);
  if (parts.length !== 3) return { isToday: false, age: 0 };
  const [y, m, d] = parts;
  const now = new Date();
  const isToday = now.getMonth() + 1 === m && now.getDate() === d;
  const age = now.getFullYear() - y;
  return { isToday, age };
}

/** Vérifie les doublons anti-fraude lors d'une inscription */
export function findDuplicateStudent(
  firstName: string,
  lastName: string,
  students: Student[],
  schoolNameLookup: (schoolId: string) => string
): Student | undefined {
  const fn = firstName.trim().toLowerCase();
  const ln = lastName.trim().toLowerCase();
  if (!fn || !ln) return undefined;
  const found = students.find(
    (s) =>
      s.firstName.trim().toLowerCase() === fn &&
      s.lastName.trim().toLowerCase() === ln
  );
  if (found) {
    // accessible via helper caller
    void schoolNameLookup(found.schoolId);
  }
  return found;
}

/** Calcule automatiquement la réduction fratrie (-10% dès le 3ème enfant) */
export function computeSiblingDiscount(
  student: Student,
  allStudents: Student[]
): { percent: number; reason?: string } {
  if (student.siblingGroupId) {
    const siblings = allStudents
      .filter((s) => s.siblingGroupId === student.siblingGroupId && s.schoolId === student.schoolId)
      .sort((a, b) => (a.siblingOrder || 1) - (b.siblingOrder || 1));
    const idx = siblings.findIndex((s) => s.id === student.id);
    if (siblings.length >= 3 && idx >= 2) {
      return { percent: 10, reason: 'Réduction fratrie -10% (3ème enfant même école)' };
    }
  }
  if (student.scholarship && student.scholarshipAmount && student.scholarshipAmount > 0) {
    return { percent: 20, reason: student.scholarshipReason || 'Bourse scolaire' };
  }
  return { percent: 0 };
}

/** Exporte une sauvegarde JSON locale téléchargeable */
export function exportBackupJSON(state: ScolaProState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ScolaPro_Sauvegarde_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Crée un lien WhatsApp propre pour rappel ou groupe */
export function buildWhatsAppLink(phone: string, message: string): string {
  const clean = phone.replace(/[^\d]/g, '');
  const full = clean.startsWith('242') ? clean : `242${clean}`;
  return `https://wa.me/${full}?text=${encodeURIComponent(message)}`;
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

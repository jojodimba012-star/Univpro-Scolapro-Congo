import type { AuthSession, LoginRoleChoice, ScolaProState } from '../types';

function normalizeId(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

function normalizePhone(raw: string): string {
  return raw.replace(/[^\d]/g, '');
}

interface ParentAccount {
  codes: string[];
  phones: string[];
  password: string;
  displayName: string;
  schoolId: string;
  familyKey: string;
  studentIds: string[];
}

const PARENT_ACCOUNTS: ParentAccount[] = [
  {
    codes: ['PARENT-001', 'FAM-MOUKALA'],
    phones: ['242066001234', '066001234'],
    password: '1234',
    displayName: 'M. Roger Moukala',
    schoolId: 'sch-genies',
    familyKey: 'fam-moukala',
    studentIds: ['s-kevin', 's-aicha', 's-junior'],
  },
  {
    codes: ['PARENT-002', 'FAM-NDINGA'],
    phones: ['242067042210', '067042210'],
    password: '5678',
    displayName: 'Mme Lydie Ndinga',
    schoolId: 'sch-genies',
    familyKey: 'fam-ndinga',
    studentIds: ['s-grace', 's-ethan'],
  },
];

const TEACHER_ACCOUNTS: Array<{
  codes: string[];
  teacherId: string;
  password: string;
}> = [
  { codes: ['PROF-001', 'PAUL.NGOMA@UNIVPRO.CG', 'ENSEIGNANT@UNIVPRO.CG'], teacherId: 't-paul', password: '1234' },
  { codes: ['PROF-002', 'CLAIRE.MBEMBA@UNIVPRO.CG'], teacherId: 't-claire', password: '1234' },
  { codes: ['PROF-003', 'PATRICK.KOUMBA@UNIVPRO.CG'], teacherId: 't-patrick', password: '1234' },
  { codes: ['PROF-004', 'NADEGE.OKEMBA@UNIVPRO.CG'], teacherId: 't-nadege', password: '1234' },
];

export function authenticateUser(
  roleChoice: LoginRoleChoice,
  rawIdentifier: string,
  rawPassword: string,
  state: ScolaProState
): AuthSession | null {
  const identifier = normalizeId(rawIdentifier);
  const phoneDigits = normalizePhone(rawIdentifier);
  const password = rawPassword.trim();

  if (!identifier || !password) return null;

  if (roleChoice === 'parent') {
    const match = PARENT_ACCOUNTS.find(
      (acc) =>
        (acc.codes.includes(identifier) ||
          (phoneDigits.length >= 9 && acc.phones.includes(phoneDigits))) &&
        acc.password === password
    );
    if (!match) return null;
    // Vérifie aussi que les IDs existent réellement dans l'état
    const validIds = state.students
      .filter((s) => match.studentIds.includes(s.id) || s.siblingGroupId === match.familyKey)
      .map((s) => s.id);
    if (validIds.length === 0) return null;
    return {
      role: 'parent',
      identifier: match.codes[0],
      displayName: match.displayName,
      schoolId: match.schoolId,
      familyKey: match.familyKey,
      studentIds: validIds,
    };
  }

  if (roleChoice === 'eleve') {
    // Correspondance directe par matricule élève/étudiant
    const aliasMatricule =
      identifier === 'ELEVE-001'
        ? 'ELG-2026-001'
        : identifier === 'ELEVE-002'
        ? 'ELG-2026-004'
        : identifier === 'ETUDIANT-001'
        ? 'ISB-2026-011'
        : identifier;

    const student = state.students.find(
      (s) => normalizeId(s.matricule) === aliasMatricule
    );
    if (!student) return null;
    const expectedCode = student.siblingGroupId === 'fam-ndinga' ? '5678' : '1234';
    if (password !== expectedCode) return null;
    return {
      role: 'etudiant',
      identifier: student.matricule,
      displayName: `${student.firstName} ${student.lastName}`,
      schoolId: student.schoolId,
      studentId: student.id,
    };
  }

  if (roleChoice === 'prof') {
    const match = TEACHER_ACCOUNTS.find(
      (acc) => acc.codes.includes(identifier) && acc.password === password
    );
    if (!match) return null;
    const teacher = state.teachers.find((t) => t.id === match.teacherId);
    if (!teacher) return null;
    return {
      role: 'enseignant',
      identifier: match.codes[0],
      displayName: `${teacher.title === 'Monsieur' ? 'M.' : 'Mme'} ${teacher.firstName} ${teacher.lastName}`,
      schoolId: teacher.schoolId,
      teacherId: teacher.id,
    };
  }

  if (roleChoice === 'admin') {
    if (
      ['ADMIN-001', 'DIRECTEUR-001', 'DIRECTEUR@UNIVPRO.CG', 'ADMIN'].includes(identifier) &&
      password === '1234'
    ) {
      const sch = state.schools.find((s) => s.id === 'sch-excellence') || state.schools[0];
      return {
        role: 'directeur',
        identifier: 'ADMIN-001',
        displayName: sch.directorName,
        schoolId: sch.id,
      };
    }
    if (
      ['RECTEUR-001', 'RECTEUR@UNIVPRO.CG'].includes(identifier) &&
      password === '1234'
    ) {
      const sch = state.schools.find((s) => s.id === 'sch-isbft') || state.schools[0];
      return {
        role: 'recteur',
        identifier: 'RECTEUR-001',
        displayName: sch.directorName,
        schoolId: sch.id,
      };
    }
    if (
      ['SECRETAIRE-001', 'SECRETAIRE@UNIVPRO.CG'].includes(identifier) &&
      password === '1234'
    ) {
      return {
        role: 'secretaire',
        identifier: 'SECRETAIRE-001',
        displayName: 'Secrétariat',
        schoolId: 'sch-excellence',
      };
    }
    if (
      ['COMPTABLE-001', 'COMPTABLE@UNIVPRO.CG'].includes(identifier) &&
      password === '1234'
    ) {
      return {
        role: 'comptable',
        identifier: 'COMPTABLE-001',
        displayName: 'Comptabilité',
        schoolId: 'sch-excellence',
      };
    }
    if (
      ['CEO-ADM', 'SUPERADMIN', 'CEO@UNIVPRO.CG'].includes(identifier) &&
      password === state.superAdminPassword
    ) {
      return {
        role: 'super_admin',
        identifier: 'CEO-ADM',
        displayName: 'CEO ADM',
        schoolId: 'sch-genies',
      };
    }
    return null;
  }

  return null;
}

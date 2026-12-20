export type RDCRole =
  | 'super_admin'
  | 'direction' // Directeur (École) ou Recteur (Institut)
  | 'secretaire'
  | 'comptable'
  | 'enseignant'
  | 'etudiant';

export type RDCEstablishmentKind = 'ecole' | 'institut';

export type RDCCurrency = 'USD' | 'CDF';

export type RDCPaymentMethod =
  | 'Cash'
  | 'M-Pesa'
  | 'Airtel Money'
  | 'Orange Money'
  | 'Banque';

export type RDCTrimester = '1er Trimestre' | '2ème Trimestre' | '3ème Trimestre';

export type RDCQuarterStatus = 'Payé' | 'Partiel' | 'Non payé' | 'Retard';

export type RDCLmdSemester = 'Semestre 1' | 'Semestre 2';
export type RDCLmdSession = 'Ordinaire' | 'Rattrapage';

export type RDCExamPeriod =
  | '1er Trimestre'
  | '2ème Trimestre'
  | '3ème Trimestre'
  | 'Semestre 1 - Ordinaire'
  | 'Semestre 1 - Rattrapage'
  | 'Semestre 2 - Ordinaire'
  | 'Semestre 2 - Rattrapage';

export type RDCSubscriptionStatus = 'En Essai' | 'Actif' | 'Expiré' | 'Bloqué';
export type RDCPlanDuration = 'Mensuel' | 'Annuel';
export type RDCFontSize = 'petit' | 'normal' | 'grand' | 'tres_grand';

export interface RDCExamSettings {
  exetatEnabled: boolean;
  exetatSessionYear: string;
  exetatCenterCode: string;
  tenasospEnabled: boolean;
  tenasospSessionYear: string;
  tenasospCenterCode: string;
}

export interface RDCSchool {
  id: string;
  name: string;
  shortName: string;
  kind: RDCEstablishmentKind;
  city: string;
  commune: string;
  address: string;
  phone: string;
  email: string;
  logoText: string;
  slogan: string;
  registrationFeeUSD: number;
  registrationFeeCDF: number;
  installFeePaid: boolean;
  installFeeAmountUSD: number;
  exams: RDCExamSettings;
}

export interface RDCUserAccount {
  id: string;
  schoolId: string; // 'all' for Pasteur Josué
  role: RDCRole;
  fullName: string;
  identifier: string;
  password: string;
  linkedStudentId?: string;
  linkedTeacherId?: string;
  blocked?: boolean;
}

export interface RDCClass {
  id: string;
  schoolId: string;
  name: string;
  level: string;
  trimesterFeeUSD: number;
  registrationFeeUSD?: number;
  isExetatClass?: boolean;
  isTenasospClass?: boolean;
  isFinalistLmd?: boolean;
}

export interface RDCSubject {
  id: string;
  schoolId: string;
  classId: string;
  name: string;
  coefficient: number;
  teacherName: string;
}

export interface RDCQuarterFee {
  trimester: RDCTrimester;
  dueUSD: number;
  paidUSD: number;
  dueDate: string; // ISO YYYY-MM-DD
  markedLate?: boolean;
}

export interface RDCStudent {
  id: string;
  schoolId: string;
  establishmentName?: string;
  matricule: string;
  firstName: string;
  lastName: string;
  gender: 'M' | 'F';
  birthDate: string;
  classId: string;
  filiere?: string;
  academicYear: string;
  parentName: string;
  parentPhone: string;
  enrollmentDate: string;
  registrationStatus: 'En attente' | 'Validée';
  registrationFeeDueUSD: number;
  registrationFeePaidUSD: number;
  status: 'En attente' | 'Actif';
  quarterFees: RDCQuarterFee[];
}

export interface RDCTransaction {
  id: string;
  schoolId: string;
  type: 'recette' | 'depense';
  category: "Frais d'inscription" | 'Frais scolaires (Trimestre)' | 'Autre recette' | 'Salaires' | 'Fonctionnement' | 'Équipement';
  trimester?: RDCTrimester;
  description: string;
  studentId?: string;
  paidCurrency: RDCCurrency;
  amountInput: number; // amount in paidCurrency
  amountUSD: number;
  amountCDF: number;
  exchangeRate: number; // CDF per 1 USD at payment time
  paymentMethod: RDCPaymentMethod;
  payerPhone?: string;
  transactionCode?: string;
  date: string;
  receiptNumber: string;
}

export interface RDCGradeEntry {
  id: string;
  schoolId: string;
  studentId: string;
  subjectId: string;
  classId: string;
  period: RDCExamPeriod;
  devoir1: number;
  devoir2: number;
  examen: number;
}

export interface RDCSubscription {
  id: string;
  schoolId?: string;
  schoolName: string;
  kind: RDCEstablishmentKind;
  city: string;
  directorName: string;
  phone: string;
  planDuration: RDCPlanDuration;
  monthlyPriceUSD: number;
  annualPriceUSD: number;
  installFeePaid: boolean;
  installFeeAmountUSD: number;
  trialStartDate: string;
  trialEndDate: string;
  paidEndDate?: string;
  status: RDCSubscriptionStatus;
}

export interface RDCAppDatabase {
  exchangeRate: number; // Default 2267 CDF for 1 USD
  schools: RDCSchool[];
  users: RDCUserAccount[];
  classes: RDCClass[];
  subjects: RDCSubject[];
  students: RDCStudent[];
  transactions: RDCTransaction[];
  grades: RDCGradeEntry[];
  subscriptions: RDCSubscription[];
}

export type RDCTab =
  | 'dashboard'
  | 'students'
  | 'finances'
  | 'grades'
  | 'settings'
  | 'subscriptions';

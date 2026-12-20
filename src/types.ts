export type UserRole =
  | 'super_admin'
  | 'recteur'
  | 'secretaire'
  | 'comptable'
  | 'enseignant'
  | 'etudiant'
  | 'parent';

export type TermPeriod =
  | 'Trimestre 1'
  | 'Trimestre 2'
  | 'Trimestre 3'
  | 'Semestre 1 - Ordinaire'
  | 'Semestre 1 - Rattrapage'
  | 'Semestre 2 - Ordinaire'
  | 'Semestre 2 - Rattrapage';

export type LmdSemester = 'Semestre 1' | 'Semestre 2';
export type LmdSession = 'Ordinaire' | 'Rattrapage';
export type LmdMention = 'Validé' | 'Rattrapage' | 'Échoué';

export type AttendanceStatus = 'Présent' | 'Absent' | 'Retard' | 'Excusé';

export type DayOfWeek = 'Lundi' | 'Mardi' | 'Mercredi' | 'Jeudi' | 'Vendredi' | 'Samedi';

export interface School {
  id: string;
  name: string;
  shortName: string;
  type: string;
  city: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  slogan: string;
  description: string;
  programs: string[];
  heroImage: string;
  logoText: string;
  directorName: string;
  foundedYear: number;
  hours: string;
  registrationFee?: number;
  installFeePaid?: boolean;
  installFeeAmount?: number;
}

export interface UserAccount {
  id: string;
  schoolId: string; // 'all' for Super Admin or specific school ID
  role: UserRole;
  fullName: string;
  identifier: string;
  password: string;
  linkedStudentId?: string;
  linkedTeacherId?: string;
  blocked?: boolean;
}

export interface SchoolClass {
  id: string;
  schoolId: string;
  name: string;
  level: string;
  capacity: number;
  annualFee: number;
  registrationFee?: number;
}

export interface Subject {
  id: string;
  schoolId: string;
  classId: string;
  name: string;
  coefficient: number;
  weeklyHours: number;
  teacherId: string;
}

export interface Teacher {
  id: string;
  schoolId: string;
  fullName: string;
  specialty: string;
  phone: string;
  email: string;
  monthlySalary: number;
  salaryPaidThisMonth: boolean;
  hireDate: string;
}

export interface Student {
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
  academicYear?: string;
  photo?: string;
  parentName: string;
  parentPhone: string;
  allergies?: string;
  authorizedPickup?: string;
  totalFeeDue: number;
  totalFeePaid: number;
  enrollmentDate: string;
  status: 'Actif' | 'Suspendu' | 'En attente';
  registrationStatus?: 'En attente' | 'Validée';
  registrationFeeDue?: number;
  registrationFeePaid?: number;
}

export interface Transaction {
  id: string;
  schoolId: string;
  type: 'recette' | 'depense';
  category: string;
  description: string;
  amount: number;
  date: string;
  studentId?: string;
  paymentMethod:
    | 'Espèces'
    | 'MTN MoMo'
    | 'Airtel Money'
    | 'Virement bancaire'
    | 'Mobile Money';
  receiptNumber: string;
}

export interface GradeEntry {
  id: string;
  schoolId: string;
  studentId: string;
  subjectId: string;
  classId: string;
  term: TermPeriod;
  devoir1: number;
  devoir2: number;
  composition: number;
}

export interface ScheduleSlot {
  id: string;
  schoolId: string;
  classId: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  subjectId: string;
  teacherId: string;
  room: string;
}

export interface AttendanceRecord {
  id: string;
  schoolId: string;
  studentId: string;
  classId: string;
  date: string;
  status: AttendanceStatus;
  note?: string;
}

export type RegistrationPaymentMethod =
  | 'Espèces'
  | 'MTN MoMo'
  | 'Airtel Money'
  | 'Virement bancaire'
  | 'Mobile Money'
  | 'Virement';

export interface OnlineApplication {
  id: string;
  schoolId: string;
  establishmentName?: string;
  desiredClassId: string;
  filiere?: string;
  academicYear?: string;
  firstName: string;
  lastName: string;
  gender: 'M' | 'F';
  birthDate: string;
  previousSchool: string;
  parentName: string;
  parentPhone: string;
  email: string;
  registrationFeePaid?: number;
  tuitionFee?: number;
  paymentMethod?: RegistrationPaymentMethod;
  photo?: string;
  submittedAt: string;
  status: 'En attente' | 'Validée' | 'Approuvée' | 'Refusée';
  linkedStudentId?: string;
}

export type EstablishmentCategory = 'Préscolaire' | 'École' | 'Institut' | 'Université';

export interface ContactRequest {
  id: string;
  directorName: string;
  phone: string;
  schoolName: string;
  city: string;
  establishmentType: EstablishmentCategory;
  estimatedStudents: string;
  message: string;
  offerSummary?: string;
  status?: 'Nouvelle' | 'Contacté';
  createdAt: string;
}

export type SubscriptionPlanDuration = 'Mensuel' | 'Annuel' | 'Trimestriel' | '9 mois';
export type SubscriptionInstallStatus = 'Payé' | 'Non payé';
export type SubscriptionStatus = 'En Essai' | 'Actif' | 'Expiré' | 'Bloqué' | 'En attente';

export interface SchoolSubscription {
  id: string;
  schoolId?: string; // Lien vers l'établissement si présent dans UnivPro
  schoolName: string;
  establishmentType: EstablishmentCategory;
  directorName: string;
  phone: string;
  planDuration: SubscriptionPlanDuration;
  studentCount: number;
  monthlyAmount: number;
  installFeeStatus: SubscriptionInstallStatus;
  installFeeAmount?: number;
  startDate: string;
  endDate: string;
  trialStartDate?: string;
  trialEndDate?: string;
  paidEndDate?: string;
  status: SubscriptionStatus;
}

export interface AppDatabase {
  schools: School[];
  users: UserAccount[];
  classes: SchoolClass[];
  subjects: Subject[];
  teachers: Teacher[];
  students: Student[];
  transactions: Transaction[];
  grades: GradeEntry[];
  scheduleSlots: ScheduleSlot[];
  attendance: AttendanceRecord[];
  applications: OnlineApplication[];
  contactRequests?: ContactRequest[];
  subscriptions?: SchoolSubscription[];
}

export type DashboardTab =
  | 'dashboard'
  | 'students'
  | 'teachers'
  | 'classes'
  | 'finances'
  | 'payments'
  | 'receipts'
  | 'expenses'
  | 'grades'
  | 'schedule'
  | 'attendance'
  | 'applications'
  | 'accounts'
  | 'schools'
  | 'subscriptions';

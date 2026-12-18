export type UserRole =
  | 'super_admin'
  | 'recteur'
  | 'secretaire'
  | 'comptable'
  | 'enseignant'
  | 'etudiant';

export type TermPeriod = 'Trimestre 1' | 'Trimestre 2' | 'Trimestre 3';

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
}

export interface SchoolClass {
  id: string;
  schoolId: string;
  name: string;
  level: string;
  capacity: number;
  annualFee: number;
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
  totalFeeDue: number;
  totalFeePaid: number;
  enrollmentDate: string;
  status: 'Actif' | 'Suspendu';
  registrationStatus?: 'En attente' | 'Validée';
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
  paymentMethod: 'Espèces' | 'Mobile Money' | 'Virement bancaire';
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

export type RegistrationPaymentMethod = 'Espèces' | 'Mobile Money' | 'Virement';

export interface OnlineApplication {
  id: string;
  schoolId: string;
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
}

export type EstablishmentCategory = 'École' | 'Institut' | 'Université';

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

export type SubscriptionPlanDuration = 'Mensuel' | 'Trimestriel' | '9 mois';
export type SubscriptionInstallStatus = 'Payé' | 'Non payé';
export type SubscriptionStatus = 'En attente' | 'Actif' | 'Expiré' | 'Bloqué';

export interface SchoolSubscription {
  id: string;
  schoolId?: string; // Lien vers l'établissement si présent dans UnivPro
  schoolName: string;
  establishmentType: 'École' | 'Institut';
  directorName: string;
  phone: string;
  planDuration: SubscriptionPlanDuration;
  studentCount: number;
  monthlyAmount: number;
  installFeeStatus: SubscriptionInstallStatus;
  startDate: string;
  endDate: string;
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

export type EstablishmentType = 'ecole' | 'universite' | 'institut' | 'prescolaire';

export type LoginCategory = 'ecole' | 'universite' | 'prescolaire';

export type UserRole =
  | 'super_admin'
  | 'recteur'
  | 'directeur'
  | 'secretaire'
  | 'comptable'
  | 'enseignant'
  | 'parent'
  | 'eleve'
  | 'etudiant';

export type LoginRoleChoice = 'parent' | 'eleve' | 'prof' | 'admin';

export interface AuthSession {
  role: UserRole;
  identifier: string;
  displayName: string;
  schoolId: string;
  studentIds?: string[];
  studentId?: string;
  teacherId?: string;
  familyKey?: string;
}

export type CityName = 'Brazzaville' | 'Pointe-Noire' | 'Dolisie';

export type PaymentStatus = 'paye' | 'en_retard' | 'partiel';

export type PaymentCategory =
  | 'scolarite'
  | 'inscription'
  | 'cantine'
  | 'bus'
  | 'fournitures';

export type MobileMoneyProvider = 'Airtel Money' | 'MTN MoMo' | 'Espèces' | 'Virement';

export type PlanCycle = 'mensuel' | 'trimestriel' | 'annuel';

export interface School {
  id: string;
  name: string;
  type: EstablishmentType;
  city: CityName;
  district: string;
  address: string;
  directorName: string;
  directorPhone: string;
  studentCount: number;
  teacherCount: number;
  installPrice: number;
  monthlyFee: number;
  quarterlyFee: number;
  annualFee: number;
  planCycle: PlanCycle;
  status: 'Actif' | 'En retard' | 'Expiré' | 'Essai gratuit 14 jours' | 'Bloqué' | 'En attente';
  commissionRate: number;
  paidThisMonth: number;
  expectedThisMonth: number;
  avgGrade: number;
  examPassRate: number;
  subscriptionStart: string;
  subscriptionEnd: string;
  whatsappMain: string;
  accentColor: string;
  coverImage?: string;
}

export interface MedicalRecord {
  bloodGroup: string;
  allergies: string;
  chronicIllness: string;
  emergencyContactName: string;
  emergencyPhone: string;
  notes: string;
}

export interface YearHistory {
  year: string;
  className: string;
  average: number;
  rank: string;
  decision: string;
}

export interface Student {
  id: string;
  matricule: string;
  schoolId: string;
  firstName: string;
  lastName: string;
  gender: 'M' | 'F';
  birthDate: string;
  birthPlace: string;
  photoUrl: string;
  classId: string;
  className: string;
  parentName: string;
  parentPhone: string;
  parentEmail: string;
  siblingGroupId?: string;
  siblingOrder?: number;
  address: string;
  scholarship: boolean;
  scholarshipReason?: string;
  scholarshipAmount?: number;
  preRegisteredNextYear: boolean;
  examCandidate?: 'BEPC' | 'BAC' | 'Licence' | 'BTS' | null;
  canteenSubscribed: boolean;
  busSubscribed: boolean;
  tuitionStatus: PaymentStatus;
  medical: MedicalRecord;
  history: YearHistory[];
  transferLog?: Array<{
    date: string;
    fromSchool: string;
    fromCity: CityName;
    toSchool: string;
    toCity: CityName;
    reason: string;
  }>;
  status: 'Actif' | 'Transféré' | 'Pré-inscrit';
  enrolledAt: string;
}

export interface TeacherEvaluation {
  id: string;
  date: string;
  punctuality: number;
  pedagogy: number;
  discipline: number;
  comment: string;
}

export interface TeacherSupply {
  id: string;
  teacherId: string;
  item: string;
  quantity: number;
  date: string;
  note?: string;
}

export interface TeacherLeave {
  id: string;
  teacherId: string;
  date: string;
  reason: string;
  replacementName: string;
  status: 'En cours' | 'Validé' | 'Terminé';
}

export interface Teacher {
  id: string;
  schoolId: string;
  firstName: string;
  lastName: string;
  title: string;
  subject: string;
  phone: string;
  email: string;
  photoUrl: string;
  baseSalary: number;
  salaryAdvance: number;
  lastPaidMonth: string;
  isOnLeaveToday: boolean;
  replacementName?: string;
  classes: string[];
  votesCount: number;
  evaluations: TeacherEvaluation[];
}

export interface Classroom {
  id: string;
  schoolId: string;
  name: string;
  level: string;
  roomId: string;
  roomName: string;
  mainTeacherId: string;
  whatsappGroupUrl: string;
  monthlyTuition: number;
  capacity: number;
  suppliesList: string[];
}

export interface SchoolRoom {
  id: string;
  schoolId: string;
  name: string;
  capacity: number;
  status: 'Libre' | 'Occupée' | 'À réparer';
  equipment: string;
}

export interface GradeEntry {
  id: string;
  studentId: string;
  classId: string;
  subject: string;
  trimester: 1 | 2 | 3;
  score: number;
  coef: number;
  type: 'Devoir' | 'Interrogation' | 'Examen';
  date: string;
  teacherName: string;
  comment?: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  classId: string;
  date: string;
  type: 'absent' | 'retard' | 'present';
  arrivalTime?: string;
  reason?: string;
  justified: boolean;
  notifiedParent: boolean;
}

export interface PaymentRecord {
  id: string;
  receiptNo: string;
  studentId: string;
  schoolId: string;
  monthLabel: string;
  category: PaymentCategory;
  baseAmount: number;
  discountPercent: number;
  discountReason?: string;
  amount: number;
  paidAmount: number;
  status: PaymentStatus;
  method: MobileMoneyProvider;
  reference?: string;
  paidAt?: string;
  dueDate: string;
}

export interface BehaviorNote {
  id: string;
  studentId: string;
  date: string;
  type: 'positif' | 'avertissement' | 'grave';
  note: string;
  author: string;
}

export interface InfirmaryRecord {
  id: string;
  studentId: string;
  date: string;
  time: string;
  symptom: string;
  action: string;
  parentCalled: boolean;
  parentCalledAt?: string;
  handledBy: string;
}

export interface DetentionRecord {
  id: string;
  studentId: string;
  scheduledDate: string;
  dayLabel: string;
  reason: string;
  duration: string;
  status: 'Programmée' | 'Effectuée' | 'Annulée';
}

export interface HomeworkItem {
  id: string;
  classId: string;
  className: string;
  subject: string;
  teacherId: string;
  teacherName: string;
  title: string;
  description: string;
  dueDate: string;
  kind: 'Devoir' | 'Examen';
  photoDataUrl?: string;
  photoCaption?: string;
  studentChecks: Record<string, boolean>;
}

export interface ScheduleSlot {
  id: string;
  classId: string;
  className: string;
  day: 'Lundi' | 'Mardi' | 'Mercredi' | 'Jeudi' | 'Vendredi' | 'Samedi';
  startTime: string;
  endTime: string;
  subject: string;
  teacherId: string;
  teacherName: string;
  roomName: string;
}

export interface SchoolEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  type: 'remise_bulletins' | 'reunion' | 'rappel_minerval' | 'concours' | 'anniversaire';
  description: string;
}

export interface ChatMessage {
  id: string;
  threadKey: string;
  studentId: string;
  senderRole: 'parent' | 'enseignant' | 'directeur' | 'secretaire';
  senderName: string;
  text: string;
  sentAt: string;
  read: boolean;
}

export interface OnlineRegistration {
  id: string;
  submittedAt: string;
  studentFirstName: string;
  studentLastName: string;
  birthDate: string;
  desiredClass: string;
  parentName: string;
  parentPhone: string;
  previousSchool: string;
  canteen: boolean;
  bus: boolean;
  status: 'En attente' | 'Validée' | 'Refusée';
  duplicateWarning?: string;
  offlineCreated?: boolean;
}

export interface RepairItem {
  id: string;
  schoolId: string;
  title: string;
  location: string;
  urgency: 'Urgent' | 'Normal' | 'Faible';
  status: 'À faire' | 'En cours' | 'Réparé';
  estimatedCost: number;
  reportedAt: string;
  reportedBy: string;
}

export interface InterSchoolMatch {
  id: string;
  title: string;
  date: string;
  category: string;
  schoolAName: string;
  schoolAScore: number;
  schoolBName: string;
  schoolBScore: number;
  location: string;
  status: 'À venir' | 'Terminé';
}

export interface OfflineQueueItem {
  id: string;
  action: string;
  createdAt: string;
}

export interface ScolaProState {
  version: number;
  activeSchoolId: string;
  superAdminPassword: string; // initial "1234", modifiable inside CEO ADM
  superAdminRecoveryEmail: string;
  schools: School[];
  students: Student[];
  teachers: Teacher[];
  teacherSupplies: TeacherSupply[];
  teacherLeaves: TeacherLeave[];
  classes: Classroom[];
  rooms: SchoolRoom[];
  grades: GradeEntry[];
  attendance: AttendanceRecord[];
  payments: PaymentRecord[];
  behaviorNotes: BehaviorNote[];
  infirmary: InfirmaryRecord[];
  detentions: DetentionRecord[];
  homework: HomeworkItem[];
  schedule: ScheduleSlot[];
  events: SchoolEvent[];
  chatMessages: ChatMessage[];
  onlineRegistrations: OnlineRegistration[];
  repairs: RepairItem[];
  competitions: InterSchoolMatch[];
  votedTeacherIds: Record<string, string>;
  offlineMode: boolean;
  offlineQueue: OfflineQueueItem[];
  lastSyncedAt: string;
}

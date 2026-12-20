import React from 'react';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  BookOpen,
  Calendar,
  ClipboardCheck,
  FileCheck2,
  GraduationCap,
  Layers,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import type {AppDatabase, DashboardTab, School, UserAccount} from '../../types';
import {formatDateFR, formatFCFA} from '../../utils/pdfGenerator';
import {getTeacherClassIds, isPreschoolSchool} from '../../utils/storage';
import {ParentPreschoolDashboard} from './ParentPreschoolDashboard';

interface DashboardViewProps {
  db: AppDatabase;
  currentUser: UserAccount;
  activeSchool: School;
  isSuperAdminAllMode: boolean;
  onNavigateTab: (tab: DashboardTab) => void;
  onSelectSchoolFilter: (schoolId: string) => void;
  onToggleContactStatus?: (contactId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  db,
  currentUser,
  activeSchool,
  onNavigateTab,
}) => {
  const role = currentUser.role;
  const schoolId = activeSchool.id;
  const isPreschool = isPreschoolSchool(activeSchool);

  const students = db.students.filter((s) => s.schoolId === schoolId);
  const teachers = db.teachers.filter((t) => t.schoolId === schoolId);
  const classes = db.classes.filter((c) => c.schoolId === schoolId);
  const transactions = db.transactions.filter((tr) => tr.schoolId === schoolId);
  const pendingApps = db.applications.filter(
    (a) => a.schoolId === schoolId && a.status === 'En attente'
  );
  const validatedApps = db.applications.filter(
    (a) =>
      a.schoolId === schoolId &&
      (a.status === 'Validée' || a.status === 'Approuvée')
  );

  const totalRecettes = transactions
    .filter((t) => t.type === 'recette')
    .reduce((acc, t) => acc + t.amount, 0);
  const totalDepenses = transactions
    .filter((t) => t.type === 'depense')
    .reduce((acc, t) => acc + t.amount, 0);
  const soldeNet = totalRecettes - totalDepenses;

  const maxFinance = Math.max(totalRecettes, totalDepenses, 1);
  const recettesPct = Math.round((totalRecettes / maxFinance) * 100);
  const depensesPct = Math.round((totalDepenses / maxFinance) * 100);

  // =========================================================================
  // 0. VUE PARENT PRÉSCOLAIRE (Compartiment dédié 100% lecture seule)
  // =========================================================================
  if (role === 'parent') {
    return (
      <ParentPreschoolDashboard
        db={db}
        currentUser={currentUser}
        activeSchool={activeSchool}
        onNavigateTab={onNavigateTab}
      />
    );
  }

  // =========================================================================
  // 1. VUE ÉTUDIANT (100% LECTURE SEULE — Strictement son propre dossier)
  // =========================================================================
  if (role === 'etudiant') {
    const student = currentUser.linkedStudentId
      ? db.students.find((s) => s.id === currentUser.linkedStudentId)
      : undefined;
    if (!student) {
      return (
        <div className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-8 text-center space-y-2">
          <h2 className="text-xl font-bold text-[#FFFFFF]">
            Dossier étudiant en attente
          </h2>
          <p className="text-sm text-[#CBD5E1]">
            Votre compte n'est pas encore lié à une fiche étudiante. Contactez le secrétariat.
          </p>
        </div>
      );
    }

    const studentClass = classes.find((c) => c.id === student.classId);
    const remaining = Math.max(0, student.totalFeeDue - student.totalFeePaid);
    const myAttendance = db.attendance.filter((a) => a.studentId === student.id);
    const presents = myAttendance.filter((a) => a.status === 'Présent').length;

    return (
      <div className="space-y-6">
        <div className="bg-[#000000] text-[#FFFFFF] rounded-2xl p-6 border-b-4 border-[#D4AF37]">
          <div className="text-xs font-medium text-[#FACC15]">
            Espace Étudiant · {student.establishmentName || activeSchool.shortName}
          </div>
          <h2 className="text-2xl font-bold mt-1">
            Bonjour, {student.firstName} {student.lastName}
          </h2>
          <p className="text-sm text-[#CBD5E1] mt-1">
            Classe : {studentClass?.name ?? '—'}
            {student.filiere ? ` · ${student.filiere}` : ''} · Matricule :{' '}
            <span className="font-mono text-[#FACC15]">{student.matricule}</span>
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => onNavigateTab('finances')}
            className="text-left bg-[#111111] rounded-2xl p-5 border border-[#D4AF37]/50 hover:border-[#FACC15] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#CBD5E1]">
                Mes paiements
              </span>
              <Wallet className="w-5 h-5 text-[#FACC15]" />
            </div>
            <div className="text-xl font-bold text-[#FFFFFF] mt-2 tabular-nums">
              {formatFCFA(student.totalFeePaid)}
            </div>
            <div className="text-xs text-[#CBD5E1] mt-1 tabular-nums">
              Reste à payer : {formatFCFA(remaining)}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('grades')}
            className="text-left bg-[#111111] rounded-2xl p-5 border border-[#D4AF37]/50 hover:border-[#FACC15] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#CBD5E1]">
                Notes &amp; Bulletin
              </span>
              <BookOpen className="w-5 h-5 text-[#FACC15]" />
            </div>
            <div className="text-xl font-bold text-[#FFFFFF] mt-2">
              Consulter
            </div>
            <div className="text-xs text-[#FACC15] font-medium mt-1">
              Lecture seule &amp; bulletin PDF
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('attendance')}
            className="text-left bg-[#111111] rounded-2xl p-5 border border-[#D4AF37]/50 hover:border-[#FACC15] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#CBD5E1]">
                Mes Présences
              </span>
              <UserCheck className="w-5 h-5 text-[#FACC15]" />
            </div>
            <div className="text-xl font-bold text-[#FFFFFF] mt-2 tabular-nums">
              {presents} / {myAttendance.length} séances
            </div>
            <div className="text-xs text-[#CBD5E1] mt-1">
              Voir l'assiduité et les cours
            </div>
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. VUE ENSEIGNANT (Strictement : Mes Classes, Mes Élèves, Notes & Bulletins, Mon Emploi du temps — AUCUNE donnée financière / recette / dépense / inscription)
  // =========================================================================
  if (role === 'enseignant') {
    const teacherId = currentUser.linkedTeacherId;
    const teacherClassIds = getTeacherClassIds(
      teacherId,
      schoolId,
      db.subjects,
      db.scheduleSlots
    );
    const myClasses = classes.filter((c) => teacherClassIds.includes(c.id));
    const myStudents = students.filter((s) => teacherClassIds.includes(s.classId));
    const mySubjects = db.subjects.filter(
      (sub) => sub.schoolId === schoolId && sub.teacherId === teacherId
    );
    const mySchedule = db.scheduleSlots.filter(
      (sl) => sl.schoolId === schoolId && sl.teacherId === teacherId
    );

    return (
      <div className="space-y-6">
        <div className="bg-[#000000] text-[#FFFFFF] rounded-2xl p-5 sm:p-6 border-b-4 border-[#D4AF37]">
          <div className="text-xs font-medium text-[#FACC15]">
            Espace Enseignant · {activeSchool.shortName}
          </div>
          <h2 className="text-xl sm:text-2xl font-bold mt-1">{currentUser.fullName}</h2>
          <p className="text-xs sm:text-sm text-[#CBD5E1] mt-1">
            {isPreschool
              ? 'Accès pédagogique : Mes Sections, Mes Enfants, Suivi & Éveil et Mon Emploi du temps'
              : 'Accès pédagogique : Mes Classes, Mes Élèves, Notes & Bulletins et Mon Emploi du temps'}
          </p>
        </div>

        {/* 4 cartes pédagogiques uniquement — AUCUNE donnée financière */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => onNavigateTab('classes')}
            className="text-left bg-[#111111] rounded-2xl p-4 sm:p-5 border border-[#D4AF37]/50 hover:border-[#FACC15] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-[#CBD5E1]">
              <span className="text-xs font-semibold">
                {isPreschool ? 'Mes Sections' : 'Mes Classes'}
              </span>
              <Layers className="w-4 h-4 text-[#FACC15]" />
            </div>
            <div className="text-2xl sm:text-3xl font-bold text-[#FFFFFF] mt-2 tabular-nums">
              {myClasses.length}
            </div>
            <div className="text-xs text-[#FACC15] mt-1 font-medium">
              {isPreschool ? 'Voir mes sections' : 'Voir mes classes'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('students')}
            className="text-left bg-[#111111] rounded-2xl p-4 sm:p-5 border border-[#D4AF37]/50 hover:border-[#FACC15] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-[#CBD5E1]">
              <span className="text-xs font-semibold">
                {isPreschool ? "Nombre d'enfants" : 'Mes Élèves'}
              </span>
              <GraduationCap className="w-4 h-4 text-[#FACC15]" />
            </div>
            <div className="text-2xl sm:text-3xl font-bold text-[#FFFFFF] mt-2 tabular-nums">
              {myStudents.length}
            </div>
            <div className="text-xs text-[#FACC15] mt-1 font-medium">
              {isPreschool ? 'Liste de mes sections' : 'Liste de mes classes'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('grades')}
            className="text-left bg-[#111111] rounded-2xl p-4 sm:p-5 border border-[#D4AF37]/50 hover:border-[#FACC15] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-[#CBD5E1]">
              <span className="text-xs font-semibold">Notes &amp; Bulletins</span>
              <BookOpen className="w-4 h-4 text-[#FACC15]" />
            </div>
            <div className="text-2xl sm:text-3xl font-bold text-[#FFFFFF] mt-2 tabular-nums">
              {mySubjects.length}
            </div>
            <div className="text-xs text-[#FACC15] mt-1 font-medium">
              Saisir les notes
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('schedule')}
            className="text-left bg-[#111111] rounded-2xl p-4 sm:p-5 border border-[#D4AF37]/50 hover:border-[#FACC15] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-[#CBD5E1]">
              <span className="text-xs font-semibold">Mon Emploi du temps</span>
              <Calendar className="w-4 h-4 text-[#FACC15]" />
            </div>
            <div className="text-2xl sm:text-3xl font-bold text-[#FFFFFF] mt-2 tabular-nums">
              {mySchedule.length}
            </div>
            <div className="text-xs text-[#FACC15] mt-1 font-medium">
              Séances programmées
            </div>
          </button>
        </div>

        {/* Mes Classes & Matières enseignées */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#FFFFFF]">
                Mes Classes &amp; Matières
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab('grades')}
                className="text-xs font-bold text-[#FACC15] hover:underline cursor-pointer"
              >
                Saisir notes
              </button>
            </div>
            {myClasses.length === 0 ? (
              <p className="text-sm text-[#CBD5E1] py-4 text-center">
                Aucune classe attribuée pour le moment.
              </p>
            ) : (
              <div className="space-y-2.5">
                {myClasses.map((cls) => {
                  const count = myStudents.filter((s) => s.classId === cls.id).length;
                  const subs = mySubjects.filter((s) => s.classId === cls.id);
                  return (
                    <div
                      key={cls.id}
                      className="p-3.5 rounded-xl bg-[#000000] border border-[#D4AF37]/50 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="font-bold text-sm text-[#FFFFFF]">
                          {cls.name}
                        </div>
                        <div className="text-xs text-[#CBD5E1] mt-0.5">
                          {subs.map((s) => s.name).join(' · ') || cls.level}
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#000000] text-[#FACC15] text-xs font-bold tabular-nums shrink-0">
                        {count} élève{count > 1 ? 's' : ''}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#FFFFFF]">
                Mon Emploi du temps
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab('schedule')}
                className="text-xs font-bold text-[#FACC15] hover:underline cursor-pointer"
              >
                Tout voir
              </button>
            </div>
            {mySchedule.length === 0 ? (
              <p className="text-sm text-[#CBD5E1] py-4 text-center">
                Aucun créneau programmé.
              </p>
            ) : (
              <div className="divide-y divide-[#D4AF37]/25">
                {mySchedule.map((slot) => {
                  const cls = classes.find((c) => c.id === slot.classId);
                  const sub = mySubjects.find((s) => s.id === slot.subjectId);
                  return (
                    <div key={slot.id} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-semibold text-sm text-[#FFFFFF]">
                          {sub?.name ?? 'Cours'} · {cls?.name ?? ''}
                        </div>
                        <div className="text-xs text-[#CBD5E1] mt-0.5">
                          {slot.day} · {slot.room}
                        </div>
                      </div>
                      <span className="text-xs font-bold text-[#FACC15] tabular-nums">
                        {slot.startTime} - {slot.endTime}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. VUE SECRÉTAIRE (Strictement : Inscriptions, Liste des Élèves — AUCUNE finance / note / salaire)
  // =========================================================================
  if (role === 'secretaire') {
    return (
      <div className="space-y-6">
        <div className="bg-[#000000] text-[#FFFFFF] rounded-2xl p-5 sm:p-6 border-b-4 border-[#D4AF37]">
          <div className="text-xs font-medium text-[#FACC15]">
            Secrétariat · {activeSchool.shortName}
          </div>
          <h2 className="text-xl sm:text-2xl font-bold mt-1">{activeSchool.name}</h2>
          <p className="text-xs sm:text-sm text-[#CBD5E1] mt-1">
            {isPreschool
              ? "Inscriptions des enfants, fiches parentales et recherche dans le préscolaire"
              : "Inscriptions des élèves, dossiers et recherche dans l'établissement"}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => onNavigateTab('students')}
            className="text-left bg-[#111111] rounded-2xl p-5 border border-[#D4AF37]/50 hover:border-[#FACC15] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-[#CBD5E1]">
              <span className="text-xs font-semibold">
                {isPreschool ? "Nombre d'enfants" : 'Élèves / Étudiants'}
              </span>
              <GraduationCap className="w-4 h-4 text-[#FACC15]" />
            </div>
            <div className="text-3xl font-bold text-[#FFFFFF] mt-2 tabular-nums">
              {students.length}
            </div>
            <div className="text-xs text-[#FACC15] mt-1 font-medium">
              {isPreschool
                ? 'Consulter et modifier les fiches enfants'
                : 'Consulter et modifier les dossiers'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('applications')}
            className="text-left bg-[#111111] rounded-2xl p-5 border border-[#D4AF37]/50 hover:border-[#FACC15] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-[#CBD5E1]">
              <span className="text-xs font-semibold">Inscriptions en attente</span>
              <FileCheck2 className="w-4 h-4 text-[#FACC15]" />
            </div>
            <div className="text-3xl font-bold text-[#FACC15] mt-2 tabular-nums">
              {pendingApps.length}
            </div>
            <div className="text-xs text-[#CBD5E1] mt-1">
              Dossiers à valider
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('applications')}
            className="text-left bg-[#111111] rounded-2xl p-5 border border-[#D4AF37]/50 hover:border-[#FACC15] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-[#CBD5E1]">
              <span className="text-xs font-semibold">Inscriptions validées</span>
              <UserCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-3xl font-bold text-emerald-400 mt-2 tabular-nums">
              {validatedApps.length}
            </div>
            <div className="text-xs text-[#CBD5E1] mt-1">
              Inscrire un nouvel élève
            </div>
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4. VUE COMPTABLE (Strictement : Recettes, Dépenses, Paiements, Solde net, Retards de paiement)
  // =========================================================================
  if (role === 'comptable') {
    const unpaidStudents = students.filter((s) => s.totalFeeDue > s.totalFeePaid);
    const totalUnpaidAmount = unpaidStudents.reduce(
      (acc, s) => acc + Math.max(0, s.totalFeeDue - s.totalFeePaid),
      0
    );

    return (
      <div className="space-y-6">
        <div className="bg-[#000000] text-[#FFFFFF] rounded-2xl p-5 sm:p-6 border-b-4 border-[#D4AF37]">
          <div className="text-xs font-medium text-[#FACC15]">
            Comptabilité · {activeSchool.shortName}
          </div>
          <h2 className="text-xl sm:text-2xl font-bold mt-1">{activeSchool.name}</h2>
          <p className="text-xs sm:text-sm text-[#CBD5E1] mt-1">
            Recettes, dépenses, paiements de scolarité, solde net et retards de paiement
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => onNavigateTab('receipts')}
            className="text-left bg-[#111111] rounded-2xl p-4 sm:p-5 border border-[#D4AF37]/50 hover:border-[#FACC15] cursor-pointer"
          >
            <div className="flex items-center justify-between text-[#CBD5E1]">
              <span className="text-xs font-semibold">Recettes</span>
              <ArrowUpRight className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-lg sm:text-2xl font-bold text-emerald-400 mt-2 tabular-nums">
              {formatFCFA(totalRecettes)}
            </div>
            <div className="text-xs text-[#CBD5E1] mt-1">
              Inscriptions &amp; scolarité
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('expenses')}
            className="text-left bg-[#111111] rounded-2xl p-4 sm:p-5 border border-[#D4AF37]/50 hover:border-[#FACC15] cursor-pointer"
          >
            <div className="flex items-center justify-between text-[#CBD5E1]">
              <span className="text-xs font-semibold">Dépenses</span>
              <ArrowDownRight className="w-4 h-4 text-red-400" />
            </div>
            <div className="text-lg sm:text-2xl font-bold text-red-400 mt-2 tabular-nums">
              {formatFCFA(totalDepenses)}
            </div>
            <div className="text-xs text-[#CBD5E1] mt-1">
              Charges &amp; sorties
            </div>
          </button>

          <div className="bg-[#000000] text-[#FFFFFF] rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between text-[#FACC15]">
              <span className="text-xs font-semibold">Solde net</span>
              <Wallet className="w-4 h-4" />
            </div>
            <div className="text-lg sm:text-2xl font-bold mt-2 tabular-nums">
              {formatFCFA(soldeNet)}
            </div>
            <div className="text-xs text-[#CBD5E1] mt-1">Trésorerie nette</div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('payments')}
            className="text-left bg-[#111111] rounded-2xl p-4 sm:p-5 border border-[#D4AF37] hover:border-[#FACC15] cursor-pointer"
          >
            <div className="flex items-center justify-between text-[#FACC15]">
              <span className="text-xs font-semibold">Retards de paiement</span>
              <AlertCircle className="w-4 h-4" />
            </div>
            <div className="text-lg sm:text-2xl font-bold text-[#FACC15] mt-2 tabular-nums">
              {unpaidStudents.length} dossier{unpaidStudents.length > 1 ? 's' : ''}
            </div>
            <div className="text-xs text-[#CBD5E1] mt-1 tabular-nums">
              Reste : {formatFCFA(totalUnpaidAmount)}
            </div>
          </button>
        </div>

        {/* Équilibre + Derniers mouvements */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#FFFFFF]">
                Équilibre financier
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab('payments')}
                className="text-xs font-semibold text-[#FACC15] cursor-pointer"
              >
                Suivi Paiements
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                  <span className="text-[#CBD5E1]">Recettes</span>
                  <span className="text-emerald-400 tabular-nums">
                    {formatFCFA(totalRecettes)}
                  </span>
                </div>
                <div className="h-3 rounded-full bg-[#000000] overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full"
                    style={{width: `${recettesPct}%`}}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                  <span className="text-[#CBD5E1]">Dépenses</span>
                  <span className="text-red-400 tabular-nums">
                    {formatFCFA(totalDepenses)}
                  </span>
                </div>
                <div className="h-3 rounded-full bg-[#000000] overflow-hidden">
                  <div
                    className="h-full bg-red-600 rounded-full"
                    style={{width: `${depensesPct}%`}}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[#FFFFFF] flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-[#FACC15]" />
                Derniers mouvements comptables
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab('receipts')}
                className="text-xs font-semibold text-[#FACC15] cursor-pointer"
              >
                Tout voir
              </button>
            </div>
            <div className="divide-y divide-[#D4AF37]/25">
              {transactions.slice(0, 5).map((tr) => (
                <div key={tr.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <div className="font-medium text-[#FFFFFF] truncate">
                      {tr.description}
                    </div>
                    <div className="text-xs text-[#CBD5E1] mt-0.5 tabular-nums">
                      {formatDateFR(tr.date)} · {tr.category} · {tr.paymentMethod}
                    </div>
                  </div>
                  <div
                    className={`font-bold text-sm whitespace-nowrap tabular-nums ${
                      tr.type === 'recette'
                        ? 'text-emerald-400'
                        : 'text-red-400'
                    }`}
                  >
                    {tr.type === 'recette' ? '+' : '-'} {formatFCFA(tr.amount)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 5. VUE RECTEUR / DIRECTEUR (Son établissement uniquement — jamais les autres écoles ni Espace CEO)
  // =========================================================================
  return (
    <div className="space-y-6">
      <div className="bg-[#000000] text-[#FFFFFF] rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-4 border-[#D4AF37]">
        <div>
          <div className="text-xs font-medium text-[#FACC15]">
            {activeSchool.type} · {activeSchool.city}
          </div>
          <h2 className="text-xl sm:text-2xl font-bold mt-1 leading-snug">
            {activeSchool.name}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigateTab('accounts')}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-transparent border border-[#D4AF37]/50 text-[#FACC15] text-xs font-bold hover:bg-[#1A1A1A] transition-colors cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Comptes Équipe</span>
          </button>
          {pendingApps.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigateTab('applications')}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#FACC15] text-[#000000] text-xs font-bold hover:bg-[#EAB308] transition-colors whitespace-nowrap cursor-pointer tabular-nums"
            >
              {pendingApps.length} inscription{pendingApps.length > 1 ? 's' : ''} en attente
            </button>
          )}
        </div>
      </div>

      {/* 4 KPI de l'établissement */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#111111] rounded-2xl p-4 sm:p-5 border border-[#D4AF37]/50">
          <div className="flex items-center justify-between text-[#CBD5E1]">
            <span className="text-xs font-semibold">
              {isPreschool ? "Nombre d'enfants" : 'Étudiants / Élèves'}
            </span>
            <GraduationCap className="w-4 h-4 text-[#FACC15]" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-[#FFFFFF] mt-2 tabular-nums">
            {students.length}
          </div>
          <div className="text-xs text-[#CBD5E1] mt-1 tabular-nums">
            Répartis dans {classes.length} {isPreschool ? 'sections' : 'classes'}
          </div>
        </div>

        <div className="bg-[#111111] rounded-2xl p-4 sm:p-5 border border-[#D4AF37]/50">
          <div className="flex items-center justify-between text-[#CBD5E1]">
            <span className="text-xs font-semibold">
              {isPreschool ? 'Éducateurs' : 'Enseignants'}
            </span>
            <Users className="w-4 h-4 text-[#FACC15]" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-[#FFFFFF] mt-2 tabular-nums">
            {teachers.length}
          </div>
          <div className="text-xs text-[#CBD5E1] mt-1">
            {isPreschool ? 'Équipe éducative active' : 'Corps professoral actif'}
          </div>
        </div>

        <div className="bg-[#111111] rounded-2xl p-4 sm:p-5 border border-[#D4AF37]/50">
          <div className="flex items-center justify-between text-[#CBD5E1]">
            <span className="text-xs font-semibold">Recettes</span>
            <ArrowUpRight className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-lg sm:text-2xl font-bold text-emerald-400 mt-2 tabular-nums">
            {formatFCFA(totalRecettes)}
          </div>
          <div className="text-xs text-[#CBD5E1] mt-1">
            Scolarité &amp; encaissements
          </div>
        </div>

        <div className="bg-[#111111] rounded-2xl p-4 sm:p-5 border border-[#D4AF37]/50">
          <div className="flex items-center justify-between text-[#CBD5E1]">
            <span className="text-xs font-semibold">Dépenses</span>
            <ArrowDownRight className="w-4 h-4 text-red-400" />
          </div>
          <div className="text-lg sm:text-2xl font-bold text-red-400 mt-2 tabular-nums">
            {formatFCFA(totalDepenses)}
          </div>
          <div className="text-xs text-[#CBD5E1] mt-1 tabular-nums">
            Solde net : {formatFCFA(soldeNet)}
          </div>
        </div>
      </div>

      {/* Bilan financier visuel + Dernières transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#FFFFFF]">
              Équilibre financier
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('finances')}
              className="text-xs font-semibold text-[#FFFFFF] hover:text-[#FACC15] cursor-pointer"
            >
              Ouvrir Comptabilité
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span className="text-[#CBD5E1]">Recettes cumulées</span>
                <span className="text-emerald-400 tabular-nums">
                  {formatFCFA(totalRecettes)}
                </span>
              </div>
              <div className="h-3 rounded-full bg-[#000000] overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full"
                  style={{width: `${recettesPct}%`}}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span className="text-[#CBD5E1]">Dépenses cumulées</span>
                <span className="text-red-400 tabular-nums">
                  {formatFCFA(totalDepenses)}
                </span>
              </div>
              <div className="h-3 rounded-full bg-[#000000] overflow-hidden">
                <div
                  className="h-full bg-red-600 rounded-full"
                  style={{width: `${depensesPct}%`}}
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#D4AF37]/50 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#CBD5E1]">
              Solde disponible
            </span>
            <span className="text-base font-bold text-[#FFFFFF] tabular-nums">
              {formatFCFA(soldeNet)}
            </span>
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-[#FFFFFF] flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-[#FACC15]" />
              Derniers mouvements financiers
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('finances')}
              className="text-xs font-semibold text-[#FFFFFF] hover:text-[#FACC15] cursor-pointer"
            >
              Tout voir
            </button>
          </div>

          {transactions.length === 0 ? (
            <p className="text-sm text-[#CBD5E1] py-6 text-center">
              Aucun mouvement enregistré pour le moment.
            </p>
          ) : (
            <div className="divide-y divide-[#D4AF37]/25">
              {transactions.slice(0, 5).map((tr) => (
                <div
                  key={tr.id}
                  className="py-3 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-[#FFFFFF] truncate">
                      {tr.description}
                    </div>
                    <div className="text-xs text-[#CBD5E1] mt-0.5 tabular-nums">
                      {formatDateFR(tr.date)} · {tr.category} · {tr.paymentMethod}
                    </div>
                  </div>
                  <div
                    className={`font-bold text-sm whitespace-nowrap tabular-nums ${
                      tr.type === 'recette'
                        ? 'text-emerald-400'
                        : 'text-red-400'
                    }`}
                  >
                    {tr.type === 'recette' ? '+' : '-'} {formatFCFA(tr.amount)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

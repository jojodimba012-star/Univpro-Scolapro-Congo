import React from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Cake,
  Calendar,
  CheckCircle2,
  CreditCard,
  FileText,
  GraduationCap,
  MessageSquare,
  Phone,
  Stethoscope,
  TrendingDown,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import type { ScolaProState, UserRole } from '../../types';
import {
  buildWhatsAppLink,
  computeClassRanking,
  computeSiblingDiscount,
  computeStudentAverage,
  formatFCFA,
  hasThreeConsecutiveAbsences,
  isBirthdayToday,
} from '../../utils/storage';
import { generateBulletinPDF } from '../../utils/pdfGenerator';
import { Avatar } from '../Avatar';
import { HorizontalBarChart, PaymentDonutChart, ProgressionLineChart } from '../Charts';

interface DashboardViewProps {
  role: UserRole;
  state: ScolaProState;
  selectedChildId: string;
  onSelectChild: (id: string) => void;
  onNavigate: (tab: string) => void;
  onToggleTeacherLeave: (teacherId: string) => void;
  onOpenTeamModal?: () => void;
}

function formatDateFR(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function formatAmountCompact(amount: number): string {
  return Math.round(amount).toLocaleString('fr-FR').replace(/\u202f/g, ' ');
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  role,
  state,
  selectedChildId,
  onSelectChild,
  onNavigate,
  onToggleTeacherLeave,
  onOpenTeamModal,
}) => {
  const school = state.schools.find((s) => s.id === state.activeSchoolId) || state.schools[0];
  const schoolStudents = state.students.filter((s) => s.schoolId === school.id);
  const schoolPayments = state.payments.filter((p) => p.schoolId === school.id);
  const schoolRepairs = state.repairs.filter((r) => r.schoolId === school.id && r.urgency === 'Urgent' && r.status !== 'Réparé');

  const collected = schoolPayments.reduce((acc, p) => acc + p.paidAmount, 0);
  const unpaidAmount = schoolPayments
    .filter((p) => p.status !== 'paye')
    .reduce((acc, p) => acc + Math.max(0, p.amount - p.paidAmount), 0);

  const paidStudents = 50; // démo représentative école complète + cohérence prompt
  const unpaidStudents = 10;

  const birthdayStudents = schoolStudents.filter((s) => isBirthdayToday(s.birthDate).isToday);
  const absentAlertStudents = schoolStudents.filter(
    (s) => hasThreeConsecutiveAbsences(s.id, state.attendance) >= 3
  );

  // VUE PARENT : Bascule 3 enfants en 1 clic (Kevin, Aïcha, Junior)
  if (role === 'parent') {
    const familyChildren = state.students.filter((s) => s.siblingGroupId === 'fam-moukala');
    const child =
      familyChildren.find((c) => c.id === selectedChildId) || familyChildren[0] || schoolStudents[0];
    const childAvg = computeStudentAverage(child.id, state.grades);
    const ranking = computeClassRanking(child.classId, state.students, state.grades);
    const myRank = ranking.find((r) => r.student.id === child.id);
    const childPayments = state.payments.filter((p) => p.studentId === child.id);
    const childLate = childPayments.filter((p) => p.status !== 'paye');
    const childNotes = state.behaviorNotes.filter((b) => b.studentId === child.id);
    const childInfirmary = state.infirmary.filter((i) => i.studentId === child.id);
    const childDetentions = state.detentions.filter((d) => d.studentId === child.id && d.status === 'Programmée');
    const childHomework = state.homework.filter((h) => h.classId === child.classId);
    const childDiscount = computeSiblingDiscount(child, state.students);
    const myClass = state.classes.find((c) => c.id === child.classId);
    const absStreak = hasThreeConsecutiveAbsences(child.id, state.attendance);
    const bday = isBirthdayToday(child.birthDate);

    return (
      <div className="space-y-5">
        {/* Sélecteur d'enfant 1 clic */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-[#0F3D8A]">
                Mes enfants à {school.name}
              </h2>
              <p className="text-xs text-slate-500">
                Basculez en 1 clic · Réduction fratrie -10% appliquée automatiquement au 3ème enfant
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('finances')}
              className="whitespace-nowrap rounded-lg bg-[#F97316] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#EA580C]"
            >
              Payer via Mobile Money
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {familyChildren.map((c, idx) => {
              const active = c.id === child.id;
              const avg = computeStudentAverage(c.id, state.grades);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectChild(c.id)}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                    active
                      ? 'border-[#0F3D8A] bg-[#EFF6FF] shadow-sm'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <Avatar src={c.photoUrl} name={`${c.firstName} ${c.lastName}`} size="lg" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-slate-900">
                      {c.firstName}{' '}
                      <span className="font-medium text-slate-500">({c.className})</span>
                    </p>
                    <p className="text-xs text-slate-600 tabular-nums">Moyenne {avg.toFixed(1)}/20</p>
                    {idx === 2 && (
                      <p className="text-[11px] font-bold text-[#EA580C]">
                        -10% fratrie appliqué
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Alertes contextuelles enfant */}
        {bday.isToday && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-orange-200 bg-[#FFF7ED] px-4 py-3 text-sm text-[#9A3412]">
            <div className="flex items-center gap-2.5 font-semibold">
              <Cake className="h-5 w-5 text-[#F97316]" />
              <span>
                Aujourd’hui anniversaire de {child.firstName}, {bday.age} ans ! Joyeux anniversaire !
              </span>
            </div>
          </div>
        )}
        {absStreak >= 3 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <div className="flex items-center gap-2.5 font-semibold">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              <span>
                Attention : {child.firstName} absent {absStreak} jours consécutifs. Merci de contacter l’école.
              </span>
            </div>
            <a
              href={buildWhatsAppLink(school.directorPhone, `Bonjour, je vous appelle concernant les absences de ${child.firstName} (${child.className}).`)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white"
            >
              <Phone className="h-3.5 w-3.5" /> Contacter
            </a>
          </div>
        )}

        {/* KPIs enfant */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-500">Moyenne &amp; rang</p>
            <p className="mt-1.5 text-2xl font-extrabold text-[#0F3D8A] tabular-nums">
              {childAvg.toFixed(1)}/20
            </p>
            <p className="text-xs font-semibold text-[#EA580C]">
              {myRank ? `${myRank.rankLabel} de ${child.className}` : '—'}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-500">Situation financière</p>
            <p
              className={`mt-1.5 text-2xl font-extrabold tabular-nums ${
                childLate.length ? 'text-red-600' : 'text-emerald-700'
              }`}
            >
              {childLate.length ? `${childLate.length} impayé` : 'À jour'}
            </p>
            <p className="text-xs text-slate-500">
              {childDiscount.percent > 0 ? `Remise -${childDiscount.percent}% active` : 'Minerval 25 000 FCFA'}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-500">Infirmerie &amp; retenue</p>
            <p className="mt-1.5 text-lg font-extrabold text-slate-900">
              {childInfirmary.length} visite · {childDetentions.length} retenue
            </p>
            <p className="text-xs text-slate-500">
              {childNotes[0]?.note || 'Bon comportement'}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-500">Devoirs à venir</p>
            <p className="mt-1.5 text-2xl font-extrabold text-[#0F3D8A] tabular-nums">
              {childHomework.length}
            </p>
            <p className="text-xs text-slate-500">Photos du tableau disponibles</p>
          </div>
        </div>

        {/* Actions rapides Parent */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-900">
              Actions rapides pour {child.firstName}
            </h3>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => generateBulletinPDF(school, child, state.students, state.grades, state.attendance)}
                className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-xs font-bold text-[#0F3D8A] hover:bg-[#EFF6FF]"
              >
                <FileText className="h-4 w-4" /> Bulletin PDF
              </button>
              <button
                type="button"
                onClick={() => onNavigate('finances')}
                className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-xs font-bold text-[#EA580C] hover:bg-[#FFF7ED]"
              >
                <CreditCard className="h-4 w-4" /> Payer Mobile Money
              </button>
              <button
                type="button"
                onClick={() => onNavigate('communication')}
                className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <MessageSquare className="h-4 w-4" /> Écrire au prof
              </button>
              {myClass && (
                <a
                  href={myClass.whatsappGroupUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                >
                  <Users className="h-4 w-4" /> WhatsApp {myClass.name}
                </a>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-900">
              Progression scolaire de {child.firstName}
            </h3>
            <div className="mt-2">
              <ProgressionLineChart
                points={child.history.map((h) => ({ label: `${h.year} ${h.className}`, value: h.average }))}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // VUE ÉLÈVE (Kevin par défaut)
  if (role === 'eleve') {
    const me = state.students.find((s) => s.id === 's-kevin') || schoolStudents[0];
    const ranking = computeClassRanking(me.classId, state.students, state.grades);
    const myRank = ranking.find((r) => r.student.id === me.id);
    const avg = computeStudentAverage(me.id, state.grades);
    const myHw = state.homework.filter((h) => h.classId === me.classId);
    const top3 = ranking.slice(0, 3);

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#0F3D8A] p-5 text-white">
          <div className="flex items-center gap-4">
            <Avatar src={me.photoUrl} name={`${me.firstName} ${me.lastName}`} size="xl" />
            <div>
              <p className="text-xs font-semibold text-orange-300">Espace Élève · {me.className}</p>
              <h2 className="text-2xl font-extrabold">Bravo {me.firstName} !</h2>
              <p className="text-sm text-blue-100 tabular-nums">
                Moyenne : <strong>{avg.toFixed(1)}/20</strong> · Classement :{' '}
                <strong>{myRank?.rankLabel || '1er'}</strong> de {me.className}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => generateBulletinPDF(school, me, state.students, state.grades, state.attendance)}
            className="rounded-xl bg-[#F97316] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#EA580C]"
          >
            Télécharger mon bulletin PDF
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Award className="h-4 w-4 text-[#F97316]" /> Tableau d’Honneur — Top 3 ({me.className})
            </h3>
            <div className="mt-3 space-y-2.5">
              {top3.map((entry) => (
                <div
                  key={entry.student.id}
                  className="flex items-center justify-between rounded-xl bg-slate-50 p-3"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-extrabold ${
                        entry.rank === 1
                          ? 'bg-[#F97316] text-white'
                          : 'bg-[#0F3D8A] text-white'
                      }`}
                    >
                      {entry.rank}
                    </span>
                    <Avatar src={entry.student.photoUrl} name={entry.student.firstName} size="sm" />
                    <span className="font-bold text-slate-900">
                      {entry.student.firstName} {entry.student.lastName}
                    </span>
                  </div>
                  <span className="font-extrabold text-[#0F3D8A] tabular-nums">
                    {entry.average.toFixed(1)}/20
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-900">Ma progression d’année en année</h3>
            <div className="mt-2">
              <ProgressionLineChart
                points={me.history.map((h) => ({ label: `${h.year} ${h.className}`, value: h.average }))}
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <BookOpen className="h-4 w-4 text-[#0F3D8A]" /> Mes devoirs à faire
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('academics')}
              className="text-xs font-bold text-[#EA580C] hover:underline"
            >
              Voir tout et les photos
            </button>
          </div>
          <div className="space-y-2">
            {myHw.map((hw) => (
              <div
                key={hw.id}
                onClick={() => onNavigate('academics')}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 p-3 hover:bg-slate-50"
              >
                <div>
                  <p className="font-bold text-slate-900">{hw.title}</p>
                  <p className="text-xs text-slate-500">
                    {hw.subject} · {hw.teacherName} · pour le {hw.dueDate}
                  </p>
                </div>
                <span className="rounded-md bg-[#EFF6FF] px-2 py-0.5 text-xs font-bold text-[#0F3D8A]">
                  {hw.kind}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // VUE ENSEIGNANT (Monsieur Paul)
  if (role === 'enseignant') {
    const teacher = state.teachers.find((t) => t.id === 't-paul') || state.teachers[0];
    const mySlots = state.schedule.filter((s) => s.teacherId === teacher.id);
    const mySupplies = state.teacherSupplies.filter((s) => s.teacherId === teacher.id);

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-4">
            <Avatar src={teacher.photoUrl} name={`${teacher.firstName} ${teacher.lastName}`} size="xl" />
            <div>
              <p className="text-xs font-bold uppercase text-[#EA580C]">
                {teacher.subject} · {school.name}
              </p>
              <h2 className="text-xl font-extrabold text-slate-900">
                {teacher.title} {teacher.firstName} {teacher.lastName}
              </h2>
              <p className="text-xs text-slate-500">
                Classes : {teacher.classes.join(' · ')} · Votes meilleur prof : {teacher.votesCount}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onToggleTeacherLeave(teacher.id)}
            className={`whitespace-nowrap rounded-xl px-4 py-2.5 text-xs font-bold transition ${
              teacher.isOnLeaveToday
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-red-50 text-red-700 ring-1 ring-red-200 hover:bg-red-100'
            }`}
          >
            {teacher.isOnLeaveToday ? 'Marquer présent aujourd’hui' : 'Je suis absent aujourd’hui'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Calendar className="h-4 w-4 text-[#0F3D8A]" /> Mon emploi du temps
            </h3>
            <div className="mt-3 space-y-2">
              {mySlots.map((slot) => (
                <div key={slot.id} className="flex items-center justify-between rounded-xl bg-[#F8FAFC] p-3 text-sm">
                  <div>
                    <p className="font-bold text-slate-900">
                      {slot.day} · {slot.startTime} - {slot.endTime}
                    </p>
                    <p className="text-xs text-slate-500">
                      {slot.className} · {slot.roomName}
                    </p>
                  </div>
                  <span className="font-semibold text-[#0F3D8A]">{slot.subject}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-900">Livres &amp; matériel reçus</h3>
            <div className="mt-3 space-y-2">
              {mySupplies.map((sup) => (
                <div key={sup.id} className="flex items-center justify-between rounded-xl bg-[#FFF7ED] p-3 text-sm">
                  <span className="font-semibold text-slate-800">{sup.item}</span>
                  <span className="font-extrabold text-[#EA580C] tabular-nums">× {sup.quantity}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigate('academics')}
                className="rounded-lg bg-[#0F3D8A] px-3.5 py-2 text-xs font-bold text-white"
              >
                Saisir notes &amp; absences
              </button>
              <button
                type="button"
                onClick={() => onNavigate('communication')}
                className="rounded-lg bg-[#EFF6FF] px-3.5 py-2 text-xs font-bold text-[#0F3D8A]"
              >
                Ouvrir le chat parents
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // VUE DIRECTEUR & SECRÉTAIRE — Design exact capture UnivPro ScolaPro
  const pendingRegs = state.onlineRegistrations.filter((r) => r.status === 'En attente').length;
  const schoolClassesCount =
    school.id === 'sch-excellence'
      ? 3
      : state.classes.filter((c) => c.schoolId === school.id).length || state.classes.length;
  const recettesVal =
    school.id === 'sch-excellence' ? school.paidThisMonth || 460000 : collected || school.paidThisMonth;
  const depensesVal =
    school.id === 'sch-excellence'
      ? 135000
      : state.repairs
          .filter((r) => r.schoolId === school.id)
          .reduce((acc, r) => acc + r.estimatedCost, 0) || 135000;
  const classAverages = state.classes
    .filter((c) => c.schoolId === school.id || school.id === 'sch-excellence')
    .slice(0, 5)
    .map((c) => {
      const rank = computeClassRanking(c.id, state.students, state.grades);
      const avg = rank.length ? Math.round((rank.reduce((a, b) => a + b.average, 0) / rank.length) * 10) / 10 : 0;
      return { label: c.name, value: avg || 12, highlight: c.name === '6ème A' };
    });

  return (
    <div className="space-y-4">
      {/* Carte verte Abonnement actif jusqu'au — identique à la capture */}
      <button
        type="button"
        onClick={() => onNavigate('plus:abonnement')}
        className="flex w-full items-center gap-3.5 rounded-2xl border border-emerald-500/45 bg-[#031B12]/90 px-4 py-4 text-left transition hover:border-emerald-400/70"
      >
        <CheckCircle2 className="h-5 w-5 shrink-0 text-[#34D399]" />
        <div className="min-w-0">
          <p className="text-[15px] font-bold leading-snug text-[#34D399]">
            Abonnement actif jusqu&apos;au
          </p>
          <p className="mt-0.5 text-lg font-extrabold tracking-tight text-[#FFD700] tabular-nums">
            {formatDateFR(school.subscriptionEnd)}
          </p>
        </div>
      </button>

      {/* Carte Héro Établissement avec filet doré inférieur — identique à la capture */}
      <div className="relative overflow-hidden rounded-2xl border border-white/10 border-b-[3px] border-b-[#FFD700] bg-[#0B0D12] p-5 shadow-lg">
        <p className="text-sm font-semibold leading-snug text-[#FFD700]">
          {school.address} · {school.city}
        </p>
        <h2 className="mt-1.5 text-[28px] font-extrabold leading-tight tracking-tight text-white">
          {school.name}
        </h2>

        <div className="mt-4 flex flex-col items-start gap-2.5 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={() => {
              if (onOpenTeamModal) onOpenTeamModal();
              else onNavigate('plus:profs');
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-[#FFD700]/45 bg-[#12141A] px-4 py-2.5 text-sm font-bold text-[#FFD700] transition hover:bg-[#1E222B]"
          >
            <UserPlus className="h-4 w-4" />
            Comptes Équipe
          </button>

          <button
            type="button"
            onClick={() => onNavigate('plus:inscriptions')}
            className="inline-flex items-center rounded-xl bg-[#FFD700] px-4 py-2.5 text-sm font-extrabold text-[#05070B] transition hover:bg-[#FFE44D]"
          >
            {pendingRegs} inscription{pendingRegs > 1 ? 's' : ''} en attente
          </button>
        </div>
      </div>

      {/* Grille 2×2 KPI exacte — Étudiants / Élèves, Enseignants, Recettes, Dépenses */}
      <div className="grid grid-cols-2 gap-3.5">
        <button
          type="button"
          onClick={() => onNavigate('eleves')}
          className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0B0D12] p-4 text-left transition hover:border-[#FFD700]/45"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-[15px] font-semibold leading-snug text-slate-200">
              Étudiants / Élèves
            </span>
            <GraduationCap className="mt-0.5 h-5 w-5 shrink-0 text-[#FFD700]" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-white tabular-nums">
            {school.studentCount}
          </p>
          <p className="mt-2 text-sm leading-snug text-slate-400">
            Répartis dans {schoolClassesCount} classes
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('plus:profs')}
          className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0B0D12] p-4 text-left transition hover:border-[#FFD700]/45"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-[15px] font-semibold leading-snug text-slate-200">
              Enseignants
            </span>
            <Users className="mt-0.5 h-5 w-5 shrink-0 text-[#FFD700]" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-white tabular-nums">
            {school.teacherCount}
          </p>
          <p className="mt-2 text-sm leading-snug text-slate-400">
            Corps professoral actif
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('comptabilite')}
          className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0B0D12] p-4 text-left transition hover:border-emerald-400/50"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[15px] font-semibold text-slate-200">Recettes</span>
            <TrendingUp className="h-5 w-5 shrink-0 text-[#10B981]" />
          </div>
          <p className="mt-4 text-2xl font-extrabold tracking-tight text-[#10B981] tabular-nums sm:text-3xl">
            {school.id === 'sch-excellence' ? Math.round(recettesVal) : formatAmountCompact(recettesVal)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('comptabilite:reparations')}
          className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0B0D12] p-4 text-left transition hover:border-red-400/50"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[15px] font-semibold text-slate-200">Dépenses</span>
            <TrendingDown className="h-5 w-5 shrink-0 text-[#F87171]" />
          </div>
          <p className="mt-4 text-2xl font-extrabold tracking-tight text-[#F87171] tabular-nums sm:text-3xl">
            {school.id === 'sch-excellence' ? Math.round(depensesVal) : formatAmountCompact(depensesVal)}
          </p>
        </button>
      </div>

      {/* Alertes intelligentes du jour */}
      {(birthdayStudents.length > 0 || absentAlertStudents.length > 0 || schoolRepairs.length > 0) && (
        <div className="grid grid-cols-1 gap-3 pt-1 md:grid-cols-3">
          {birthdayStudents.map((s) => (
            <div
              key={`bd-${s.id}`}
              onClick={() => onNavigate('notes:discipline')}
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#F5C518]/30 bg-[#081226] p-3.5 text-xs text-[#FDE047] transition hover:bg-[#0A1D42]"
            >
              <Cake className="h-5 w-5 shrink-0 text-[#F5C518]" />
              <div>
                <p className="font-bold">Anniversaire aujourd&apos;hui !</p>
                <p className="text-slate-300">
                  {s.firstName} fête ses {isBirthdayToday(s.birthDate).age} ans ({s.className})
                </p>
              </div>
            </div>
          ))}
          {absentAlertStudents.map((s) => (
            <div
              key={`abs-${s.id}`}
              onClick={() => onNavigate('notes:absences')}
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-red-500/35 bg-red-950/40 p-3.5 text-xs text-red-200 transition hover:bg-red-950/60"
            >
              <AlertTriangle className="h-5 w-5 shrink-0 text-[#F87171]" />
              <div>
                <p className="font-bold">Attention : 3 jours d&apos;absence</p>
                <p>{s.firstName} ({s.className}) — appeler les parents</p>
              </div>
            </div>
          ))}
          {schoolRepairs.length > 0 && (
            <div
              onClick={() => onNavigate('comptabilite:reparations')}
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-amber-500/35 bg-amber-950/40 p-3.5 text-xs text-amber-200 transition hover:bg-amber-950/60"
            >
              <Wrench className="h-5 w-5 shrink-0 text-[#F5C518]" />
              <div>
                <p className="font-bold">{schoolRepairs.length} réparation(s) urgente(s)</p>
                <p>{schoolRepairs[0].title}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Graphiques statistiques */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="univpro-dark-module">
          <PaymentDonutChart
            paid={paidStudents}
            unpaid={unpaidStudents}
            title="Répartition paiements (50 payés / 10 impayés)"
          />
        </div>
        <div className="univpro-dark-module">
          <HorizontalBarChart
            title="Moyenne par classe — Meilleure : 6ème A"
            subtitle={`Impayés suivis : ${formatFCFA(unpaidAmount)} · Moyenne école : ${school.avgGrade.toFixed(1)}/20`}
            items={classAverages}
          />
        </div>
      </div>

      {/* Raccourcis rapides vers les 5 rubriques */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Inscriptions en ligne', sub: `${pendingRegs} en attente`, tab: 'plus:inscriptions', icon: FileText },
          { label: 'Notes & Bulletins PDF', sub: 'Auto-classement', tab: 'notes', icon: Award },
          { label: 'Infirmerie & Conduite', sub: `${state.infirmary.length} visite aujourd'hui`, tab: 'notes:discipline', icon: Stethoscope },
          { label: 'Mobile Money & Paie', sub: 'Airtel / MTN MoMo', tab: 'comptabilite', icon: Wallet },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigate(card.tab)}
              className="flex flex-col items-start rounded-2xl border border-[#F5C518]/20 bg-[#081226] p-4 text-left transition hover:border-[#F5C518]/60 hover:bg-[#0A1D42]"
            >
              <Icon className="h-5 w-5 text-[#F5C518]" />
              <span className="mt-2.5 text-sm font-bold text-white">{card.label}</span>
              <span className="text-xs text-slate-400">{card.sub}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

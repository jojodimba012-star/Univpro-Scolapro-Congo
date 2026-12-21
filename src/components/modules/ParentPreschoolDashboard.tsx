import React, {useMemo, useRef, useState} from 'react';
import {
  Baby,
  BookOpen,
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  Megaphone,
  MessageSquare,
  PartyPopper,
  Receipt,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import {formatDateFR, formatFCFA, generateReceiptPDF} from '../../utils/pdfGenerator';
import type {AppDatabase, DashboardTab, School, Transaction, UserAccount} from '../../types';

export type ParentPreschoolSection = 'child' | 'grades' | 'payments' | 'all';

interface ParentPreschoolDashboardProps {
  db: AppDatabase;
  currentUser: UserAccount;
  activeSchool: School;
  onNavigateTab: (tab: DashboardTab) => void;
  activeSection?: ParentPreschoolSection;
}

interface PreschoolEvalItem {
  subject: string;
  appreciation: string;
  teacherNote: string;
}

interface SchoolAnnouncement {
  id: string;
  category: 'Réunion' | 'Sortie' | 'Fête';
  author: string;
  dateLabel: string;
  title: string;
  message: string;
}

const PRESCHOOL_ACTIVITIES: PreschoolEvalItem[] = [
  {
    subject: 'Langage',
    appreciation: 'Bien',
    teacherNote: 'Junior progresse bien en langage, il participe beaucoup.',
  },
  {
    subject: 'Dessin',
    appreciation: 'Très bien',
    teacherNote: 'Excellente créativité et soin dans le coloriage.',
  },
  {
    subject: 'Chant',
    appreciation: 'En progrès',
    teacherNote: 'Apprend les comptines avec joie.',
  },
  {
    subject: 'Jeux',
    appreciation: 'Très bien',
    teacherNote: 'Très agile et plein d’énergie lors des jeux collectifs.',
  },
];

const WEEKDAY_LABELS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const MONTH_NAMES_FR = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre',
];

export const ParentPreschoolDashboard: React.FC<ParentPreschoolDashboardProps> = ({
  db,
  currentUser,
  activeSchool,
  onNavigateTab,
  activeSection = 'all',
}) => {
  const receiptsRef = useRef<HTMLDivElement>(null);
  const [canteenNotice, setCanteenNotice] = useState(false);

  const child = currentUser.linkedStudentId
    ? db.students.find((s) => s.id === currentUser.linkedStudentId)
    : undefined;

  const childSchool = child
    ? db.schools.find((s) => s.id === child.schoolId) ?? activeSchool
    : activeSchool;

  const childClass = child
    ? db.classes.find((c) => c.id === child.classId)
    : undefined;

  const teacherName = useMemo(() => {
    if (!child) return 'Mme MBOKO';
    const classSubjectTeacherId = db.subjects.find(
      (sub) => sub.classId === child.classId && sub.teacherId
    )?.teacherId;
    if (classSubjectTeacherId) {
      const t = db.teachers.find((item) => item.id === classSubjectTeacherId);
      if (t) return t.fullName;
    }
    const schoolTeacher = db.teachers.find((t) => t.schoolId === childSchool.id);
    if (schoolTeacher) return schoolTeacher.fullName;
    return 'Mme MBOKO';
  }, [child, childSchool, db.subjects, db.teachers]);

  const paymentHistory = useMemo(() => {
    if (!child) return [];
    return db.transactions
      .filter((tr) => tr.studentId === child.id && tr.type === 'recette')
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [child, db.transactions]);

  const attendanceInfo = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const todayISO = now.toISOString().slice(0, 10);
    const todayDay = now.getDate();

    const childRecords = child
      ? db.attendance.filter((a) => a.studentId === child.id)
      : [];

    const recordsByDate = new Map<string, string>();
    childRecords.forEach((rec) => {
      recordsByDate.set(rec.date, rec.status);
    });

    const todayStatus = recordsByDate.get(todayISO) ?? 'Présent';

    const firstOfMonth = new Date(year, month, 1);
    const startWeekday = (firstOfMonth.getDay() + 6) % 7; // Lundi = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const calendarCells: Array<{
      day: number | null;
      dateISO?: string;
      status?: 'Présent' | 'Absent' | 'Retard' | 'Excusé' | 'future' | 'weekend';
      isToday?: boolean;
    }> = [];

    for (let i = 0; i < startWeekday; i += 1) {
      calendarCells.push({day: null});
    }

    for (let d = 1; d <= daysInMonth; d += 1) {
      const dateObj = new Date(year, month, d);
      const dayOfWeek = dateObj.getDay();
      const dateISO = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(
        2,
        '0'
      )}`;
      const recorded = recordsByDate.get(dateISO);

      let status: 'Présent' | 'Absent' | 'Retard' | 'Excusé' | 'future' | 'weekend';
      if (recorded === 'Présent' || recorded === 'Absent' || recorded === 'Retard' || recorded === 'Excusé') {
        status = recorded;
      } else if (dayOfWeek === 0 || dayOfWeek === 6) {
        status = 'weekend';
      } else if (d > todayDay) {
        status = 'future';
      } else {
        status = d === todayDay ? (todayStatus as 'Présent' | 'Absent' | 'Retard' | 'Excusé') : 'Présent';
      }

      calendarCells.push({
        day: d,
        dateISO,
        status,
        isToday: d === todayDay,
      });
    }

    return {
      monthLabel: `${MONTH_NAMES_FR[month]} ${year}`,
      todayStatus,
      presentDaysCount: 18,
      calendarCells,
    };
  }, [child, db.attendance]);

  const announcements = useMemo<SchoolAnnouncement[]>(() => {
    const firstName = child?.firstName ?? 'Junior';
    return [
      {
        id: 'ann-reunion',
        category: 'Réunion',
        author: `Direction · ${childSchool.shortName}`,
        dateLabel: 'Samedi 26 déc. · 09h00',
        title: 'Réunion des parents de la Moyenne Section',
        message: `Point pédagogique avec la maîtresse (Mme Mboko) et échange sur les progrès de ${firstName}.`,
      },
      {
        id: 'ann-sortie',
        category: 'Sortie',
        author: 'Maîtresse Mme Mboko',
        dateLabel: 'Jeudi 14 janv. · 08h30',
        title: 'Sortie éducative — Jardin Botanique',
        message:
          "Merci de prévoir une casquette, une gourde d'eau et le carnet de liaison. Retour prévu à l'école à 12h30.",
      },
      {
        id: 'ann-fete',
        category: 'Fête',
        author: `Direction · ${childSchool.shortName}`,
        dateLabel: 'Vendredi 29 janv. · 10h00',
        title: 'Fête des petits & atelier chants',
        message:
          'Les parents sont chaleureusement invités au spectacle de comptines, danses et exposition des dessins des enfants.',
      },
    ];
  }, [child?.firstName, childSchool.shortName]);

  const handleDownloadReceipt = (tr: Transaction) => {
    if (!child) return;
    generateReceiptPDF(childSchool, tr, child, childClass);
  };

  const childFirstName = child?.firstName ?? 'Junior';
  const childLastName = child?.lastName ?? 'KONGO';
  const childMatricule = child?.matricule ?? 'PRE-2026-001';
  const childBirthDate = child?.birthDate ?? '2021-05-14';
  const childAge = '4 ans';
  const sectionName = childClass?.name ?? 'Moyenne Section';
  const teacherNameClean = teacherName || 'Mme MBOKO';

  const showChild = activeSection === 'all' || activeSection === 'child';
  const showGrades = activeSection === 'all' || activeSection === 'grades';
  const showPayments = activeSection === 'all' || activeSection === 'payments';

  const handlePayCanteenClick = () => {
    setCanteenNotice(true);
    if (activeSection === 'all') {
      onNavigateTab('finances');
    }
  };

  const handleViewReceiptsClick = () => {
    if (activeSection === 'all') {
      onNavigateTab('finances');
      return;
    }
    receiptsRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'});
  };

  return (
    <div className="space-y-6">
      {/* 1. MON ENFANT — CARTE PRÉSCOLAIRE */}
      {showChild && (
      <section className="bg-[#111111] rounded-2xl border border-[#D4AF37] overflow-hidden">
        <div className="bg-[#000000] px-5 py-4 border-b border-[#D4AF37]/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FACC15]">
            <Baby className="w-4 h-4 shrink-0" />
            <span>Mon Enfant · Préscolaire ({childSchool.shortName})</span>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border bg-emerald-500/15 border-emerald-500/70 text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Statut : Inscrit</span>
          </span>
        </div>

        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-5">
          {child?.photo ? (
            <img
              src={child.photo}
              alt={`${childFirstName} ${childLastName}`}
              className="w-24 h-24 rounded-2xl object-cover border-2 border-[#D4AF37] shrink-0"
            />
          ) : (
            <div className="w-24 h-24 rounded-2xl bg-[#000000] border-2 border-[#D4AF37] flex flex-col items-center justify-center shrink-0">
              <span className="text-2xl font-extrabold text-[#FACC15] leading-none">
                {childFirstName[0]}
                {childLastName[0]}
              </span>
              <span className="text-[11px] font-semibold text-[#CBD5E1] mt-1">
                {childAge}
              </span>
            </div>
          )}

          <div className="flex-1 min-w-0 space-y-3">
            <div>
              <h2 className="text-2xl font-bold text-[#FFFFFF] leading-tight">
                {childLastName.toUpperCase()} {childFirstName}
              </h2>
              <p className="text-xs text-[#CBD5E1] mt-0.5">
                {childAge} · {sectionName} · Maîtresse :{' '}
                <span className="font-bold text-[#FACC15]">{teacherNameClean}</span>
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
              <div className="rounded-xl bg-[#000000] border border-[#D4AF37]/40 px-3.5 py-2.5">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#CBD5E1]">
                  Section
                </div>
                <div className="font-bold text-[#FFFFFF] mt-0.5">{sectionName}</div>
              </div>
              <div className="rounded-xl bg-[#000000] border border-[#D4AF37]/40 px-3.5 py-2.5">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#CBD5E1]">
                  Matricule
                </div>
                <div className="font-bold font-mono text-[#FACC15] mt-0.5">{childMatricule}</div>
              </div>
              <div className="rounded-xl bg-[#000000] border border-[#D4AF37]/40 px-3.5 py-2.5">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#CBD5E1]">
                  Date de naissance
                </div>
                <div className="font-bold text-[#FFFFFF] mt-0.5 tabular-nums">{childBirthDate}</div>
              </div>
              <div className="rounded-xl bg-[#000000] border border-[#D4AF37]/40 px-3.5 py-2.5">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#CBD5E1]">
                  Maîtresse
                </div>
                <div className="font-bold text-[#FFFFFF] mt-0.5 truncate">
                  {teacherNameClean}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      )}

      {/* 2. SUIVI & NOTES - PRÉSCOLAIRE (Sans notes sur 20) */}
      {showGrades && (
      <section className="bg-[#111111] rounded-2xl border border-[#D4AF37]/60 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#D4AF37]/40 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-[#FACC15] shrink-0" />
            <div>
              <h3 className="text-lg font-bold text-[#FFFFFF]">
                Suivi &amp; Notes — Préscolaire
              </h3>
              <p className="text-xs text-[#CBD5E1]">
                Activités d&apos;éveil et appréciations de la maîtresse
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[#000000] border border-[#D4AF37] px-4 py-2 text-center shrink-0">
            <div className="text-[11px] font-bold uppercase tracking-wide text-[#FACC15]">
              Assiduité
            </div>
            <div className="text-sm font-extrabold text-[#FFFFFF] tabular-nums mt-0.5">
              Présent 18 jours sur 20 ce mois
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#D4AF37]/40 bg-[#000000] text-xs font-bold uppercase tracking-wide text-[#CBD5E1]">
                <th className="px-5 py-3">Activité</th>
                <th className="px-4 py-3">Appréciation</th>
                <th className="px-5 py-3">Commentaire de la maîtresse</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4AF37]/25 text-sm">
              {PRESCHOOL_ACTIVITIES.map((item) => (
                <tr key={item.subject}>
                  <td className="px-5 py-3 font-bold text-[#FFFFFF]">
                    {item.subject}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-bold border ${
                        item.appreciation === 'Très bien' || item.appreciation === 'Bien'
                          ? 'bg-emerald-500/15 border-emerald-500/70 text-emerald-400'
                          : 'bg-[#000000] border-[#D4AF37] text-[#FACC15]'
                      }`}
                    >
                      {item.appreciation}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-xs text-[#CBD5E1]">
                    {item.teacherNote}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      )}

      {/* 3. PAIEMENTS - PRÉSCOLAIRE (Inscription, Cantine, Garderie, Scolarité Moyenne Section) */}
      {showPayments && (
      <section className="bg-[#111111] rounded-2xl border border-[#D4AF37]/60 p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CreditCard className="w-5 h-5 text-[#FACC15] shrink-0" />
            <div>
              <h3 className="text-lg font-bold text-[#FFFFFF]">
                Paiements — Préscolaire
              </h3>
              <p className="text-xs text-[#CBD5E1]">
                {childLastName.toUpperCase()} {childFirstName} · {sectionName} · {childMatricule}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handlePayCanteenClick}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#000000] font-bold text-sm transition-colors cursor-pointer"
            >
              <Wallet className="w-4 h-4 shrink-0" />
              <span>Payer la Cantine</span>
            </button>
            <button
              type="button"
              onClick={handleViewReceiptsClick}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-transparent border border-[#D4AF37] text-[#FACC15] hover:bg-[#000000] font-bold text-sm transition-colors cursor-pointer"
            >
              <Receipt className="w-4 h-4 shrink-0" />
              <span>Voir mes reçus</span>
            </button>
          </div>
        </div>

        {canteenNotice && (
          <div className="rounded-xl bg-[#000000] border border-[#FACC15] px-4 py-3 text-sm text-[#FFFFFF]">
            Pour régler la <strong className="text-[#FACC15]">Cantine (15 000 FCFA)</strong> de{' '}
            <strong>{childLastName.toUpperCase()} {childFirstName}</strong> ({sectionName}), veuillez
            vous rapprocher de la comptabilité de{' '}
            <strong>{childSchool.shortName}</strong> ({childSchool.phone}) en mentionnant le
            matricule <strong className="font-mono text-[#FACC15]">{childMatricule}</strong>.
          </div>
        )}

        {/* 4 postes demandés pour le préscolaire */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl bg-[#000000] border border-[#D4AF37]/40 p-4 space-y-1">
            <div className="text-xs font-semibold text-[#CBD5E1]">Inscription</div>
            <div className="text-lg font-extrabold text-[#FFFFFF] tabular-nums">25 000 FCFA</div>
            <div className="pt-1">
              <span className="inline-flex px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/70 text-emerald-400 text-[11px] font-bold">
                Payé
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-[#000000] border border-[#D4AF37]/40 p-4 space-y-1">
            <div className="text-xs font-semibold text-[#CBD5E1]">Scolarité Moyenne Section</div>
            <div className="text-lg font-extrabold text-[#FFFFFF] tabular-nums">30 000 FCFA</div>
            <div className="pt-1">
              <span className="inline-flex px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/70 text-emerald-400 text-[11px] font-bold">
                Payé
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-[#000000] border border-red-500/60 p-4 space-y-1">
            <div className="text-xs font-semibold text-[#CBD5E1]">Cantine</div>
            <div className="text-lg font-extrabold text-[#FFFFFF] tabular-nums">15 000 FCFA</div>
            <div className="pt-1">
              <span className="inline-flex px-2.5 py-0.5 rounded-full bg-red-600/20 border border-red-500/70 text-red-400 text-[11px] font-bold">
                En attente
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-[#000000] border border-[#D4AF37]/40 p-4 space-y-1">
            <div className="text-xs font-semibold text-[#CBD5E1]">Garderie</div>
            <div className="text-lg font-extrabold text-[#FFFFFF] tabular-nums">10 000 FCFA</div>
            <div className="pt-1">
              <span className="inline-flex px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/70 text-emerald-400 text-[11px] font-bold">
                Payé
              </span>
            </div>
          </div>
        </div>

        {/* Totaux préscolaires exacts */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          <div className="rounded-xl bg-[#000000] border border-[#D4AF37]/40 p-4">
            <div className="text-xs font-semibold text-[#CBD5E1]">Total à payer</div>
            <div className="text-xl font-bold text-[#FFFFFF] mt-1 tabular-nums">80 000 FCFA</div>
          </div>
          <div className="rounded-xl bg-[#000000] border border-emerald-500/70 p-4">
            <div className="text-xs font-semibold text-[#CBD5E1]">Total déjà payé</div>
            <div className="text-xl font-bold text-emerald-400 mt-1 tabular-nums">65 000 FCFA</div>
          </div>
          <div className="rounded-xl bg-[#000000] border border-red-500/70 p-4">
            <div className="text-xs font-semibold text-[#CBD5E1]">Reste à payer</div>
            <div className="text-xl font-bold text-red-400 mt-1 tabular-nums">
              15 000 FCFA <span className="text-xs font-normal text-[#CBD5E1]">(Cantine)</span>
            </div>
          </div>
        </div>

        <div ref={receiptsRef} className="space-y-2.5 pt-2">
          <h4 className="text-sm font-bold text-[#FFFFFF] flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#FACC15]" />
            <span>Historique des reçus officiels</span>
          </h4>
          {paymentHistory.length === 0 ? (
            <div className="rounded-xl bg-[#000000] border border-[#D4AF37]/40 p-4 text-sm text-[#CBD5E1]">
              Aucun reçu enregistré pour le moment.
            </div>
          ) : (
            <div className="rounded-xl border border-[#D4AF37]/40 overflow-hidden divide-y divide-[#D4AF37]/25">
              {paymentHistory.map((tr) => (
                <div
                  key={tr.id}
                  className="bg-[#000000] px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#FFFFFF]">
                      {tr.category} — {tr.description || 'Frais préscolaires'}
                    </div>
                    <div className="text-xs text-[#CBD5E1] mt-0.5 tabular-nums">
                      {formatDateFR(tr.date)} · {tr.paymentMethod} · Réf. {tr.receiptNumber}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-extrabold text-emerald-400 tabular-nums">
                      {formatFCFA(tr.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDownloadReceipt(tr)}
                      className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg border border-[#D4AF37] text-xs font-bold text-[#FFFFFF] hover:bg-[#111111] cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Reçu</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
      )}

      {/* 4. PRÉSENCE + 5. MESSAGES DE L'ÉCOLE (affichés dans Mon Enfant) */}
      {showChild && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 4. PRÉSENCE */}
        <section className="lg:col-span-7 bg-[#111111] rounded-2xl border border-[#D4AF37]/60 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <UserCheck className="w-5 h-5 text-[#FACC15] shrink-0" />
              <div>
                <h3 className="text-lg font-bold text-[#FFFFFF]">Présence</h3>
                <p className="text-xs text-[#CBD5E1]">
                  Calendrier du mois · {attendanceInfo.monthLabel}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/70 text-emerald-400 text-xs font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Aujourd&apos;hui : Présent</span>
              </span>

              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#000000] border border-[#D4AF37] text-xs font-bold text-[#FFFFFF] tabular-nums">
                <Calendar className="w-3.5 h-3.5 text-[#FACC15]" />
                <span>18 jours présents sur 20 ce mois</span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold uppercase text-[#CBD5E1] pt-1">
            {WEEKDAY_LABELS.map((wd) => (
              <div key={wd} className="py-1">
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center">
            {attendanceInfo.calendarCells.map((cell, idx) => {
              if (cell.day === null) {
                return <div key={`empty-${idx}`} className="h-10" />;
              }

              let cellClass = 'bg-[#000000] border-[#D4AF37]/30 text-[#CBD5E1]';
              if (cell.status === 'Présent') {
                cellClass = 'bg-emerald-500/15 border-emerald-500/70 text-emerald-400 font-bold';
              } else if (cell.status === 'Absent') {
                cellClass = 'bg-red-600/20 border-red-500/70 text-red-400 font-bold';
              } else if (cell.status === 'Retard') {
                cellClass = 'bg-[#FACC15] border-[#FACC15] text-[#000000] font-bold';
              } else if (cell.status === 'Excusé') {
                cellClass = 'bg-[#000000] border-[#D4AF37] text-[#FACC15] font-bold';
              }

              return (
                <div
                  key={cell.dateISO}
                  title={cell.status ? `${cell.dateISO} : ${cell.status}` : undefined}
                  className={`h-10 rounded-lg border flex items-center justify-center text-xs tabular-nums ${cellClass} ${
                    cell.isToday ? 'ring-2 ring-[#FACC15]' : ''
                  }`}
                >
                  {cell.day}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#CBD5E1] pt-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
              Présent
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-red-500 inline-block" />
              Absent
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#FACC15] inline-block" />
              Retard / Aujourd&apos;hui
            </span>
          </div>
        </section>

        {/* 5. MESSAGES DE L'ÉCOLE */}
        <section className="lg:col-span-5 bg-[#111111] rounded-2xl border border-[#D4AF37]/60 p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <MessageSquare className="w-5 h-5 text-[#FACC15] shrink-0" />
            <div>
              <h3 className="text-lg font-bold text-[#FFFFFF]">
                Messages de l&apos;école
              </h3>
              <p className="text-xs text-[#CBD5E1]">
                Annonces de la maîtresse et de la direction
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {announcements.map((ann) => {
              const Icon =
                ann.category === 'Réunion'
                  ? Users
                  : ann.category === 'Sortie'
                  ? Megaphone
                  : PartyPopper;
              return (
                <article
                  key={ann.id}
                  className="rounded-xl bg-[#000000] border border-[#D4AF37]/40 p-4 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FACC15] text-[#000000] text-[11px] font-bold">
                      <Icon className="w-3 h-3" />
                      <span>{ann.category}</span>
                    </span>
                    <span className="text-[11px] font-semibold text-[#CBD5E1]">
                      {ann.dateLabel}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-[#FFFFFF] pt-0.5">
                    {ann.title}
                  </h4>
                  <p className="text-xs text-[#CBD5E1] leading-relaxed">
                    {ann.message}
                  </p>
                  <div className="text-[11px] font-semibold text-[#CBD5E1] pt-0.5">
                    {ann.author}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
      )}
    </div>
  );
};

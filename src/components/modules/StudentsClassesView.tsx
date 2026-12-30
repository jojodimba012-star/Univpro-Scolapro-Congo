import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Award,
  CheckCircle2,
  CreditCard,
  DoorOpen,
  FileText,
  GraduationCap,
  HeartPulse,
  Plus,
  Search,
  Share2,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { ScolaProState, Student } from '../../types';
import {
  computeClassRanking,
  computeStudentAverage,
  findDuplicateStudent,
  formatFCFA,
} from '../../utils/storage';
import {
  generateBulletinPDF,
  generateExamListPDF,
  generateGoodConductPDF,
  generateLivretScolairePDF,
  generateSchoolCertificatePDF,
  generateStudentCardPDF,
} from '../../utils/pdfGenerator';
import { Avatar } from '../Avatar';
import { ProgressionLineChart } from '../Charts';

export type StudentsSubTab = 'eleves' | 'classes' | 'salles' | 'honneur' | 'examens';

interface StudentsClassesViewProps {
  state: ScolaProState;
  initialSubTab?: StudentsSubTab;
  onAddStudent: (student: Omit<Student, 'id' | 'matricule'>) => void;
  onDeleteStudent: (studentId: string) => void;
  onUpdateStudent: (studentId: string, patch: Partial<Student>) => void;
  onTransferStudent: (studentId: string, targetSchoolId: string, reason: string) => void;
  onToast: (msg: string) => void;
}

export const StudentsClassesView: React.FC<StudentsClassesViewProps> = ({
  state,
  initialSubTab,
  onAddStudent,
  onDeleteStudent,
  onUpdateStudent,
  onTransferStudent,
  onToast,
}) => {
  const school = state.schools.find((s) => s.id === state.activeSchoolId) || state.schools[0];
  const [subTab, setSubTab] = useState<StudentsSubTab>(initialSubTab || 'eleves');
  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab]);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('Toutes');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [transferTarget, setTransferTarget] = useState(
    state.schools.find((s) => s.city === 'Pointe-Noire')?.id || state.schools[0].id
  );
  const [transferReason, setTransferReason] = useState('Déménagement familial à Pointe-Noire');

  const [newForm, setNewForm] = useState({
    firstName: '',
    lastName: '',
    gender: 'M' as 'M' | 'F',
    birthDate: '2014-05-14',
    birthPlace: 'Brazzaville',
    classId: state.classes[0]?.id || 'c-6a',
    parentName: '',
    parentPhone: '+242 06 ',
    bloodGroup: 'O+',
    allergies: 'Aucune',
    canteenSubscribed: true,
    busSubscribed: false,
    scholarship: false,
  });

  const duplicateHit = useMemo(() => {
    return findDuplicateStudent(
      newForm.firstName,
      newForm.lastName,
      state.students,
      (sid) => state.schools.find((x) => x.id === sid)?.name || ''
    );
  }, [newForm.firstName, newForm.lastName, state.students, state.schools]);

  const students = useMemo(() => {
    return state.students.filter((s) => {
      const q = search.trim().toLowerCase();
      const matchQ =
        !q ||
        `${s.firstName} ${s.lastName}`.toLowerCase().includes(q) ||
        s.matricule.toLowerCase().includes(q) ||
        s.parentName.toLowerCase().includes(q);
      const matchC = classFilter === 'Toutes' || s.classId === classFilter;
      return matchQ && matchC;
    });
  }, [state.students, search, classFilter]);

  const selectedStudent = state.students.find((s) => s.id === selectedStudentId) || null;
  const schoolClasses = state.classes.filter((c) => c.schoolId === school.id);
  const schoolRooms = state.rooms.filter((r) => r.schoolId === school.id);

  // Top 3 général pour le Tableau d'Honneur
  const honorTop3 = useMemo(() => {
    return [...state.students]
      .filter((s) => s.status !== 'Transféré')
      .map((student) => ({ student, average: computeStudentAverage(student.id, state.grades) }))
      .sort((a, b) => b.average - a.average)
      .slice(0, 3);
  }, [state.students, state.grades]);

  const bepcList = state.students.filter((s) => s.examCandidate === 'BEPC');
  const bacList = state.students.filter((s) => s.examCandidate === 'BAC');

  const handleCreateStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForm.firstName.trim() || !newForm.lastName.trim()) return;
    const cls = state.classes.find((c) => c.id === newForm.classId) || state.classes[0];
    onAddStudent({
      schoolId: school.id,
      firstName: newForm.firstName.trim(),
      lastName: newForm.lastName.trim(),
      gender: newForm.gender,
      birthDate: newForm.birthDate,
      birthPlace: newForm.birthPlace.trim() || 'Brazzaville',
      photoUrl: '',
      classId: cls.id,
      className: cls.name,
      parentName: newForm.parentName.trim() || 'Parent à compléter',
      parentPhone: newForm.parentPhone.trim(),
      parentEmail: '',
      address: `${school.city}, Congo`,
      scholarship: newForm.scholarship,
      scholarshipReason: newForm.scholarship ? 'Bourse au mérite' : undefined,
      scholarshipAmount: newForm.scholarship ? 5000 : 0,
      preRegisteredNextYear: false,
      examCandidate: cls.name.includes('3ème') ? 'BEPC' : cls.name.includes('Terminale') ? 'BAC' : null,
      canteenSubscribed: newForm.canteenSubscribed,
      busSubscribed: newForm.busSubscribed,
      tuitionStatus: 'partiel',
      medical: {
        bloodGroup: newForm.bloodGroup,
        allergies: newForm.allergies,
        chronicIllness: 'Aucune',
        emergencyContactName: newForm.parentName.trim() || 'Parent',
        emergencyPhone: newForm.parentPhone.trim(),
        notes: 'Fiche créée à l’inscription.',
      },
      history: [{ year: '2026', className: cls.name, average: 12.0, rank: '—', decision: 'En cours' }],
      status: 'Actif',
      enrolledAt: new Date().toISOString().slice(0, 10),
    });
    setShowAdd(false);
    setNewForm({ ...newForm, firstName: '', lastName: '', parentName: '' });
  };

  return (
    <div className="space-y-4">
      {/* Sous-navigation */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'eleves', label: `Élèves (${state.students.length})`, icon: Users },
          { id: 'classes', label: 'Classes & Trombinoscope', icon: GraduationCap },
          { id: 'salles', label: `Salles (${schoolRooms.length})`, icon: DoorOpen },
          { id: 'honneur', label: "Tableau d'Honneur", icon: Award },
          { id: 'examens', label: 'BEPC / BAC', icon: FileText },
        ].map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                active
                  ? 'bg-[#0F3D8A] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ONGLET 1 : ÉLÈVES */}
      {subTab === 'eleves' && (
        <div className="rounded-2xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher élève, matricule..."
                  className="w-56 rounded-lg border border-slate-200 py-2 pl-8 pr-3 text-xs focus:border-[#0F3D8A] focus:outline-none"
                />
              </div>
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
              >
                <option value="Toutes">Toutes classes</option>
                {schoolClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#F97316] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#EA580C]"
            >
              <Plus className="h-4 w-4" /> Nouvel élève
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {students.map((s) => {
              const avg = computeStudentAverage(s.id, state.grades);
              return (
                <div
                  key={s.id}
                  onClick={() => setSelectedStudentId(s.id)}
                  className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-4 py-3 transition hover:bg-[#F8FAFC]"
                >
                  <div className="flex items-center gap-3">
                    <Avatar src={s.photoUrl} name={`${s.firstName} ${s.lastName}`} size="md" />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900">
                          {s.firstName} {s.lastName}
                        </span>
                        <span className="text-xs font-semibold text-[#0F3D8A]">{s.className}</span>
                        {s.scholarship && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                            Boursier
                          </span>
                        )}
                        {s.status === 'Transféré' && (
                          <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                            Transféré
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {s.matricule} · {s.parentName} · Sang {s.medical.bloodGroup}
                        {s.preRegisteredNextYear ? ' · Pré-inscrit 2027' : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-right tabular-nums">
                    <div>
                      <p className="text-sm font-extrabold text-[#0F3D8A]">{avg.toFixed(1)}/20</p>
                      <p
                        className={`text-[11px] font-bold ${
                          s.tuitionStatus === 'paye'
                            ? 'text-emerald-700'
                            : s.tuitionStatus === 'partiel'
                            ? 'text-amber-700'
                            : 'text-red-600'
                        }`}
                      >
                        {s.tuitionStatus === 'paye'
                          ? 'Payé'
                          : s.tuitionStatus === 'partiel'
                          ? 'Partiel'
                          : 'En retard'}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ONGLET 2 : CLASSES & TROMBINOSCOPE */}
      {subTab === 'classes' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {schoolClasses.map((cls) => {
            const members = computeClassRanking(cls.id, state.students, state.grades);
            const prof = state.teachers.find((t) => t.id === cls.mainTeacherId);
            return (
              <div key={cls.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-extrabold text-[#0F3D8A]">{cls.name}</h3>
                    <p className="text-xs text-slate-500">
                      {cls.roomName} · Prof principal : {prof ? `${prof.title} ${prof.firstName}` : '—'} ·{' '}
                      {formatFCFA(cls.monthlyTuition)}/mois
                    </p>
                  </div>
                  <a
                    href={cls.whatsappGroupUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="whitespace-nowrap rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                  >
                    Groupe WhatsApp
                  </a>
                </div>

                <p className="mt-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Trombinoscope ({members.length} élèves)
                </p>
                <div className="mt-2 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                  {members.map((m) => (
                    <button
                      key={m.student.id}
                      type="button"
                      onClick={() => setSelectedStudentId(m.student.id)}
                      className="flex flex-col items-center rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 text-center hover:border-[#0F3D8A]/40"
                    >
                      <Avatar src={m.student.photoUrl} name={m.student.firstName} size="md" />
                      <span className="mt-1.5 w-full truncate text-xs font-bold text-slate-900">
                        {m.student.firstName}
                      </span>
                      <span className="text-[10px] font-semibold text-[#EA580C] tabular-nums">
                        {m.rankLabel} · {m.average.toFixed(1)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ONGLET 3 : SALLES DE CLASSE */}
      {subTab === 'salles' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {schoolRooms.map((r) => (
            <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-slate-900">{r.name}</h3>
                <span
                  className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                    r.status === 'Libre'
                      ? 'bg-emerald-50 text-emerald-700'
                      : r.status === 'À réparer'
                      ? 'bg-red-50 text-red-700'
                      : 'bg-[#EFF6FF] text-[#0F3D8A]'
                  }`}
                >
                  {r.status}
                </span>
              </div>
              <p className="mt-2 text-xs font-semibold text-slate-600 tabular-nums">
                Capacité : {r.capacity} places
              </p>
              <p className="mt-1 text-xs text-slate-500">{r.equipment}</p>
            </div>
          ))}
        </div>
      )}

      {/* ONGLET 4 : TABLEAU D'HONNEUR */}
      {subTab === 'honneur' && (
        <div className="rounded-2xl border-2 border-[#0F3D8A] bg-white p-6 text-center shadow-sm">
          <p className="text-xs font-bold uppercase tracking-widest text-[#EA580C]">
            {school.name} · {school.city}
          </p>
          <h2 className="mt-1 text-2xl font-extrabold text-[#0F3D8A] sm:text-3xl">
            TABLEAU D’HONNEUR DU MOIS
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Top 3 des meilleurs élèves — Prêt à afficher au mur ou partager sur WhatsApp / Facebook
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {honorTop3.map((item, idx) => (
              <div
                key={item.student.id}
                onClick={() => setSelectedStudentId(item.student.id)}
                className={`cursor-pointer rounded-2xl border p-5 transition hover:-translate-y-0.5 ${
                  idx === 0
                    ? 'border-[#F97316] bg-[#FFF7ED]'
                    : 'border-slate-200 bg-[#F8FAFC]'
                }`}
              >
                <span
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-sm font-extrabold text-white ${
                    idx === 0 ? 'bg-[#F97316]' : 'bg-[#0F3D8A]'
                  }`}
                >
                  {idx + 1}
                </span>
                <div className="mt-3 flex justify-center">
                  <Avatar src={item.student.photoUrl} name={item.student.firstName} size="xl" />
                </div>
                <h3 className="mt-3 text-lg font-extrabold text-slate-900">
                  {item.student.firstName} {item.student.lastName}
                </h3>
                <p className="text-xs font-semibold text-slate-500">{item.student.className}</p>
                <p className="mt-2 text-2xl font-extrabold text-[#0F3D8A] tabular-nums">
                  {item.average.toFixed(2)}/20
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                const text = `Tableau d'Honneur ${school.name} :\n` +
                  honorTop3.map((h, i) => `${i + 1}. ${h.student.firstName} ${h.student.lastName} (${h.student.className}) — ${h.average.toFixed(2)}/20`).join('\n');
                navigator.clipboard?.writeText(text);
                onToast('Texte du Tableau d’Honneur copié pour WhatsApp / Facebook !');
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F97316] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#EA580C]"
            >
              <Share2 className="h-4 w-4" /> Copier pour Statut WhatsApp / Facebook
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-xl border border-[#0F3D8A] px-5 py-2.5 text-xs font-bold text-[#0F3D8A] hover:bg-[#EFF6FF]"
            >
              Imprimer l’affiche
            </button>
          </div>
        </div>
      )}

      {/* ONGLET 5 : LISTE EXAMENS BEPC / BAC */}
      {subTab === 'examens' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {[
            { exam: 'BEPC' as const, list: bepcList },
            { exam: 'BAC' as const, list: bacList },
          ].map(({ exam, list }) => (
            <div key={exam} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-extrabold text-[#0F3D8A]">
                    Candidats au {exam} ({list.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Liste officielle prête pour l’Inspection académique
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    generateExamListPDF(school, exam, list);
                    onToast(`PDF liste ${exam} téléchargé.`);
                  }}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#F97316] px-3 py-2 text-xs font-bold text-white hover:bg-[#EA580C]"
                >
                  <FileText className="h-3.5 w-3.5" /> Liste {exam} PDF
                </button>
              </div>
              <div className="mt-4 divide-y divide-slate-100">
                {list.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => setSelectedStudentId(c.id)}
                    className="flex cursor-pointer items-center justify-between py-2.5 text-sm hover:bg-slate-50"
                  >
                    <div>
                      <p className="font-bold text-slate-900">
                        {c.firstName} {c.lastName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {c.matricule} · {c.className} · Né(e) le {c.birthDate}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#0F3D8A]">{c.parentPhone}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODALE DÉTAIL COMPLET ÉLÈVE (Médical + Transfert + 5 PDF + Progression + Bourse + Pré-inscription) */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <Avatar
                  src={selectedStudent.photoUrl}
                  name={`${selectedStudent.firstName} ${selectedStudent.lastName}`}
                  size="xl"
                />
                <div>
                  <h3 className="text-xl font-extrabold text-[#0F3D8A]">
                    {selectedStudent.firstName} {selectedStudent.lastName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {selectedStudent.className} · {selectedStudent.matricule} · Né(e) le{' '}
                    {selectedStudent.birthDate} à {selectedStudent.birthPlace}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateStudent(selectedStudent.id, { scholarship: !selectedStudent.scholarship });
                        onToast(selectedStudent.scholarship ? 'Bourse retirée' : 'Bourse attribuée !');
                      }}
                      className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                        selectedStudent.scholarship
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {selectedStudent.scholarship ? '✓ Boursier' : '+ Attribuer bourse'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateStudent(selectedStudent.id, {
                          preRegisteredNextYear: !selectedStudent.preRegisteredNextYear,
                        });
                        onToast('Statut de pré-inscription mis à jour.');
                      }}
                      className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                        selectedStudent.preRegisteredNextYear
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {selectedStudent.preRegisteredNextYear
                        ? '✓ Pré-inscrit année prochaine'
                        : 'Pré-inscrire 2027'}
                    </button>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudentId(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Téléchargements PDF officiels */}
            <div className="mt-5 rounded-xl bg-[#EFF6FF] p-4">
              <p className="mb-2.5 text-xs font-bold uppercase text-[#0F3D8A]">
                Documents PDF officiels prêts à imprimer
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    generateBulletinPDF(school, selectedStudent, state.students, state.grades, state.attendance);
                    onToast('Bulletin PDF téléchargé.');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F3D8A] px-3 py-1.5 text-xs font-bold text-white"
                >
                  <FileText className="h-3.5 w-3.5" /> Bulletin de notes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    generateStudentCardPDF(school, selectedStudent);
                    onToast('Carte d’élève PDF téléchargée.');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#F97316] px-3 py-1.5 text-xs font-bold text-white"
                >
                  <CreditCard className="h-3.5 w-3.5" /> Carte d’élève
                </button>
                <button
                  type="button"
                  onClick={() => {
                    generateSchoolCertificatePDF(school, selectedStudent);
                    onToast('Certificat de scolarité PDF téléchargé.');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#0F3D8A] ring-1 ring-slate-200"
                >
                  Certificat de scolarité
                </button>
                <button
                  type="button"
                  onClick={() => {
                    generateGoodConductPDF(school, selectedStudent, state.behaviorNotes);
                    onToast('Certificat de bonne conduite PDF téléchargé.');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#0F3D8A] ring-1 ring-slate-200"
                >
                  Bonne conduite
                </button>
                <button
                  type="button"
                  onClick={() => {
                    generateLivretScolairePDF(school, selectedStudent, state.grades, state.behaviorNotes, state.attendance);
                    onToast('Livret scolaire annuel PDF téléchargé.');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#0F3D8A] ring-1 ring-slate-200"
                >
                  Livret scolaire
                </button>
              </div>
            </div>

            {/* Fiche médicale & Urgence */}
            <div className="mt-4 rounded-xl border border-red-100 bg-red-50/40 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase text-red-700">
                <HeartPulse className="h-4 w-4" /> Fiche médicale &amp; urgence
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                <div>
                  <span className="text-slate-500">Groupe sanguin</span>
                  <p className="font-extrabold text-red-700">{selectedStudent.medical.bloodGroup}</p>
                </div>
                <div>
                  <span className="text-slate-500">Allergies</span>
                  <p className="font-bold text-slate-800">{selectedStudent.medical.allergies}</p>
                </div>
                <div>
                  <span className="text-slate-500">Maladie</span>
                  <p className="font-bold text-slate-800">{selectedStudent.medical.chronicIllness}</p>
                </div>
                <div>
                  <span className="text-slate-500">Urgence</span>
                  <p className="font-bold text-slate-800">{selectedStudent.medical.emergencyPhone}</p>
                </div>
              </div>
            </div>

            {/* Progression historique 6ème -> Terminale */}
            <div className="mt-4 rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-bold uppercase text-slate-500">
                Historique &amp; progression scolaire
              </p>
              <ProgressionLineChart
                points={selectedStudent.history.map((h) => ({
                  label: `${h.year} ${h.className}`,
                  value: h.average,
                }))}
              />
            </div>

            {/* Transfert d'école en 1 clic */}
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase text-slate-700">
                <ArrowRightLeft className="h-3.5 w-3.5 text-[#F97316]" /> Transfert vers une autre école (1 clic)
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <select
                  value={transferTarget}
                  onChange={(e) => setTransferTarget(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                >
                  {state.schools
                    .filter((s) => s.id !== selectedStudent.schoolId)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.city})
                      </option>
                    ))}
                </select>
                <input
                  value={transferReason}
                  onChange={(e) => setTransferReason(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    onTransferStudent(selectedStudent.id, transferTarget, transferReason);
                    setSelectedStudentId(null);
                  }}
                  className="rounded-lg bg-[#0F3D8A] px-3.5 py-2 text-xs font-bold text-white"
                >
                  Transférer
                </button>
              </div>
              {selectedStudent.transferLog && selectedStudent.transferLog.length > 0 && (
                <div className="mt-2 text-[11px] text-slate-600">
                  Dernier transfert : {selectedStudent.transferLog[0].fromCity} →{' '}
                  {selectedStudent.transferLog[0].toSchool} ({selectedStudent.transferLog[0].date})
                </div>
              )}
            </div>

            <div className="mt-5 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  onDeleteStudent(selectedStudent.id);
                  setSelectedStudentId(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Supprimer
              </button>
              <button
                type="button"
                onClick={() => setSelectedStudentId(null)}
                className="rounded-lg bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODALE AJOUT ÉLÈVE (avec alerte anti-fraude / doublon) */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#0F3D8A]">Inscrire un nouvel élève</h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {duplicateHit && (
              <div className="mt-3 rounded-xl border border-red-300 bg-red-50 p-3 text-xs font-bold text-red-800">
                Attention, élève déjà inscrit à{' '}
                {state.schools.find((x) => x.id === duplicateHit.schoolId)?.name || school.name} (
                {duplicateHit.matricule} — {duplicateHit.className}) !
              </div>
            )}

            <form onSubmit={handleCreateStudent} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Prénom *"
                  value={newForm.firstName}
                  onChange={(e) => setNewForm({ ...newForm, firstName: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="Nom *"
                  value={newForm.lastName}
                  onChange={(e) => setNewForm({ ...newForm, lastName: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={newForm.classId}
                  onChange={(e) => setNewForm({ ...newForm, classId: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {schoolClasses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={newForm.birthDate}
                  onChange={(e) => setNewForm({ ...newForm, birthDate: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Nom du parent *"
                  value={newForm.parentName}
                  onChange={(e) => setNewForm({ ...newForm, parentName: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="Téléphone parent"
                  value={newForm.parentPhone}
                  onChange={(e) => setNewForm({ ...newForm, parentPhone: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="Groupe sanguin (ex: O+)"
                  value={newForm.bloodGroup}
                  onChange={(e) => setNewForm({ ...newForm, bloodGroup: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  placeholder="Allergies"
                  value={newForm.allergies}
                  onChange={(e) => setNewForm({ ...newForm, allergies: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex flex-wrap gap-4 text-xs font-medium">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={newForm.canteenSubscribed}
                    onChange={(e) => setNewForm({ ...newForm, canteenSubscribed: e.target.checked })}
                  />
                  Cantine (500 FCFA/j)
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={newForm.busSubscribed}
                    onChange={(e) => setNewForm({ ...newForm, busSubscribed: e.target.checked })}
                  />
                  Bus (10 000 FCFA/mois)
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={newForm.scholarship}
                    onChange={(e) => setNewForm({ ...newForm, scholarship: e.target.checked })}
                  />
                  Boursier
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-bold"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#F97316] px-4 py-2 text-xs font-bold text-white"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

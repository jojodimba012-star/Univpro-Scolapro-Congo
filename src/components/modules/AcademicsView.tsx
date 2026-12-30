import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  Camera,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  Phone,
  Plus,
  X,
  XCircle,
} from 'lucide-react';
import type { AttendanceRecord, GradeEntry, HomeworkItem, ScolaProState } from '../../types';
import {
  buildWhatsAppLink,
  computeClassRanking,
  hasThreeConsecutiveAbsences,
} from '../../utils/storage';
import { generateBulletinPDF, generateLivretScolairePDF } from '../../utils/pdfGenerator';
import { Avatar } from '../Avatar';

export type AcademicsSubTab = 'notes' | 'absences' | 'devoirs' | 'emploi' | 'fournitures';

interface AcademicsViewProps {
  state: ScolaProState;
  initialSubTab?: AcademicsSubTab;
  onAddGrade: (entry: Omit<GradeEntry, 'id'>) => void;
  onAddAttendance: (entry: Omit<AttendanceRecord, 'id'>) => void;
  onAddHomework: (item: Omit<HomeworkItem, 'id'>) => void;
  onToggleHomeworkCheck: (homeworkId: string, studentId: string) => void;
  onToast: (msg: string) => void;
}

export const AcademicsView: React.FC<AcademicsViewProps> = ({
  state,
  initialSubTab,
  onAddGrade,
  onAddAttendance,
  onAddHomework,
  onToggleHomeworkCheck,
  onToast,
}) => {
  const school = state.schools.find((s) => s.id === state.activeSchoolId) || state.schools[0];
  const [subTab, setSubTab] = useState<AcademicsSubTab>(initialSubTab || 'notes');
  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab]);
  const [selectedClassId, setSelectedClassId] = useState(state.classes[0]?.id || 'c-6a');
  const [previewImg, setPreviewImg] = useState<{ src: string; caption: string } | null>(null);

  // Formulaire nouvelle note
  const [gradeForm, setGradeForm] = useState({
    studentId: state.students[0]?.id || 's-kevin',
    subject: 'Mathématiques',
    score: '16',
    coef: '3',
    type: 'Devoir' as 'Devoir' | 'Interrogation' | 'Examen',
  });

  // Formulaire absence / retard
  const [attForm, setAttForm] = useState({
    studentId: state.students[0]?.id || 's-kevin',
    type: 'retard' as 'absent' | 'retard',
    arrivalTime: '08:15',
    reason: 'Retard du matin',
  });

  // Formulaire devoir + photo tableau
  const [hwForm, setHwForm] = useState({
    classId: state.classes[0]?.id || 'c-6a',
    subject: 'Mathématiques',
    title: '',
    description: '',
    dueDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    kind: 'Devoir' as 'Devoir' | 'Examen',
    photoDataUrl: '',
  });

  const ranking = computeClassRanking(selectedClassId, state.students, state.grades);
  const currentMonth = new Date().toISOString().slice(0, 7);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setHwForm((prev) => ({ ...prev, photoDataUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'notes', label: 'Notes & Classement', icon: FileText },
          { id: 'absences', label: 'Absences & Retards', icon: Clock },
          { id: 'devoirs', label: 'Devoirs & Photos tableau', icon: BookOpen },
          { id: 'emploi', label: 'Emploi du temps', icon: Calendar },
          { id: 'fournitures', label: 'Fournitures scolaires', icon: ClipboardList },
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

      {/* ONGLET 1 : NOTES & BULLETINS PDF */}
      {subTab === 'notes' && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="space-y-4 xl:col-span-8">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-[#0F3D8A]">
                    Classement automatique &amp; Bulletins PDF
                  </h2>
                  <p className="text-xs text-slate-500">
                    La moyenne et le rang se recalculent automatiquement à chaque note ajoutée
                  </p>
                </div>
                <select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-[#0F3D8A]"
                >
                  {state.classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="divide-y divide-slate-100">
                {ranking.map((entry) => (
                  <div
                    key={entry.student.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-white ${
                          entry.rank === 1 ? 'bg-[#F97316]' : 'bg-[#0F3D8A]'
                        }`}
                      >
                        {entry.rankLabel}
                      </span>
                      <Avatar src={entry.student.photoUrl} name={entry.student.firstName} size="md" />
                      <div>
                        <p className="font-bold text-slate-900">
                          {entry.student.firstName} {entry.student.lastName}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {state.grades.filter((g) => g.studentId === entry.student.id).length} note(s) enregistrée(s)
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="mr-2 text-lg font-extrabold text-[#0F3D8A] tabular-nums">
                        {entry.average.toFixed(2)}/20
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          generateBulletinPDF(school, entry.student, state.students, state.grades, state.attendance);
                          onToast(`Bulletin PDF de ${entry.student.firstName} téléchargé.`);
                        }}
                        className="rounded-lg bg-[#EFF6FF] px-2.5 py-1.5 text-[11px] font-bold text-[#0F3D8A] hover:bg-[#DBEAFE]"
                      >
                        Bulletin PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          generateLivretScolairePDF(school, entry.student, state.grades, state.behaviorNotes, state.attendance);
                          onToast(`Livret scolaire PDF de ${entry.student.firstName} téléchargé.`);
                        }}
                        className="rounded-lg bg-[#FFF7ED] px-2.5 py-1.5 text-[11px] font-bold text-[#EA580C] hover:bg-orange-100"
                      >
                        Livret PDF
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const stu = state.students.find((s) => s.id === gradeForm.studentId);
              if (!stu) return;
              const score = Math.min(20, Math.max(0, parseFloat(gradeForm.score) || 0));
              onAddGrade({
                studentId: stu.id,
                classId: stu.classId,
                subject: gradeForm.subject,
                trimester: 2,
                score,
                coef: parseInt(gradeForm.coef, 10) || 1,
                type: gradeForm.type,
                date: new Date().toISOString().slice(0, 10),
                teacherName: 'M. Paul Ngoma',
              });
              onToast(`Note ${score}/20 ajoutée pour ${stu.firstName}.`);
            }}
            className="h-fit rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-4"
          >
            <h3 className="text-sm font-bold text-slate-900">Saisir une note</h3>
            <div className="mt-3 space-y-3">
              <select
                value={gradeForm.studentId}
                onChange={(e) => setGradeForm({ ...gradeForm, studentId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                {state.students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.firstName} {s.lastName} ({s.className})
                  </option>
                ))}
              </select>
              <input
                value={gradeForm.subject}
                onChange={(e) => setGradeForm({ ...gradeForm, subject: e.target.value })}
                placeholder="Matière"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="20"
                  value={gradeForm.score}
                  onChange={(e) => setGradeForm({ ...gradeForm, score: e.target.value })}
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                  placeholder="/20"
                />
                <input
                  type="number"
                  min="1"
                  max="6"
                  value={gradeForm.coef}
                  onChange={(e) => setGradeForm({ ...gradeForm, coef: e.target.value })}
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                  placeholder="Coef"
                />
                <select
                  value={gradeForm.type}
                  onChange={(e) => setGradeForm({ ...gradeForm, type: e.target.value as 'Devoir' | 'Interrogation' | 'Examen' })}
                  className="rounded-lg border border-slate-300 px-2 py-2 text-xs"
                >
                  <option value="Devoir">Devoir</option>
                  <option value="Interrogation">Interro</option>
                  <option value="Examen">Examen</option>
                </select>
              </div>
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#F97316] py-2.5 text-xs font-bold text-white hover:bg-[#EA580C]"
              >
                <Plus className="h-4 w-4" /> Enregistrer la note
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ONGLET 2 : ABSENCES & RETARDS + ALERTE 3 JOURS */}
      {subTab === 'absences' && (
        <div className="space-y-4">
          {state.students
            .filter((s) => hasThreeConsecutiveAbsences(s.id, state.attendance) >= 3)
            .map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
              >
                <div className="flex items-center gap-3">
                  <AlertTriangle className="h-5 w-5 shrink-0 text-red-600" />
                  <div>
                    <p className="font-extrabold">
                      Attention {s.firstName} absent 3 jours consécutifs, appeler parents !
                    </p>
                    <p className="text-xs text-red-700">
                      {s.className} · Parent : {s.parentName} ({s.parentPhone})
                    </p>
                  </div>
                </div>
                <a
                  href={buildWhatsAppLink(
                    s.parentPhone,
                    `Bonjour ${s.parentName}, nous constatons que ${s.firstName} (${s.className}) est absent depuis 3 jours consécutifs à ${school.name}. Merci de nous contacter.`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-bold text-white"
                >
                  <Phone className="h-3.5 w-3.5" /> Appeler / WhatsApp
                </a>
              </div>
            ))}

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-8">
              <h3 className="text-sm font-bold text-slate-900">
                Historique des absences &amp; retards (compteur mensuel)
              </h3>
              <div className="mt-3 divide-y divide-slate-100">
                {state.attendance
                  .filter((a) => a.type !== 'present')
                  .map((a) => {
                    const stu = state.students.find((s) => s.id === a.studentId);
                    if (!stu) return null;
                    const monthLateCount = state.attendance.filter(
                      (x) =>
                        x.studentId === stu.id &&
                        x.type === 'retard' &&
                        x.date.startsWith(currentMonth)
                    ).length;
                    return (
                      <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
                        <div className="flex items-center gap-3">
                          <Avatar src={stu.photoUrl} name={stu.firstName} size="sm" />
                          <div>
                            <p className="font-bold text-slate-900">
                              {stu.firstName} {stu.lastName} ({stu.className})
                            </p>
                            <p className="text-slate-500">
                              {a.date}
                              {a.arrivalTime ? ` · arrivé à ${a.arrivalTime}` : ''} · {a.reason}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-md px-2 py-0.5 font-bold ${
                              a.type === 'absent'
                                ? 'bg-red-50 text-red-700'
                                : 'bg-amber-50 text-amber-800'
                            }`}
                          >
                            {a.type === 'absent' ? 'Absent' : `Retard (${monthLateCount}/mois)`}
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const stu = state.students.find((s) => s.id === attForm.studentId);
                if (!stu) return;
                onAddAttendance({
                  studentId: stu.id,
                  classId: stu.classId,
                  date: new Date().toISOString().slice(0, 10),
                  type: attForm.type,
                  arrivalTime: attForm.type === 'retard' ? attForm.arrivalTime : undefined,
                  reason: attForm.reason,
                  justified: false,
                  notifiedParent: true,
                });
                onToast(`${attForm.type === 'absent' ? 'Absence' : 'Retard'} enregistré pour ${stu.firstName}.`);
              }}
              className="h-fit rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-4"
            >
              <h3 className="text-sm font-bold text-slate-900">Signaler absence / retard</h3>
              <div className="mt-3 space-y-3">
                <select
                  value={attForm.studentId}
                  onChange={(e) => setAttForm({ ...attForm, studentId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  {state.students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.firstName} {s.lastName} ({s.className})
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={attForm.type}
                    onChange={(e) => setAttForm({ ...attForm, type: e.target.value as 'absent' | 'retard' })}
                    className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                  >
                    <option value="retard">Retard</option>
                    <option value="absent">Absent</option>
                  </select>
                  {attForm.type === 'retard' && (
                    <input
                      type="time"
                      value={attForm.arrivalTime}
                      onChange={(e) => setAttForm({ ...attForm, arrivalTime: e.target.value })}
                      className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                    />
                  )}
                </div>
                <input
                  value={attForm.reason}
                  onChange={(e) => setAttForm({ ...attForm, reason: e.target.value })}
                  placeholder="Motif"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#0F3D8A] py-2.5 text-xs font-bold text-white hover:bg-[#154CA8]"
                >
                  Enregistrer &amp; notifier parent
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ONGLET 3 : DEVOIRS, PHOTO TABLEAU NOIR & CONTRÔLE ✅/❌ */}
      {subTab === 'devoirs' && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="space-y-4 xl:col-span-8">
            {state.homework.map((hw) => {
              const clsStudents = state.students.filter((s) => s.classId === hw.classId);
              return (
                <div key={hw.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                            hw.kind === 'Examen'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-[#EFF6FF] text-[#0F3D8A]'
                          }`}
                        >
                          {hw.kind}
                        </span>
                        <span className="text-xs font-semibold text-slate-500">
                          {hw.className} · {hw.subject} · pour le {hw.dueDate}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-base font-extrabold text-slate-900">
                        {hw.title}
                      </h3>
                      <p className="mt-1 text-sm text-slate-600">{hw.description}</p>
                    </div>
                  </div>

                  {hw.photoDataUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewImg({
                          src: hw.photoDataUrl!,
                          caption: hw.photoCaption || hw.title,
                        })
                      }
                      className="mt-3 block w-full overflow-hidden rounded-xl border border-slate-200 text-left transition hover:opacity-95"
                    >
                      <img
                        src={hw.photoDataUrl}
                        alt={hw.photoCaption || hw.title}
                        className="max-h-56 w-full object-cover"
                      />
                    </button>
                  )}

                  {/* Contrôle ✅ / ❌ fait ou pas fait */}
                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <p className="mb-2 text-[11px] font-bold uppercase text-slate-400">
                      Contrôle des devoirs (cliquez pour cocher)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {clsStudents.map((stu) => {
                        const done = Boolean(hw.studentChecks[stu.id]);
                        return (
                          <button
                            key={stu.id}
                            type="button"
                            onClick={() => onToggleHomeworkCheck(hw.id, stu.id)}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                              done
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                : 'border-red-200 bg-red-50 text-red-700'
                            }`}
                          >
                            {done ? (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            ) : (
                              <XCircle className="h-3.5 w-3.5" />
                            )}
                            {stu.firstName} {done ? 'a fait' : "n'a pas fait"}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!hwForm.title.trim()) return;
              const cls = state.classes.find((c) => c.id === hwForm.classId) || state.classes[0];
              onAddHomework({
                classId: cls.id,
                className: cls.name,
                subject: hwForm.subject,
                teacherId: 't-paul',
                teacherName: 'M. Paul Ngoma',
                title: hwForm.title.trim(),
                description: hwForm.description.trim() || 'Voir consigne au tableau.',
                dueDate: hwForm.dueDate,
                kind: hwForm.kind,
                photoDataUrl: hwForm.photoDataUrl || undefined,
                photoCaption: hwForm.photoDataUrl ? `Photo tableau — ${cls.name}` : undefined,
                studentChecks: {},
              });
              setHwForm({ ...hwForm, title: '', description: '', photoDataUrl: '' });
              onToast('Devoir publié avec succès.');
            }}
            className="h-fit rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-4"
          >
            <h3 className="text-sm font-bold text-slate-900">Publier devoir + photo du tableau</h3>
            <div className="mt-3 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={hwForm.classId}
                  onChange={(e) => setHwForm({ ...hwForm, classId: e.target.value })}
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                >
                  {state.classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={hwForm.kind}
                  onChange={(e) => setHwForm({ ...hwForm, kind: e.target.value as 'Devoir' | 'Examen' })}
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                >
                  <option value="Devoir">Devoir</option>
                  <option value="Examen">Examen</option>
                </select>
              </div>
              <input
                value={hwForm.subject}
                onChange={(e) => setHwForm({ ...hwForm, subject: e.target.value })}
                placeholder="Matière"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                required
                value={hwForm.title}
                onChange={(e) => setHwForm({ ...hwForm, title: e.target.value })}
                placeholder="Titre (ex: Devoir Math pour demain)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <textarea
                rows={2}
                value={hwForm.description}
                onChange={(e) => setHwForm({ ...hwForm, description: e.target.value })}
                placeholder="Consignes..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                type="date"
                value={hwForm.dueDate}
                onChange={(e) => setHwForm({ ...hwForm, dueDate: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#0F3D8A]/40 bg-[#EFF6FF] py-2.5 text-xs font-bold text-[#0F3D8A] hover:bg-[#DBEAFE]">
                <Camera className="h-4 w-4" />
                <span>{hwForm.photoDataUrl ? 'Photo ajoutée (changer)' : 'Ajouter photo du tableau'}</span>
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              </label>
              <button
                type="submit"
                className="w-full rounded-lg bg-[#F97316] py-2.5 text-xs font-bold text-white hover:bg-[#EA580C]"
              >
                Publier aux parents &amp; élèves
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ONGLET 4 : EMPLOI DU TEMPS */}
      {subTab === 'emploi' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-base font-extrabold text-[#0F3D8A]">
            Emploi du temps des classes &amp; enseignants
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {state.schedule.map((slot) => (
              <div key={slot.id} className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-extrabold text-[#EA580C]">{slot.day}</span>
                  <span className="font-bold text-slate-600 tabular-nums">
                    {slot.startTime} - {slot.endTime}
                  </span>
                </div>
                <p className="mt-2 text-base font-extrabold text-[#0F3D8A]">{slot.subject}</p>
                <p className="text-xs text-slate-600">
                  {slot.className} · {slot.roomName} · {slot.teacherName}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ONGLET 5 : LISTE DE FOURNITURES */}
      {subTab === 'fournitures' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {state.classes.map((cls) => (
            <div key={cls.id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="text-base font-extrabold text-[#0F3D8A]">
                Liste des fournitures — {cls.name}
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                {cls.suppliesList.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#F97316]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {/* Lightbox photo tableau */}
      {previewImg && (
        <div
          onClick={() => setPreviewImg(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
        >
          <div className="relative max-w-3xl overflow-hidden rounded-2xl bg-white p-2">
            <button
              type="button"
              onClick={() => setPreviewImg(null)}
              className="absolute right-4 top-4 rounded-full bg-slate-900/70 p-1.5 text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <img src={previewImg.src} alt={previewImg.caption} className="max-h-[80vh] w-full rounded-xl object-contain" />
            <p className="py-2 text-center text-xs font-bold text-slate-700">{previewImg.caption}</p>
          </div>
        </div>
      )}
    </div>
  );
};

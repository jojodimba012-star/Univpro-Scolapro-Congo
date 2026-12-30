import React, { useState } from 'react';
import {
  BookOpen,
  Calendar,
  Camera,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  MessageSquare,
  Plus,
  Send,
  Star,
  Users,
} from 'lucide-react';
import type {
  AttendanceRecord,
  GradeEntry,
  HomeworkItem,
  ScolaProState,
} from '../../types';
import { Avatar } from '../Avatar';

export type TeacherTab = 'classes' | 'notes' | 'devoirs' | 'emploi' | 'profil';

interface TeacherPortalViewProps {
  tab: TeacherTab;
  state: ScolaProState;
  teacherId?: string;
  onAddGrade: (entry: Omit<GradeEntry, 'id'>) => void;
  onAddAttendance: (entry: Omit<AttendanceRecord, 'id'>) => void;
  onAddHomework: (item: Omit<HomeworkItem, 'id'>) => void;
  onToggleHomeworkCheck: (homeworkId: string, studentId: string) => void;
  onToggleTeacherLeave: (teacherId: string) => void;
  onSendMessage: (
    text: string,
    senderRole: 'parent' | 'enseignant',
    meta?: { threadKey?: string; studentId?: string; senderName?: string }
  ) => void;
  onToast: (msg: string) => void;
}

export const TeacherPortalView: React.FC<TeacherPortalViewProps> = ({
  tab,
  state,
  teacherId,
  onAddGrade,
  onAddAttendance,
  onAddHomework,
  onToggleHomeworkCheck,
  onToggleTeacherLeave,
  onSendMessage,
  onToast,
}) => {
  const teacher =
    (teacherId ? state.teachers.find((t) => t.id === teacherId) : undefined) ||
    state.teachers[0];

  // Filtrage STRICT sur SES classes, SES élèves, SES notes, SES devoirs, SON emploi du temps, SES livres
  const myClassNames = new Set(teacher.classes);
  const myClasses = state.classes.filter((c) => myClassNames.has(c.name));
  const myClassIds = new Set(myClasses.map((c) => c.id));
  const myStudents = state.students.filter((s) => myClassIds.has(s.classId) || myClassNames.has(s.className));
  const myGrades = state.grades.filter(
    (g) => g.teacherName.includes(teacher.lastName) || g.teacherName.includes(teacher.firstName)
  );
  const myHomework = state.homework.filter((h) => h.teacherId === teacher.id);
  const mySchedule = state.schedule.filter((sc) => sc.teacherId === teacher.id);
  const mySupplies = state.teacherSupplies.filter((sup) => sup.teacherId === teacher.id);
  const myAttendance = state.attendance.filter((a) => myClassIds.has(a.classId));

  const [selectedStudentId, setSelectedStudentId] = useState(myStudents[0]?.id || '');
  const [score, setScore] = useState('15');
  const [coef, setCoef] = useState('3');
  const [kind, setKind] = useState<'Devoir' | 'Interrogation' | 'Examen'>('Devoir');

  const [attType, setAttType] = useState<'absent' | 'retard'>('retard');
  const [attReason, setAttReason] = useState('Retard du matin');

  const [hwTitle, setHwTitle] = useState('');
  const [hwDesc, setHwDesc] = useState('');
  const [hwClassId, setHwClassId] = useState(myClasses[0]?.id || 'c-6a');
  const [hwPhoto, setHwPhoto] = useState('');

  const [chatInput, setChatInput] = useState('');

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setHwPhoto(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FFD700]/35 bg-[#0B0D12] p-4">
        <div className="flex items-center gap-3">
          <Avatar src={teacher.photoUrl} name={`${teacher.firstName} ${teacher.lastName}`} size="lg" />
          <div>
            <p className="text-xs font-bold uppercase text-[#FFD700]">
              Espace Enseignant · {teacher.subject}
            </p>
            <h2 className="text-base font-extrabold text-white">
              {teacher.title} {teacher.firstName} {teacher.lastName}
            </h2>
            <p className="text-[11px] text-slate-400">
              Mes classes uniquement : {teacher.classes.join(' · ')} (aucun accès aux finances ni aux autres profs)
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onToggleTeacherLeave(teacher.id)}
          className={`rounded-xl px-3.5 py-2 text-xs font-extrabold ${
            teacher.isOnLeaveToday
              ? 'bg-emerald-600 text-white'
              : 'border border-red-500/45 bg-red-950/60 text-red-200'
          }`}
        >
          {teacher.isOnLeaveToday ? 'Marquer présent' : "Je suis absent aujourd'hui"}
        </button>
      </div>

      {/* ONGLET 1 : MES CLASSES & MES ÉLÈVES */}
      {tab === 'classes' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {myClasses.map((c) => {
              const count = myStudents.filter((s) => s.classId === c.id).length;
              return (
                <div key={c.id} className="rounded-2xl border border-white/10 bg-[#0B0D12] p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-extrabold text-[#FFD700]">{c.name}</h3>
                    <span className="rounded-md bg-[#081226] px-2 py-0.5 text-[11px] font-bold text-slate-200">
                      {c.roomName}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{count} élève(s) suivi(s) · {c.level}</p>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0B0D12] overflow-hidden">
            <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3 text-sm font-extrabold text-[#FFD700]">
              <Users className="h-4 w-4" /> Mes élèves ({myStudents.length})
            </div>
            <div className="divide-y divide-white/10">
              {myStudents.map((s) => (
                <div key={s.id} className="flex items-center justify-between px-4 py-3 text-sm">
                  <div className="flex items-center gap-3">
                    <Avatar src={s.photoUrl} name={`${s.firstName} ${s.lastName}`} size="sm" />
                    <div>
                      <p className="font-bold text-white">{s.firstName} {s.lastName}</p>
                      <p className="text-xs text-slate-400">{s.className} · {s.matricule}</p>
                    </div>
                  </div>
                  <span className="text-xs text-slate-300">{s.parentName}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ONGLET 2 : MES NOTES & ABSENCES DE MES CLASSES */}
      {tab === 'notes' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const stu = myStudents.find((s) => s.id === selectedStudentId);
                if (!stu) return;
                onAddGrade({
                  studentId: stu.id,
                  classId: stu.classId,
                  subject: teacher.subject,
                  trimester: 2,
                  score: Math.min(20, Math.max(0, Number(score) || 0)),
                  coef: Math.max(1, Number(coef) || 1),
                  type: kind,
                  date: new Date().toISOString().slice(0, 10),
                  teacherName: `${teacher.title === 'Monsieur' ? 'M.' : 'Mme'} ${teacher.firstName} ${teacher.lastName}`,
                });
                onToast(`Note enregistrée pour ${stu.firstName} (${score}/20).`);
              }}
              className="rounded-2xl border border-[#FFD700]/30 bg-[#0B0D12] p-4 space-y-3"
            >
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#FFD700]">
                <FileText className="h-4 w-4" /> Saisir une note ({teacher.subject})
              </h3>
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full rounded-xl border border-white/20 bg-[#05070B] px-3 py-2 text-sm text-white"
              >
                {myStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.firstName} {s.lastName} ({s.className})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="20"
                  value={score}
                  onChange={(e) => setScore(e.target.value)}
                  placeholder="/20"
                  className="rounded-xl border border-white/20 bg-[#05070B] px-3 py-2 text-sm text-white"
                />
                <input
                  type="number"
                  min="1"
                  max="6"
                  value={coef}
                  onChange={(e) => setCoef(e.target.value)}
                  placeholder="Coef"
                  className="rounded-xl border border-white/20 bg-[#05070B] px-3 py-2 text-sm text-white"
                />
                <select
                  value={kind}
                  onChange={(e) => setKind(e.target.value as typeof kind)}
                  className="rounded-xl border border-white/20 bg-[#05070B] px-2 py-2 text-xs text-white"
                >
                  <option value="Devoir">Devoir</option>
                  <option value="Interrogation">Interro</option>
                  <option value="Examen">Examen</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-[#FFD700] py-2.5 text-xs font-extrabold text-[#05070B]"
              >
                Enregistrer la note
              </button>
            </form>

            <div className="rounded-2xl border border-white/10 bg-[#0B0D12] divide-y divide-white/10">
              <div className="px-4 py-3 text-xs font-extrabold text-[#FFD700]">
                Mes notes saisies uniquement ({myGrades.length})
              </div>
              {myGrades.map((g) => {
                const stu = state.students.find((s) => s.id === g.studentId);
                return (
                  <div key={g.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                    <div>
                      <p className="font-bold text-white">{stu ? `${stu.firstName} ${stu.lastName}` : 'Élève'}</p>
                      <p className="text-slate-400">{g.subject} · {g.type} · {g.date}</p>
                    </div>
                    <span className="font-extrabold text-[#FFD700] tabular-nums">{g.score}/20</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const stu = myStudents.find((s) => s.id === selectedStudentId);
                if (!stu) return;
                onAddAttendance({
                  studentId: stu.id,
                  classId: stu.classId,
                  date: new Date().toISOString().slice(0, 10),
                  type: attType,
                  arrivalTime: attType === 'retard' ? '08:20' : undefined,
                  reason: attReason,
                  justified: false,
                  notifiedParent: true,
                });
                onToast(`${attType === 'absent' ? 'Absence' : 'Retard'} enregistré(e) pour ${stu.firstName}.`);
              }}
              className="rounded-2xl border border-white/10 bg-[#0B0D12] p-4 space-y-3"
            >
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#FFD700]">
                <Clock className="h-4 w-4" /> Absences &amp; Retards (mes classes)
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAttType('retard')}
                  className={`rounded-xl py-2 text-xs font-extrabold ${attType === 'retard' ? 'bg-[#FFD700] text-[#05070B]' : 'bg-[#05070B] text-slate-300 border border-white/15'}`}
                >
                  Retard
                </button>
                <button
                  type="button"
                  onClick={() => setAttType('absent')}
                  className={`rounded-xl py-2 text-xs font-extrabold ${attType === 'absent' ? 'bg-red-600 text-white' : 'bg-[#05070B] text-slate-300 border border-white/15'}`}
                >
                  Absent
                </button>
              </div>
              <input
                value={attReason}
                onChange={(e) => setAttReason(e.target.value)}
                placeholder="Motif"
                className="w-full rounded-xl border border-white/20 bg-[#05070B] px-3 py-2 text-xs text-white"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-[#081226] border border-[#FFD700]/45 py-2 text-xs font-bold text-[#FFD700]"
              >
                Enregistrer pour {myStudents.find((s) => s.id === selectedStudentId)?.firstName || 'élève'}
              </button>
            </form>

            <div className="rounded-2xl border border-white/10 bg-[#0B0D12] p-4 space-y-2">
              <p className="text-xs font-extrabold text-[#FFD700]">Historique récent ({myAttendance.length})</p>
              {myAttendance.slice(0, 6).map((a) => {
                const stu = state.students.find((s) => s.id === a.studentId);
                return (
                  <p key={a.id} className="text-xs text-slate-300">
                    • {a.date} — <strong>{stu?.firstName}</strong> :{' '}
                    <span className={a.type === 'absent' ? 'text-[#F87171]' : 'text-[#FFD700]'}>{a.type}</span>
                  </p>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ONGLET 3 : MES DEVOIRS, EXAMENS, PHOTOS TABLEAU & CONTRÔLE */}
      {tab === 'devoirs' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!hwTitle.trim()) return;
              const cls = myClasses.find((c) => c.id === hwClassId) || myClasses[0];
              onAddHomework({
                classId: cls.id,
                className: cls.name,
                subject: teacher.subject,
                teacherId: teacher.id,
                teacherName: `${teacher.title === 'Monsieur' ? 'M.' : 'Mme'} ${teacher.firstName} ${teacher.lastName}`,
                title: hwTitle.trim(),
                description: hwDesc.trim() || 'À rendre au prochain cours.',
                dueDate: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10),
                kind: 'Devoir',
                photoDataUrl: hwPhoto || undefined,
                photoCaption: hwPhoto ? `Tableau — ${cls.name}` : undefined,
                studentChecks: {},
              });
              setHwTitle('');
              setHwDesc('');
              setHwPhoto('');
              onToast('Devoir publié pour votre classe !');
            }}
            className="rounded-2xl border border-[#FFD700]/30 bg-[#0B0D12] p-4 space-y-3"
          >
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#FFD700]">
              <Plus className="h-4 w-4" /> Publier un devoir / photo du tableau
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <select
                value={hwClassId}
                onChange={(e) => setHwClassId(e.target.value)}
                className="rounded-xl border border-white/20 bg-[#05070B] px-3 py-2 text-xs text-white"
              >
                {myClasses.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <input
                value={hwTitle}
                onChange={(e) => setHwTitle(e.target.value)}
                placeholder="Titre du devoir *"
                className="rounded-xl border border-white/20 bg-[#05070B] px-3 py-2 text-xs text-white"
              />
            </div>
            <textarea
              value={hwDesc}
              onChange={(e) => setHwDesc(e.target.value)}
              placeholder="Consignes..."
              rows={2}
              className="w-full rounded-xl border border-white/20 bg-[#05070B] px-3 py-2 text-xs text-white"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#FFD700]/40 bg-[#081226] px-3 py-2 text-xs font-bold text-[#FFD700]">
                <Camera className="h-4 w-4" /> Ajouter photo du tableau
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              </label>
              <button
                type="submit"
                className="rounded-xl bg-[#FFD700] px-4 py-2 text-xs font-extrabold text-[#05070B]"
              >
                Publier
              </button>
            </div>
          </form>

          {myHomework.map((hw) => {
            const clsStudents = myStudents.filter((s) => s.classId === hw.classId);
            return (
              <div key={hw.id} className="rounded-2xl border border-white/10 bg-[#0B0D12] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-[#FFD700]">{hw.className} · {hw.kind}</p>
                    <h4 className="text-base font-extrabold text-white">{hw.title}</h4>
                  </div>
                  <span className="text-xs text-slate-400">Pour le {hw.dueDate}</span>
                </div>
                {hw.photoDataUrl && (
                  <img src={hw.photoDataUrl} alt={hw.title} className="max-h-48 w-full rounded-xl object-cover" />
                )}
                <div className="flex flex-wrap gap-2">
                  {clsStudents.map((s) => {
                    const done = Boolean(hw.studentChecks[s.id]);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => onToggleHomeworkCheck(hw.id, s.id)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                          done ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40' : 'bg-[#081226] text-slate-300 border border-white/10'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> {s.firstName} : {done ? 'Fait' : 'Non fait'}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ONGLET 4 : MON EMPLOI DU TEMPS & CHAT PARENTS */}
      {tab === 'emploi' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-[#0B0D12] p-4 space-y-2.5">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#FFD700]">
              <Calendar className="h-4 w-4" /> Mon emploi du temps
            </h3>
            {mySchedule.map((slot) => (
              <div key={slot.id} className="flex items-center justify-between rounded-xl bg-[#081226] p-3 text-xs">
                <div>
                  <p className="font-bold text-white">{slot.day} · {slot.startTime} - {slot.endTime}</p>
                  <p className="text-slate-400">{slot.className} · {slot.roomName}</p>
                </div>
                <span className="font-bold text-[#FFD700]">{slot.subject}</span>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0B0D12] p-4 space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#FFD700]">
              <MessageSquare className="h-4 w-4" /> Chat avec les parents de mes élèves
            </h3>
            <div className="max-h-60 space-y-2 overflow-y-auto">
              {state.chatMessages
                .filter(
                  (m) =>
                    m.threadKey.endsWith(`__${teacher.id}`) ||
                    myStudents.some((st) => st.id === m.studentId)
                )
                .map((m) => (
                  <div
                    key={m.id}
                    className={`max-w-[85%] rounded-xl p-2.5 text-xs ${
                      m.senderRole === 'enseignant'
                        ? 'ml-auto bg-[#FFD700] text-[#05070B]'
                        : 'bg-[#081226] text-slate-200 border border-white/10'
                    }`}
                  >
                    <p className="font-bold">{m.senderName}</p>
                    <p>{m.text}</p>
                  </div>
                ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!chatInput.trim()) return;
                const targetStudent = myStudents.find((s) => s.id === selectedStudentId) || myStudents[0];
                onSendMessage(chatInput.trim(), 'enseignant', {
                  threadKey: `${targetStudent?.siblingGroupId || 'fam-moukala'}__${teacher.id}`,
                  studentId: targetStudent?.id || 's-kevin',
                  senderName: `${teacher.title === 'Monsieur' ? 'M.' : 'Mme'} ${teacher.firstName} ${teacher.lastName}`,
                });
                setChatInput('');
              }}
              className="flex gap-2"
            >
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Répondre au parent..."
                className="flex-1 rounded-xl border border-white/20 bg-[#05070B] px-3 py-2 text-xs text-white"
              />
              <button type="submit" className="rounded-xl bg-[#FFD700] px-3 py-2 text-[#05070B]">
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ONGLET 5 : MON ÉVALUATION & MES LIVRES */}
      {tab === 'profil' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-[#0B0D12] p-4 space-y-2.5">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#FFD700]">
              <Star className="h-4 w-4" /> Mon évaluation personnelle
            </h3>
            {teacher.evaluations.map((ev) => (
              <div key={ev.id} className="rounded-xl bg-[#081226] p-3 text-xs space-y-1">
                <p className="text-slate-400">{ev.date}</p>
                <p className="font-bold text-white">
                  Ponctualité : {ev.punctuality}/20 · Pédagogie : {ev.pedagogy}/20 · Discipline : {ev.discipline}/20
                </p>
                <p className="text-slate-300">{ev.comment}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0B0D12] p-4 space-y-2.5">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#FFD700]">
              <ClipboardList className="h-4 w-4" /> Suivi de mes livres &amp; matériel
            </h3>
            {mySupplies.map((sup) => (
              <div key={sup.id} className="flex items-center justify-between rounded-xl bg-[#081226] p-3 text-xs">
                <div>
                  <p className="font-bold text-white">{sup.item}</p>
                  <p className="text-slate-400">{sup.date} · {sup.note || 'Remis'}</p>
                </div>
                <span className="font-extrabold text-[#FFD700]">× {sup.quantity}</span>
              </div>
            ))}
            <div className="pt-2 text-xs text-slate-400 flex items-center gap-1.5">
              <BookOpen className="h-4 w-4 text-[#FFD700]" />
              <span>Votes meilleur enseignant reçus : <strong className="text-white">{teacher.votesCount}</strong></span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

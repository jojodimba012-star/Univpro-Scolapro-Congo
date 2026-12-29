import React, {useState} from 'react';
import {Calendar, Lock, Plus, Trash2} from 'lucide-react';
import type {AppDatabase, DayOfWeek, ScheduleSlot, School, UserRole} from '../../types';
import {getTeacherClassIds} from '../../utils/storage';

interface ScheduleViewProps {
  db: AppDatabase;
  activeSchool: School;
  isSuperAdminAllMode: boolean;
  role: UserRole;
  linkedStudentId?: string;
  linkedTeacherId?: string;
  onSaveSlot: (slot: ScheduleSlot) => void;
  onDeleteSlot: (slotId: string) => void;
}

const DAYS: DayOfWeek[] = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

export const ScheduleView: React.FC<ScheduleViewProps> = ({
  db,
  activeSchool,
  isSuperAdminAllMode,
  role,
  linkedStudentId,
  linkedTeacherId,
  onSaveSlot,
  onDeleteSlot,
}) => {
  const isFamilyReadOnly = role === 'etudiant' || role === 'parent';
  const canAccess = ['recteur', 'secretaire', 'enseignant', 'etudiant', 'parent'].includes(role);
  const teacherClassIds =
    role === 'enseignant'
      ? getTeacherClassIds(linkedTeacherId, activeSchool.id, db.subjects, db.scheduleSlots)
      : [];

  const scopedClasses = db.classes.filter((c) => {
    const matchesSchool = isSuperAdminAllMode ? true : c.schoolId === activeSchool.id;
    return role === 'enseignant' ? matchesSchool && teacherClassIds.includes(c.id) : matchesSchool;
  });
  const studentObj =
    isFamilyReadOnly && linkedStudentId
      ? db.students.find((s) => s.id === linkedStudentId)
      : undefined;

  const [selectedClassId, setSelectedClassId] = useState(
    role === 'enseignant' ? 'all' : studentObj?.classId ?? scopedClasses[0]?.id ?? ''
  );

  const activeClass =
    scopedClasses.find((c) => c.id === selectedClassId) ?? scopedClasses[0];
  const classSubjects = db.subjects.filter((s) => s.classId === activeClass?.id);
  const teachers = db.teachers.filter((t) =>
    activeClass ? t.schoolId === activeClass.schoolId : true
  );

  const canEdit = role === 'secretaire';

  const [day, setDay] = useState<DayOfWeek>('Lundi');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('10:00');
  const [subjectId, setSubjectId] = useState(classSubjects[0]?.id ?? '');
  const [teacherId, setTeacherId] = useState(teachers[0]?.id ?? '');
  const [room, setRoom] = useState('Salle 101');

  const classSlots =
    role === 'enseignant'
      ? db.scheduleSlots.filter(
          (s) =>
            s.schoolId === activeSchool.id &&
            s.teacherId === linkedTeacherId &&
            (selectedClassId === 'all' ? true : s.classId === selectedClassId)
        )
      : isFamilyReadOnly
      ? studentObj
        ? db.scheduleSlots.filter((s) => s.classId === studentObj.classId)
        : []
      : db.scheduleSlots.filter((s) => s.classId === activeClass?.id);

  const handleAddSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClass) return;
    const subId = subjectId || classSubjects[0]?.id || '';
    const tId = teacherId || teachers[0]?.id || '';
    if (!subId) return;
    onSaveSlot({
      id: `sch-${Date.now()}`,
      schoolId: activeClass.schoolId,
      classId: activeClass.id,
      day,
      startTime,
      endTime,
      subjectId: subId,
      teacherId: tId,
      room: room.trim() || 'Salle A',
    });
  };

  if (!canAccess) {
    return (
      <div className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-8 text-center space-y-2">
        <Lock className="w-8 h-8 text-[#FACC15] mx-auto" />
        <p className="text-sm font-semibold text-[#FFFFFF]">
          L'emploi du temps est réservé aux Enseignants, au Recteur / Directeur et aux Étudiants.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#FFFFFF]">
            {role === 'enseignant' ? 'Mon Emploi du temps' : 'Emploi du temps'}
          </h2>
          <p className="text-xs text-[#CBD5E1]">
            {role === 'enseignant'
              ? 'Vos séances de cours programmées dans l’établissement'
              : 'Planning hebdomadaire des cours par classe et par salle'}
          </p>
        </div>

        {!isFamilyReadOnly && (
          <select
            value={role === 'enseignant' ? selectedClassId : activeClass?.id ?? ''}
            onChange={(e) => {
              setSelectedClassId(e.target.value);
              const nextSubs = db.subjects.filter((s) => s.classId === e.target.value);
              setSubjectId(nextSubs[0]?.id ?? '');
            }}
            className="min-h-[42px] px-3 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
          >
            {role === 'enseignant' && <option value="all">Toutes mes classes</option>}
            {scopedClasses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {canEdit && activeClass && (
        <form
          onSubmit={handleAddSlot}
          className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">Jour</label>
            <select
              value={day}
              onChange={(e) => setDay(e.target.value as DayOfWeek)}
              className="w-full min-h-[42px] px-2.5 rounded-xl border border-[#D4AF37]/50 text-sm bg-[#111111] text-[#FFFFFF]"
            >
              {DAYS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">Début</label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full min-h-[42px] px-2.5 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">Fin</label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full min-h-[42px] px-2.5 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">Matière</label>
            <select
              value={subjectId || classSubjects[0]?.id || ''}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full min-h-[42px] px-2.5 rounded-xl border border-[#D4AF37]/50 text-sm bg-[#111111] text-[#FFFFFF]"
            >
              {classSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">Enseignant</label>
            <select
              value={teacherId || teachers[0]?.id || ''}
              onChange={(e) => setTeacherId(e.target.value)}
              className="w-full min-h-[42px] px-2.5 rounded-xl border border-[#D4AF37]/50 text-sm bg-[#111111] text-[#FFFFFF]"
            >
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">Salle</label>
            <input
              type="text"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              className="w-full min-h-[42px] px-2.5 rounded-xl border border-[#D4AF37]/50 bg-[#111111] text-sm text-[#FFFFFF]"
            />
          </div>
          <button
            type="submit"
            className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 rounded-xl bg-[#000000] text-[#FACC15] font-bold text-xs hover:bg-[#1A1A1A] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter</span>
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {DAYS.map((d) => {
          const daySlots = classSlots
            .filter((s) => s.day === d)
            .sort((a, b) => a.startTime.localeCompare(b.startTime));

          return (
            <div key={d} className="bg-[#111111] rounded-2xl border border-[#D4AF37]/50 overflow-hidden">
              <div className="bg-[#000000] px-4 py-3 flex items-center justify-between border-b border-[#D4AF37]/40">
                <span className="font-bold text-sm text-[#FFFFFF] flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#FACC15]" />
                  {d}
                </span>
                <span className="text-xs text-[#FACC15] tabular-nums">
                  {daySlots.length} cours
                </span>
              </div>

              <div className="p-4 space-y-3">
                {daySlots.length === 0 ? (
                  <p className="text-xs text-[#CBD5E1] py-4 text-center">
                    Aucun cours programmé
                  </p>
                ) : (
                  daySlots.map((slot) => {
                    const sub = db.subjects.find((s) => s.id === slot.subjectId);
                    const tch = db.teachers.find((t) => t.id === slot.teacherId);
                    const cls = db.classes.find((c) => c.id === slot.classId);
                    return (
                      <div
                        key={slot.id}
                        className="p-3 rounded-xl bg-[#000000] border border-[#D4AF37]/50 flex items-start justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-mono font-semibold text-[#FACC15] tabular-nums">
                            {slot.startTime} - {slot.endTime} · {slot.room}
                          </div>
                          <div className="text-sm font-bold text-[#FFFFFF] mt-0.5">
                            {sub?.name ?? 'Matière'}
                          </div>
                          <div className="text-xs text-[#CBD5E1] mt-0.5">
                            {role === 'enseignant' ? cls?.name ?? 'Classe' : tch?.fullName ?? 'Enseignant'}
                          </div>
                        </div>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => onDeleteSlot(slot.id)}
                            className="min-h-[34px] min-w-[34px] flex items-center justify-center text-red-400 hover:bg-red-950/60 rounded-lg cursor-pointer"
                            aria-label="Supprimer créneau"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

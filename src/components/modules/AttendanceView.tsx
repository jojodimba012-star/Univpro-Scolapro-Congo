import React, {useState} from 'react';
import {CheckCircle2, Clock, Lock, ShieldAlert, XCircle} from 'lucide-react';
import type {AppDatabase, AttendanceRecord, AttendanceStatus, School, UserRole} from '../../types';
import {formatDateFR} from '../../utils/pdfGenerator';
import {isStudentValidatedForClassList} from '../../utils/storage';

interface AttendanceViewProps {
  db: AppDatabase;
  activeSchool: School;
  isSuperAdminAllMode: boolean;
  role: UserRole;
  linkedStudentId?: string;
  onSetAttendance: (record: AttendanceRecord) => void;
}

const STATUSES: AttendanceStatus[] = ['Présent', 'Absent', 'Retard', 'Excusé'];

export const AttendanceView: React.FC<AttendanceViewProps> = ({
  db,
  activeSchool,
  isSuperAdminAllMode,
  role,
  linkedStudentId,
  onSetAttendance,
}) => {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const scopedClasses = db.classes.filter((c) =>
    isSuperAdminAllMode ? true : c.schoolId === activeSchool.id
  );
  const [selectedClassId, setSelectedClassId] = useState(scopedClasses[0]?.id ?? '');

  const activeClass =
    scopedClasses.find((c) => c.id === selectedClassId) ?? scopedClasses[0];
  const classStudents = db.students.filter(
    (s) => s.classId === activeClass?.id && isStudentValidatedForClassList(s)
  );

  const canAccess = ['recteur', 'etudiant'].includes(role);
  const canMark = role === 'recteur';

  if (!canAccess) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-2">
        <Lock className="w-8 h-8 text-[#D4AF37] mx-auto" />
        <p className="text-sm font-semibold text-[#0A1931] dark:text-white">
          Le suivi des présences est réservé au Recteur / Directeur et aux Étudiants.
        </p>
      </div>
    );
  }

  if (role === 'etudiant') {
    const myRecords = linkedStudentId
      ? db.attendance.filter((a) => a.studentId === linkedStudentId)
      : [];
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-xl font-bold text-[#0A1931] dark:text-white">Mes Présences &amp; Absences</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Suivi officiel de votre assiduité</p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          {myRecords.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Aucune absence ou séance enregistrée.
            </div>
          ) : (
            myRecords.map((rec) => (
              <div key={rec.id} className="p-4 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-sm text-[#0A1931] dark:text-white tabular-nums">
                    {formatDateFR(rec.date)}
                  </div>
                  {rec.note && <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{rec.note}</div>}
                </div>
                <span
                  className={`text-xs font-bold ${
                    rec.status === 'Présent'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : rec.status === 'Absent'
                      ? 'text-red-700 dark:text-red-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {rec.status}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#0A1931] dark:text-white">Présences &amp; Absences</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Appel journalier par classe et historique</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
          />
          <select
            value={activeClass?.id ?? ''}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
          >
            {scopedClasses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
        {classStudents.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Aucun élève inscrit dans cette classe.
          </div>
        ) : (
          classStudents.map((st) => {
            const record = db.attendance.find(
              (a) => a.studentId === st.id && a.date === date
            );
            const currentStatus: AttendanceStatus = record?.status ?? 'Présent';

            return (
              <div
                key={st.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="font-semibold text-sm text-[#0A1931] dark:text-white">
                    {st.lastName} {st.firstName}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">{st.matricule}</div>
                </div>

                <div className="grid grid-cols-4 gap-1.5 sm:flex sm:items-center">
                  {STATUSES.map((status) => {
                    const active = currentStatus === status;
                    const Icon =
                      status === 'Présent'
                        ? CheckCircle2
                        : status === 'Absent'
                        ? XCircle
                        : status === 'Retard'
                        ? Clock
                        : ShieldAlert;

                    return (
                      <button
                        key={status}
                        type="button"
                        disabled={!canMark || !activeClass}
                        onClick={() => {
                          if (!activeClass) return;
                          onSetAttendance({
                            id: record?.id ?? `att-${st.id}-${date}`,
                            schoolId: activeClass.schoolId,
                            studentId: st.id,
                            classId: activeClass.id,
                            date,
                            status,
                          });
                        }}
                        className={`inline-flex items-center justify-center gap-1 min-h-[40px] px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                          active
                            ? status === 'Présent'
                              ? 'bg-emerald-700 text-white border-emerald-700'
                              : status === 'Absent'
                              ? 'bg-red-700 text-white border-red-700'
                              : status === 'Retard'
                              ? 'bg-amber-600 text-white border-amber-600'
                              : 'bg-[#0A1931] dark:bg-[#162C52] text-[#D4AF37] border-[#0A1931] dark:border-[#D4AF37]'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{status}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

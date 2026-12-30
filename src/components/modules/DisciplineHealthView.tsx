import React, { useState } from 'react';
import {
  Cake,
  FileText,
  Gavel,
  Plus,
  ShieldAlert,
  Stethoscope,
} from 'lucide-react';
import type {
  BehaviorNote,
  DetentionRecord,
  InfirmaryRecord,
  ScolaProState,
} from '../../types';
import { isBirthdayToday } from '../../utils/storage';
import { generateGoodConductPDF } from '../../utils/pdfGenerator';
import { Avatar } from '../Avatar';

interface DisciplineHealthViewProps {
  state: ScolaProState;
  onAddBehavior: (entry: Omit<BehaviorNote, 'id'>) => void;
  onAddInfirmary: (entry: Omit<InfirmaryRecord, 'id'>) => void;
  onAddDetention: (entry: Omit<DetentionRecord, 'id'>) => void;
  onToast: (msg: string) => void;
}

export const DisciplineHealthView: React.FC<DisciplineHealthViewProps> = ({
  state,
  onAddBehavior,
  onAddInfirmary,
  onAddDetention,
  onToast,
}) => {
  const school = state.schools.find((s) => s.id === state.activeSchoolId) || state.schools[0];
  const birthdays = state.students.filter((s) => isBirthdayToday(s.birthDate).isToday);

  const [behForm, setBehForm] = useState({
    studentId: state.students[0]?.id || 's-kevin',
    type: 'positif' as 'positif' | 'avertissement' | 'grave',
    note: '',
  });
  const [infForm, setInfForm] = useState({
    studentId: state.students[1]?.id || 's-aicha',
    symptom: '',
    action: 'Repos et appel aux parents',
    parentCalled: true,
  });
  const [detForm, setDetForm] = useState({
    studentId: state.students[0]?.id || 's-kevin',
    dayLabel: 'Samedi',
    reason: '',
    duration: '08h30 - 11h00',
  });

  return (
    <div className="space-y-5">
      {/* Bannière anniversaires du jour */}
      {birthdays.map((s) => {
        const { age } = isBirthdayToday(s.birthDate);
        return (
          <div
            key={s.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-200 bg-[#FFF7ED] p-4"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F97316] text-white">
                <Cake className="h-5 w-5" />
              </div>
              <div>
                <p className="font-extrabold text-[#9A3412]">
                  Aujourd’hui anniversaire de {s.firstName}, {age} ans !
                </p>
                <p className="text-xs text-orange-800">
                  Classe : {s.className} · Parent : {s.parentName}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onToast(`Message joyeux anniversaire envoyé à la famille de ${s.firstName} !`)}
              className="rounded-lg bg-[#F97316] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#EA580C]"
            >
              Envoyer vœux
            </button>
          </div>
        );
      })}

      {/* 3 colonnes : Comportement, Infirmerie, Retenues */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Comportement & Bonne conduite */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0F3D8A]">
              <ShieldAlert className="h-4 w-4 text-[#F97316]" /> Comportement
            </h3>
            <span className="text-xs font-bold text-slate-500 tabular-nums">
              {state.behaviorNotes.length} notes
            </span>
          </div>

          <div className="mt-3 flex-1 space-y-2.5">
            {state.behaviorNotes.map((bn) => {
              const stu = state.students.find((s) => s.id === bn.studentId);
              if (!stu) return null;
              return (
                <div
                  key={bn.id}
                  className={`rounded-xl border p-3 text-xs ${
                    bn.type === 'positif'
                      ? 'border-emerald-200 bg-emerald-50/50'
                      : bn.type === 'grave'
                      ? 'border-red-200 bg-red-50/50'
                      : 'border-amber-200 bg-amber-50/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Avatar src={stu.photoUrl} name={stu.firstName} size="sm" />
                      <span className="font-bold text-slate-900">{stu.firstName}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        generateGoodConductPDF(school, stu, state.behaviorNotes);
                        onToast(`Certificat de bonne conduite PDF (${stu.firstName}) téléchargé.`);
                      }}
                      className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 text-[10px] font-bold text-[#0F3D8A] ring-1 ring-slate-200"
                    >
                      <FileText className="h-3 w-3" /> PDF
                    </button>
                  </div>
                  <p className="mt-1.5 font-medium text-slate-800">{bn.note}</p>
                  <p className="mt-1 text-[10px] text-slate-500">
                    {bn.author} · {bn.date}
                  </p>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!behForm.note.trim()) return;
              onAddBehavior({
                studentId: behForm.studentId,
                date: new Date().toISOString().slice(0, 10),
                type: behForm.type,
                note: behForm.note.trim(),
                author: 'Direction / Vie scolaire',
              });
              setBehForm({ ...behForm, note: '' });
              onToast('Note de comportement enregistrée.');
            }}
            className="mt-4 space-y-2 border-t border-slate-100 pt-3"
          >
            <div className="grid grid-cols-2 gap-2">
              <select
                value={behForm.studentId}
                onChange={(e) => setBehForm({ ...behForm, studentId: e.target.value })}
                className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
              >
                {state.students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.firstName}
                  </option>
                ))}
              </select>
              <select
                value={behForm.type}
                onChange={(e) => setBehForm({ ...behForm, type: e.target.value as 'positif' | 'avertissement' | 'grave' })}
                className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
              >
                <option value="positif">Positif</option>
                <option value="avertissement">Avertissement</option>
                <option value="grave">Grave</option>
              </select>
            </div>
            <input
              value={behForm.note}
              onChange={(e) => setBehForm({ ...behForm, note: e.target.value })}
              placeholder="Ex: Très sage / a fait du bruit..."
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            />
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-[#0F3D8A] py-2 text-xs font-bold text-white"
            >
              <Plus className="h-3.5 w-3.5" /> Ajouter note
            </button>
          </form>
        </div>

        {/* Infirmerie scolaire */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0F3D8A]">
              <Stethoscope className="h-4 w-4 text-red-600" /> Infirmerie
            </h3>
            <span className="text-xs font-bold text-slate-500 tabular-nums">
              {state.infirmary.length} visite(s)
            </span>
          </div>

          <div className="mt-3 flex-1 space-y-2.5">
            {state.infirmary.map((rec) => {
              const stu = state.students.find((s) => s.id === rec.studentId);
              if (!stu) return null;
              return (
                <div key={rec.id} className="rounded-xl border border-red-100 bg-red-50/40 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">
                      {stu.firstName} ({stu.className})
                    </span>
                    <span className="font-semibold text-red-700">{rec.time}</span>
                  </div>
                  <p className="mt-1 font-medium text-slate-800">{rec.symptom}</p>
                  <p className="mt-0.5 text-slate-600">{rec.action}</p>
                  {rec.parentCalled && (
                    <p className="mt-1 font-bold text-emerald-700">
                      Parent appelé à {rec.parentCalledAt || rec.time}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!infForm.symptom.trim()) return;
              const nowTime = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
              onAddInfirmary({
                studentId: infForm.studentId,
                date: new Date().toISOString().slice(0, 10),
                time: nowTime,
                symptom: infForm.symptom.trim(),
                action: infForm.action.trim(),
                parentCalled: infForm.parentCalled,
                parentCalledAt: infForm.parentCalled ? nowTime : undefined,
                handledBy: 'Infirmière scolaire',
              });
              setInfForm({ ...infForm, symptom: '' });
              onToast('Passage à l’infirmerie enregistré.');
            }}
            className="mt-4 space-y-2 border-t border-slate-100 pt-3"
          >
            <select
              value={infForm.studentId}
              onChange={(e) => setInfForm({ ...infForm, studentId: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
            >
              {state.students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.firstName} ({s.className})
                </option>
              ))}
            </select>
            <input
              value={infForm.symptom}
              onChange={(e) => setInfForm({ ...infForm, symptom: e.target.value })}
              placeholder="Motif (ex: mal à la tête)"
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            />
            <label className="flex items-center gap-1.5 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={infForm.parentCalled}
                onChange={(e) => setInfForm({ ...infForm, parentCalled: e.target.checked })}
              />
              Parent appelé immédiatement
            </label>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-red-600 py-2 text-xs font-bold text-white"
            >
              <Plus className="h-3.5 w-3.5" /> Enregistrer visite
            </button>
          </form>
        </div>

        {/* Retenues / Punitions */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0F3D8A]">
              <Gavel className="h-4 w-4 text-[#EA580C]" /> Retenues / Punitions
            </h3>
            <span className="text-xs font-bold text-slate-500 tabular-nums">
              {state.detentions.length} retenue(s)
            </span>
          </div>

          <div className="mt-3 flex-1 space-y-2.5">
            {state.detentions.map((det) => {
              const stu = state.students.find((s) => s.id === det.studentId);
              if (!stu) return null;
              return (
                <div key={det.id} className="rounded-xl border border-orange-200 bg-[#FFF7ED] p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">
                      {stu.firstName} en retenue {det.dayLabel}
                    </span>
                    <span className="font-bold text-[#EA580C]">{det.duration}</span>
                  </div>
                  <p className="mt-1 text-slate-700">{det.reason}</p>
                  <p className="mt-1 text-[10px] text-slate-500">
                    Date : {det.scheduledDate} · {det.status}
                  </p>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!detForm.reason.trim()) return;
              onAddDetention({
                studentId: detForm.studentId,
                scheduledDate: new Date(Date.now() + 259200000).toISOString().slice(0, 10),
                dayLabel: detForm.dayLabel,
                reason: detForm.reason.trim(),
                duration: detForm.duration,
                status: 'Programmée',
              });
              setDetForm({ ...detForm, reason: '' });
              onToast('Retenue programmée et parent informé.');
            }}
            className="mt-4 space-y-2 border-t border-slate-100 pt-3"
          >
            <div className="grid grid-cols-2 gap-2">
              <select
                value={detForm.studentId}
                onChange={(e) => setDetForm({ ...detForm, studentId: e.target.value })}
                className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
              >
                {state.students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.firstName}
                  </option>
                ))}
              </select>
              <input
                value={detForm.dayLabel}
                onChange={(e) => setDetForm({ ...detForm, dayLabel: e.target.value })}
                placeholder="Samedi"
                className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
              />
            </div>
            <input
              value={detForm.reason}
              onChange={(e) => setDetForm({ ...detForm, reason: e.target.value })}
              placeholder="Motif (ex: a cassé un banc)"
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            />
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-[#F97316] py-2 text-xs font-bold text-white"
            >
              <Plus className="h-3.5 w-3.5" /> Programmer retenue
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

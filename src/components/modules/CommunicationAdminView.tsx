import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Download,
  MessageSquare,
  Send,
  Star,
  ThumbsUp,
  Trophy,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import type {
  RepairItem,
  ScolaProState,
  TeacherEvaluation,
  TeacherSupply,
  UserRole,
} from '../../types';
import { formatFCFA } from '../../utils/storage';
import { parseNumericString, sanitizeNumericString } from '../../utils/numberInput';
import { Avatar } from '../Avatar';

export type CommSubTab = 'chat' | 'inscriptions' | 'reparations' | 'profs' | 'concours';

interface CommunicationAdminViewProps {
  role: UserRole;
  state: ScolaProState;
  initialSubTab?: CommSubTab;
  onSendMessage: (text: string, senderRole: 'parent' | 'enseignant') => void;
  onApproveRegistration: (regId: string) => void;
  onAddRepair: (item: Omit<RepairItem, 'id'>) => void;
  onCycleRepairStatus: (repairId: string) => void;
  onToggleTeacherLeave: (teacherId: string) => void;
  onVoteTeacher: (teacherId: string) => void;
  onAddEvaluation: (teacherId: string, evalData: Omit<TeacherEvaluation, 'id'>) => void;
  onAddTeacherSupply: (supply: Omit<TeacherSupply, 'id'>) => void;
  onExportBackup: () => void;
  onSyncOfflineQueue: () => void;
  onToast: (msg: string) => void;
}

export const CommunicationAdminView: React.FC<CommunicationAdminViewProps> = ({
  role,
  state,
  initialSubTab,
  onSendMessage,
  onApproveRegistration,
  onAddRepair,
  onCycleRepairStatus,
  onToggleTeacherLeave,
  onVoteTeacher,
  onAddEvaluation,
  onAddTeacherSupply,
  onExportBackup,
  onSyncOfflineQueue,
  onToast,
}) => {
  const school = state.schools.find((s) => s.id === state.activeSchoolId) || state.schools[0];
  const [subTab, setSubTab] = useState<CommSubTab>(initialSubTab || 'chat');
  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab]);
  const [chatInput, setChatInput] = useState('');

  // Réparation
  const [repTitle, setRepTitle] = useState('');
  const [repLoc, setRepLoc] = useState('Salle 1');
  const [repCost, setRepCost] = useState('25000');
  const [repUrgency, setRepUrgency] = useState<'Urgent' | 'Normal'>('Urgent');

  // Évaluation enseignant (Directeur)
  const [evalTeacherId, setEvalTeacherId] = useState(state.teachers[0]?.id || 't-paul');
  const [evalPunc, setEvalPunc] = useState('18');
  const [evalPed, setEvalPed] = useState('16');
  const [evalDisc, setEvalDisc] = useState('17');
  const [evalComment, setEvalComment] = useState('');

  // Fournitures profs
  const [supTeacherId, setSupTeacherId] = useState(state.teachers[0]?.id || 't-paul');
  const [supItem, setSupItem] = useState('Paquets de craies');
  const [supQty, setSupQty] = useState('2');

  const senderRole = role === 'enseignant' ? 'enseignant' : 'parent';
  const myVote = state.votedTeacherIds['parent-moukala'];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'chat', label: 'Chat, Réunions & WhatsApp', icon: MessageSquare },
          { id: 'inscriptions', label: `Inscriptions (${state.onlineRegistrations.length})`, icon: UserCheck },
          { id: 'reparations', label: `Travaux (${state.repairs.length})`, icon: Wrench },
          { id: 'profs', label: 'Profs, Votes & Matériel', icon: Award },
          { id: 'concours', label: 'Concours Inter-écoles', icon: Trophy },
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

      {/* ONGLET 1 : CHAT PARENT-PROF + ÉVÉNEMENTS + GROUPES WHATSAPP */}
      {subTab === 'chat' && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-7">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-[#0F3D8A]">
                  Chat Parent ↔ Professeur (Kevin — 6ème A)
                </h3>
                <p className="text-xs text-slate-500">
                  M. Roger Moukala ↔ M. Paul Ngoma (Mathématiques)
                </p>
              </div>
              <span className="rounded-md bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-bold text-[#0F3D8A]">
                En direct
              </span>
            </div>

            <div className="my-4 max-h-72 space-y-3 overflow-y-auto pr-1">
              {state.chatMessages.map((msg) => {
                const isMine = msg.senderRole === senderRole;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm ${
                        isMine
                          ? 'bg-[#0F3D8A] text-white'
                          : 'bg-slate-100 text-slate-900'
                      }`}
                    >
                      <p className={`text-[10px] font-bold ${isMine ? 'text-blue-200' : 'text-slate-500'}`}>
                        {msg.senderName}
                      </p>
                      <p className="mt-0.5">{msg.text}</p>
                    </div>
                    <span className="mt-1 text-[10px] text-slate-400">{msg.sentAt}</span>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!chatInput.trim()) return;
                onSendMessage(chatInput.trim(), senderRole);
                setChatInput('');
              }}
              className="flex gap-2 border-t border-slate-100 pt-3"
            >
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Écrire un message..."
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#0F3D8A] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white hover:bg-[#EA580C]"
              >
                <Send className="h-4 w-4" /> Envoyer
              </button>
            </form>
          </div>

          <div className="space-y-4 xl:col-span-5">
            {/* Événements & Remise bulletins */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0F3D8A]">
                <Calendar className="h-4 w-4 text-[#F97316]" /> Réunions &amp; Remise bulletins
              </h3>
              <div className="mt-3 space-y-2.5">
                {state.events.map((evt) => (
                  <div key={evt.id} className="rounded-xl bg-[#F8FAFC] p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{evt.title}</span>
                      <span className="font-semibold text-[#EA580C]">{evt.time}</span>
                    </div>
                    <p className="mt-1 text-slate-600">{evt.description}</p>
                    <p className="mt-1 text-[10px] font-semibold text-slate-500">
                      {evt.date} · {evt.location}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Groupes WhatsApp automatiques par classe */}
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-emerald-900">
                <Users className="h-4 w-4" /> Groupes WhatsApp des classes
              </h3>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {state.classes.map((cls) => (
                  <a
                    key={cls.id}
                    href={cls.whatsappGroupUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg bg-white px-3 py-2 text-center text-xs font-bold text-emerald-800 shadow-sm ring-1 ring-emerald-200 hover:bg-emerald-100"
                  >
                    Groupe {cls.name}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ONGLET 2 : INSCRIPTIONS EN LIGNE, ANTI-DOUBLON & SAUVEGARDE HORS-LIGNE */}
      {subTab === 'inscriptions' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div>
              <h3 className="text-sm font-extrabold text-[#0F3D8A]">
                Sauvegarde &amp; Synchronisation hors-ligne
              </h3>
              <p className="text-xs text-slate-500">
                Dernière synchro : {state.lastSyncedAt} · File d’attente locale :{' '}
                <strong>{state.offlineQueue.length}</strong> action(s)
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onSyncOfflineQueue}
                className="rounded-lg bg-[#0F3D8A] px-3.5 py-2 text-xs font-bold text-white"
              >
                Synchroniser maintenant
              </button>
              <button
                type="button"
                onClick={() => {
                  onExportBackup();
                  onToast('Sauvegarde JSON téléchargée !');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#EFF6FF] px-3.5 py-2 text-xs font-bold text-[#0F3D8A]"
              >
                <Download className="h-3.5 w-3.5" /> Exporter sauvegarde JSON
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-base font-extrabold text-slate-900">
              Demandes d’inscription en ligne ({state.onlineRegistrations.length})
            </h3>
            <div className="mt-4 space-y-3">
              {state.onlineRegistrations.map((reg) => (
                <div
                  key={reg.id}
                  className={`rounded-xl border p-4 ${
                    reg.duplicateWarning
                      ? 'border-red-300 bg-red-50/60'
                      : 'border-slate-200 bg-[#F8FAFC]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900">
                          {reg.studentFirstName} {reg.studentLastName}
                        </span>
                        <span className="text-xs font-semibold text-[#0F3D8A]">
                          {reg.desiredClass}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                            reg.status === 'Validée'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {reg.status}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600">
                        Parent : {reg.parentName} ({reg.parentPhone}) · École précédente :{' '}
                        {reg.previousSchool || '—'}
                      </p>
                      {reg.duplicateWarning && (
                        <p className="mt-1.5 flex items-center gap-1.5 text-xs font-extrabold text-red-700">
                          <AlertTriangle className="h-4 w-4" />
                          {reg.duplicateWarning}
                        </p>
                      )}
                    </div>
                    {reg.status === 'En attente' && (
                      <button
                        type="button"
                        onClick={() => onApproveRegistration(reg.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Valider l’inscription
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ONGLET 3 : RÉPARATIONS / TRAVAUX (URGENT EN ROUGE) */}
      {subTab === 'reparations' && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="space-y-3 xl:col-span-8">
            {state.repairs.map((r) => (
              <div
                key={r.id}
                onClick={() => onCycleRepairStatus(r.id)}
                className={`cursor-pointer rounded-2xl border p-4 transition hover:shadow-sm ${
                  r.urgency === 'Urgent' && r.status !== 'Réparé'
                    ? 'border-red-300 bg-red-50/70'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          r.urgency === 'Urgent'
                            ? 'bg-red-600 text-white'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {r.urgency}
                      </span>
                      <span className="font-extrabold text-slate-900">{r.title}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {r.location} · Signalé par {r.reportedBy} · Devis estimé :{' '}
                      <strong className="tabular-nums">{formatFCFA(r.estimatedCost)}</strong>
                    </p>
                  </div>
                  <span
                    className={`rounded-lg px-3 py-1 text-xs font-bold ${
                      r.status === 'Réparé'
                        ? 'bg-emerald-100 text-emerald-800'
                        : r.status === 'En cours'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-white text-red-700 ring-1 ring-red-200'
                    }`}
                  >
                    {r.status} (cliquer)
                  </span>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!repTitle.trim()) return;
              onAddRepair({
                schoolId: school.id,
                title: repTitle.trim(),
                location: repLoc.trim(),
                urgency: repUrgency,
                status: 'À faire',
                estimatedCost: parseNumericString(repCost, 20000),
                reportedAt: new Date().toISOString().slice(0, 10),
                reportedBy: 'Direction / Enseignant',
              });
              setRepTitle('');
              onToast('Réparation ajoutée à la liste.');
            }}
            className="h-fit rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-4"
          >
            <h3 className="text-sm font-bold text-slate-900">Signaler un dégât / travaux</h3>
            <div className="mt-3 space-y-3">
              <input
                required
                value={repTitle}
                onChange={(e) => setRepTitle(e.target.value)}
                placeholder="Ex: Toilettes cassées, Tableau noir..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={repLoc}
                  onChange={(e) => setRepLoc(e.target.value)}
                  placeholder="Lieu"
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                />
                <select
                  value={repUrgency}
                  onChange={(e) => setRepUrgency(e.target.value as 'Urgent' | 'Normal')}
                  className="rounded-lg border border-slate-300 px-2 py-2 text-xs"
                >
                  <option value="Urgent">Urgent</option>
                  <option value="Normal">Normal</option>
                </select>
              </div>
              <input
                inputMode="numeric"
                value={repCost}
                onChange={(e) => setRepCost(sanitizeNumericString(e.target.value))}
                placeholder="Coût estimé FCFA"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="w-full rounded-lg bg-red-600 py-2.5 text-xs font-bold text-white"
              >
                Enregistrer la réparation
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ONGLET 4 : PROFS — CONGÉS, VOTE MEILLEUR PROF, ÉVALUATION & MATÉRIEL */}
      {subTab === 'profs' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {state.teachers.map((t) => {
              const lastEval = t.evaluations[t.evaluations.length - 1];
              const mySupplies = state.teacherSupplies.filter((s) => s.teacherId === t.id);
              const isVoted = myVote === t.id;
              return (
                <div key={t.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Avatar src={t.photoUrl} name={`${t.firstName} ${t.lastName}`} size="lg" />
                      <div>
                        <h3 className="font-extrabold text-slate-900">
                          {t.title} {t.firstName} {t.lastName}
                        </h3>
                        <p className="text-xs text-slate-500">{t.subject}</p>
                        <p className="mt-0.5 text-[11px] font-bold text-[#EA580C]">
                          {t.isOnLeaveToday
                            ? `Absent aujourd’hui · Remplacé par ${t.replacementName || 'à désigner'}`
                            : 'Présent en classe'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onVoteTeacher(t.id)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                        isVoted
                          ? 'bg-[#F97316] text-white'
                          : 'bg-[#FFF7ED] text-[#EA580C] hover:bg-orange-100'
                      }`}
                    >
                      <ThumbsUp className="h-3.5 w-3.5" /> {t.votesCount}
                    </button>
                  </div>

                  {lastEval && (
                    <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-[#EFF6FF] p-2.5 text-center text-xs tabular-nums">
                      <div>
                        <p className="text-[10px] text-slate-500">Ponctualité</p>
                        <p className="font-extrabold text-[#0F3D8A]">{lastEval.punctuality}/20</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500">Pédagogie</p>
                        <p className="font-extrabold text-[#0F3D8A]">{lastEval.pedagogy}/20</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500">Discipline</p>
                        <p className="font-extrabold text-[#0F3D8A]">{lastEval.discipline}/20</p>
                      </div>
                    </div>
                  )}

                  {mySupplies.length > 0 && (
                    <div className="mt-3 space-y-1 text-xs text-slate-600">
                      <p className="flex items-center gap-1 font-bold text-slate-700">
                        <BookOpen className="h-3.5 w-3.5 text-[#F97316]" /> Matériel reçu :
                      </p>
                      {mySupplies.map((s) => (
                        <p key={s.id}>
                          • {s.quantity} {s.item} ({s.date})
                        </p>
                      ))}
                    </div>
                  )}

                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleTeacherLeave(t.id)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                    >
                      {t.isOnLeaveToday ? 'Marquer présent' : 'Signaler absent / congé'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Évaluation Directeur */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onAddEvaluation(evalTeacherId, {
                  date: new Date().toISOString().slice(0, 10),
                  punctuality: Math.min(20, parseInt(evalPunc, 10) || 15),
                  pedagogy: Math.min(20, parseInt(evalPed, 10) || 15),
                  discipline: Math.min(20, parseInt(evalDisc, 10) || 15),
                  comment: evalComment || 'Évaluation annuelle de la direction.',
                });
                setEvalComment('');
                onToast('Évaluation enseignant enregistrée.');
              }}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0F3D8A]">
                <Star className="h-4 w-4 text-[#F97316]" /> Évaluer un enseignant (Directeur)
              </h3>
              <div className="mt-3 space-y-2.5">
                <select
                  value={evalTeacherId}
                  onChange={(e) => setEvalTeacherId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  {state.teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} {t.firstName} {t.lastName}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <label>
                    Ponctualité
                    <input
                      type="number"
                      min="0"
                      max="20"
                      value={evalPunc}
                      onChange={(e) => setEvalPunc(e.target.value)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5"
                    />
                  </label>
                  <label>
                    Pédagogie
                    <input
                      type="number"
                      min="0"
                      max="20"
                      value={evalPed}
                      onChange={(e) => setEvalPed(e.target.value)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5"
                    />
                  </label>
                  <label>
                    Discipline
                    <input
                      type="number"
                      min="0"
                      max="20"
                      value={evalDisc}
                      onChange={(e) => setEvalDisc(e.target.value)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5"
                    />
                  </label>
                </div>
                <input
                  value={evalComment}
                  onChange={(e) => setEvalComment(e.target.value)}
                  placeholder="Observation de la direction..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#0F3D8A] py-2 text-xs font-bold text-white"
                >
                  Enregistrer l’évaluation
                </button>
              </div>
            </form>

            {/* Gestion livres & craies profs */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onAddTeacherSupply({
                  teacherId: supTeacherId,
                  item: supItem.trim() || 'Livres / Craies',
                  quantity: parseNumericString(supQty, 1),
                  date: new Date().toISOString().slice(0, 10),
                });
                onToast('Matériel pédagogique remis et enregistré.');
              }}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0F3D8A]">
                <BookOpen className="h-4 w-4 text-[#F97316]" /> Remettre livres / craies à un prof
              </h3>
              <div className="mt-3 space-y-2.5">
                <select
                  value={supTeacherId}
                  onChange={(e) => setSupTeacherId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  {state.teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} {t.firstName} {t.lastName}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    value={supItem}
                    onChange={(e) => setSupItem(e.target.value)}
                    placeholder="Ex: Livres Math"
                    className="col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <input
                    inputMode="numeric"
                    value={supQty}
                    onChange={(e) => setSupQty(sanitizeNumericString(e.target.value))}
                    placeholder="Qté"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#F97316] py-2 text-xs font-bold text-white"
                >
                  Valider la remise
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ONGLET 5 : CONCOURS INTER-ÉCOLES */}
      {subTab === 'concours' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {state.competitions.map((cmp) => (
            <div key={cmp.id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase text-[#EA580C]">{cmp.category}</span>
                <span
                  className={`rounded-md px-2 py-0.5 font-bold ${
                    cmp.status === 'Terminé'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-[#EFF6FF] text-[#0F3D8A]'
                  }`}
                >
                  {cmp.status}
                </span>
              </div>
              <h3 className="mt-2 text-base font-extrabold text-slate-900">{cmp.title}</h3>
              <div className="mt-4 flex items-center justify-between rounded-xl bg-[#F8FAFC] p-4 text-center">
                <div className="flex-1">
                  <p className="text-xs font-bold text-[#0F3D8A]">{cmp.schoolAName}</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#0F3D8A] tabular-nums">
                    {cmp.status === 'Terminé' ? cmp.schoolAScore : '—'}
                  </p>
                </div>
                <span className="px-3 text-xs font-extrabold text-[#EA580C]">VS</span>
                <div className="flex-1">
                  <p className="text-xs font-bold text-slate-700">{cmp.schoolBName}</p>
                  <p className="mt-1 text-2xl font-extrabold text-slate-700 tabular-nums">
                    {cmp.status === 'Terminé' ? cmp.schoolBScore : '—'}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-500">
                {cmp.date} · {cmp.location}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

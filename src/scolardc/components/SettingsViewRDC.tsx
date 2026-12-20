import React, {useState} from 'react';
import {Award, Save, Settings} from 'lucide-react';
import {cdfToUsd, formatDual, usdToCdf} from '../currency';
import type {RDCAppDatabase, RDCRole, RDCSchool} from '../types';

interface SettingsViewRDCProps {
  db: RDCAppDatabase;
  school: RDCSchool;
  role: RDCRole;
  isReadOnly?: boolean;
  onSaveSchool: (school: RDCSchool) => void;
}

export const SettingsViewRDC: React.FC<SettingsViewRDCProps> = ({
  db,
  school,
  role,
  isReadOnly = false,
  onSaveSchool,
}) => {
  const rate = db.exchangeRate;
  const canEdit = !isReadOnly && role === 'direction';

  const [name, setName] = useState(school.name);
  const [city, setCity] = useState(school.city);
  const [commune, setCommune] = useState(school.commune);
  const [phone, setPhone] = useState(school.phone);
  const [regUSD, setRegUSD] = useState(String(school.registrationFeeUSD));
  const [regCDF, setRegCDF] = useState(String(school.registrationFeeCDF));
  const [exetatEnabled, setExetatEnabled] = useState(school.exams.exetatEnabled);
  const [exetatYear, setExetatYear] = useState(school.exams.exetatSessionYear);
  const [exetatCenter, setExetatCenter] = useState(school.exams.exetatCenterCode);
  const [tenasospEnabled, setTenasospEnabled] = useState(school.exams.tenasospEnabled);
  const [tenasospYear, setTenasospYear] = useState(school.exams.tenasospSessionYear);
  const [tenasospCenter, setTenasospCenter] = useState(school.exams.tenasospCenterCode);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    onSaveSchool({
      ...school,
      name: name.trim() || school.name,
      city: city.trim() || 'Kinshasa',
      commune: commune.trim(),
      phone: phone.trim(),
      registrationFeeUSD: Math.max(0, Number(regUSD) || 0),
      registrationFeeCDF: Math.max(0, Number(regCDF) || 0),
      exams: {
        exetatEnabled,
        exetatSessionYear: exetatYear.trim() || '2026',
        exetatCenterCode: exetatCenter.trim(),
        tenasospEnabled,
        tenasospSessionYear: tenasospYear.trim() || '2026',
        tenasospCenterCode: tenasospCenter.trim(),
      },
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#0B6B4A] dark:text-[#F2B705] flex items-center gap-2">
            <Settings className="w-5 h-5 text-[#0B6B4A] dark:text-[#F2B705]" />
            <span>Paramètres RDC de l'établissement</span>
          </h2>
          <p className="text-xs text-slate-500">
            Taux actif défini par le Pasteur Josué :{' '}
            <strong className="tabular-nums">1 USD = {rate.toLocaleString('fr-FR')} CDF</strong>
          </p>
        </div>
        {saved && (
          <span className="text-xs font-bold text-[#0B6B4A] dark:text-emerald-400">
            Paramètres enregistrés ✓
          </span>
        )}
      </div>

      {/* Infos générales & Frais d'inscription USD/CDF */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 space-y-4">
        <h3 className="font-bold text-sm text-[#0B6B4A] dark:text-[#F2B705]">
          Identité &amp; Frais d'inscription (USD / CDF)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">Nom de l'établissement</label>
            <input
              type="text"
              disabled={!canEdit}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Ville</label>
            <input
              type="text"
              disabled={!canEdit}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Commune</label>
            <input
              type="text"
              disabled={!canEdit}
              value={commune}
              onChange={(e) => setCommune(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Téléphone</label>
            <input
              type="tel"
              disabled={!canEdit}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono"
            />
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs flex flex-col justify-center">
            <div className="text-slate-500">Frais d'installation</div>
            <div className="font-bold mt-0.5 tabular-nums">
              {school.installFeePaid ? 'Payés (Oui)' : 'Non payés (Non)'} ·{' '}
              {formatDual(school.installFeeAmountUSD, rate)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-slate-700">
          <div>
            <label className="block text-xs font-bold mb-1">
              Prix fiche d'inscription (USD $)
            </label>
            <input
              type="number"
              min={0}
              step="0.5"
              disabled={!canEdit}
              value={regUSD}
              onChange={(e) => {
                setRegUSD(e.target.value);
                setRegCDF(String(usdToCdf(Number(e.target.value) || 0, rate)));
              }}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#0B6B4A]/50 bg-white dark:bg-slate-800 text-sm font-bold tabular-nums focus:outline-none focus:border-[#0B6B4A]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">
              Prix fiche d'inscription (CDF)
            </label>
            <input
              type="number"
              min={0}
              step={100}
              disabled={!canEdit}
              value={regCDF}
              onChange={(e) => {
                setRegCDF(e.target.value);
                setRegUSD(String(cdfToUsd(Number(e.target.value) || 0, rate)));
              }}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#0B6B4A]/50 bg-white dark:bg-slate-800 text-sm font-bold tabular-nums focus:outline-none focus:border-[#0B6B4A]"
            />
          </div>
        </div>
      </div>

      {/* Examens Nationaux RDC : EXETAT & TENASOSP */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 space-y-4">
        <h3 className="font-bold text-sm text-[#0B6B4A] dark:text-[#F2B705] flex items-center gap-2">
          <Award className="w-4 h-4 text-[#F2B705]" />
          <span>Paramètres Examens Nationaux RDC</span>
        </h3>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 space-y-3">
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <div className="font-bold text-sm">EXETAT / Examen d'État</div>
              <div className="text-xs text-slate-500">
                Finalistes du cycle secondaire (6ème des humanités)
              </div>
            </div>
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={exetatEnabled}
              onChange={(e) => setExetatEnabled(e.target.checked)}
              className="w-5 h-5 accent-[#0B6B4A]"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              disabled={!canEdit}
              value={exetatYear}
              onChange={(e) => setExetatYear(e.target.value)}
              placeholder="Session (ex. 2026)"
              className="min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
            <input
              type="text"
              disabled={!canEdit}
              value={exetatCenter}
              onChange={(e) => setExetatCenter(e.target.value)}
              placeholder="Code centre (ex. KIN-GOM-014)"
              className="min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono"
            />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 space-y-3">
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <div className="font-bold text-sm">TENASOSP</div>
              <div className="text-xs text-slate-500">
                Test National de Sélection et d'Orientation Scolaire et Professionnelle (8ème EB)
              </div>
            </div>
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={tenasospEnabled}
              onChange={(e) => setTenasospEnabled(e.target.checked)}
              className="w-5 h-5 accent-[#0B6B4A]"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              disabled={!canEdit}
              value={tenasospYear}
              onChange={(e) => setTenasospYear(e.target.value)}
              placeholder="Session (ex. 2026)"
              className="min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
            <input
              type="text"
              disabled={!canEdit}
              value={tenasospCenter}
              onChange={(e) => setTenasospCenter(e.target.value)}
              placeholder="Code centre (ex. KIN-GOM-088)"
              className="min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono"
            />
          </div>
        </div>
      </div>

      {canEdit && (
        <button
          type="submit"
          className="inline-flex items-center gap-2 min-h-[48px] px-6 rounded-xl bg-[#0B6B4A] hover:bg-[#085038] text-white font-bold text-sm shadow-sm cursor-pointer transition-colors"
        >
          <Save className="w-4 h-4 text-[#F2B705]" />
          <span>Enregistrer les paramètres RDC</span>
        </button>
      )}
    </form>
  );
};

import React, { useState } from 'react';
import {
  Settings,
  Database,
  Save,
  RotateCcw,
  Trash2,
  CheckCircle2,
  Cloud,
} from 'lucide-react';
import { useEstate } from '../context/EstateContext';
import {
  clearSupabaseRuntimeConfig,
  getSupabaseConfig,
  saveSupabaseRuntimeConfig,
} from '../lib/supabase';
import { t } from '../i18n/translations';

export const SettingsPage: React.FC = () => {
  const {
    lang,
    db,
    isCloudConnected,
    updateSettings,
    resetToDemoData,
    clearAllDataFreshStart,
  } = useEstate();

  const [estateName, setEstateName] = useState(db.settings.estateName);
  const [defaultDailyWage, setDefaultDailyWage] = useState(String(db.settings.defaultDailyWage));
  const [tankCapacity, setTankCapacity] = useState(String(db.settings.tankCapacityLiters));
  const [companyName, setCompanyName] = useState(db.settings.defaultCompanyName);
  const [defaultBole, setDefaultBole] = useState(String(db.settings.defaultBole));
  const [defaultFactor, setDefaultFactor] = useState(String(db.settings.defaultFactor));
  const [defaultRate, setDefaultRate] = useState(String(db.settings.defaultRatePerKg));
  const [savedToast, setSavedToast] = useState(false);

  const existingSupa = getSupabaseConfig();
  const [supaUrl, setSupaUrl] = useState(existingSupa?.url ?? '');
  const [supaKey, setSupaKey] = useState(existingSupa?.anonKey ?? '');

  const handleSaveEstateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({
      estateName: estateName.trim() || 'රබර් වත්ත',
      defaultDailyWage: Number(defaultDailyWage) || 1500,
      tankCapacityLiters: Number(tankCapacity) || 1200,
      defaultCompanyName: companyName.trim(),
      defaultBole: Number(defaultBole) || 150,
      defaultFactor: Number(defaultFactor) || 0.4,
      defaultRatePerKg: Number(defaultRate) || 690,
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3000);
  };

  const handleConnectSupabase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supaUrl.trim() || !supaKey.trim()) return;
    saveSupabaseRuntimeConfig(supaUrl, supaKey);
    window.location.reload();
  };

  const handleDisconnectSupabase = () => {
    clearSupabaseRuntimeConfig();
    window.location.reload();
  };

  return (
    <div className="space-y-4 sm:space-y-5 max-w-4xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#123d22] tracking-tight">
          {t(lang, 'සැකසුම් (Settings)', 'Settings & Cloud')}
        </h1>
        <p className="text-[11px] sm:text-xs text-slate-500 font-medium">
          {t(
            lang,
            'වත්තේ මූලික අගයන්, Mobile App Icon සහ Supabase Cloud සම්බන්ධතාවය',
            'Configure default rates, mobile app options, and Supabase Cloud'
          )}
        </p>
      </div>

      {/* App Identity & Mobile App Guide Card */}
      <div className="bg-gradient-to-br from-[#d6f594] via-[#c7ef74] to-[#b8e85d] rounded-[26px] p-4 sm:p-5 text-[#11381e] space-y-3 shadow-xs">
        <div className="flex items-center gap-3.5">
          <img
            src="/app-logo.png"
            alt="App Icon"
            className="w-14 h-14 rounded-[18px] object-cover ring-2 ring-white shadow-md shrink-0"
          />
          <div className="min-w-0">
            <div className="text-xs font-extrabold uppercase tracking-wide opacity-75">
              Mobile App Ready (iOS & Android)
            </div>
            <div className="text-base sm:text-lg font-extrabold truncate">
              {db.settings.estateName}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="p-3 rounded-2xl bg-white/75 backdrop-blur-xs">
            <div className="font-extrabold text-[#123d22]">iPhone (Safari)</div>
            <p className="text-[11px] text-[#1c542e] mt-0.5 leading-snug">
              {t(
                lang,
                'Safari හි යට Share [↑] → "Add to Home Screen" ඔබා Fullscreen App එකක් ලෙස භාවිතා කරන්න.',
                'Tap Share [↑] → "Add to Home Screen" in Safari for fullscreen iOS app.'
              )}
            </p>
          </div>
          <div className="p-3 rounded-2xl bg-white/75 backdrop-blur-xs">
            <div className="font-extrabold text-[#123d22]">Android (Chrome / APK)</div>
            <p className="text-[11px] text-[#1c542e] mt-0.5 leading-snug">
              {t(
                lang,
                'Chrome හි "Install App" ඔබන්න, නැතහොත් GitHub Actions / Android Studio මගින් APK ලබාගන්න.',
                'Tap "Install App" in Chrome, or build the native APK from android/.'
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Estate Defaults Form */}
      <form
        onSubmit={handleSaveEstateSettings}
        className="bg-white rounded-[26px] border border-slate-100 shadow-[0_4px_20px_rgba(17,60,33,0.04)] p-4 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <div className="w-8 h-8 rounded-full bg-[#eef8dc] text-[#1e6637] flex items-center justify-center">
            <Settings className="w-4 h-4" />
          </div>
          <h2 className="font-extrabold text-sm sm:text-base text-[#123d22]">
            {t(lang, 'වත්තේ මූලික තොරතුරු සහ මිල ගණන්', 'Estate Defaults & Standard Rates')}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              {t(lang, 'රබර් වත්තේ නම', 'Estate Name')}
            </label>
            <input
              type="text"
              value={estateName}
              onChange={(e) => setEstateName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-[#f9faf8] text-sm font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              {t(lang, 'කිරි ලබාගන්නා ආයතනය', 'Default Buyer Company')}
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-[#f9faf8] text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                {t(lang, 'දෛනික වැටුප (රු.)', 'Daily Wage (Rs.)')}
              </label>
              <input
                type="number"
                inputMode="numeric"
                value={defaultDailyWage}
                onChange={(e) => setDefaultDailyWage(e.target.value)}
                className="w-full px-3 py-2.5 rounded-2xl border border-slate-200 bg-[#f9faf8] text-sm font-extrabold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                {t(lang, 'ටැංකි ධාරිතාව (L)', 'Tank Cap (L)')}
              </label>
              <input
                type="number"
                inputMode="numeric"
                value={tankCapacity}
                onChange={(e) => setTankCapacity(e.target.value)}
                className="w-full px-3 py-2.5 rounded-2xl border border-slate-200 bg-[#f9faf8] text-sm font-extrabold"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                {t(lang, 'බෝලේ', 'Bole')}
              </label>
              <input
                type="number"
                inputMode="numeric"
                value={defaultBole}
                onChange={(e) => setDefaultBole(e.target.value)}
                className="w-full px-3 py-2.5 rounded-2xl border border-slate-200 bg-[#f9faf8] text-sm font-extrabold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Factor</label>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                value={defaultFactor}
                onChange={(e) => setDefaultFactor(e.target.value)}
                className="w-full px-3 py-2.5 rounded-2xl border border-slate-200 bg-[#f9faf8] text-sm font-extrabold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                {t(lang, '1kg මිල', 'Rs./kg')}
              </label>
              <input
                type="number"
                inputMode="numeric"
                value={defaultRate}
                onChange={(e) => setDefaultRate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-2xl border border-slate-200 bg-[#f9faf8] text-sm font-extrabold"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 pt-1">
          <button
            type="submit"
            className="px-6 py-3 rounded-full bg-[#1e6637] hover:bg-[#154d29] text-white font-extrabold text-xs sm:text-sm flex items-center gap-2 cursor-pointer shadow-sm"
          >
            <Save className="w-4 h-4" />
            <span>{t(lang, 'සැකසුම් සුරකින්න', 'Save Settings')}</span>
          </button>
          {savedToast && (
            <span className="text-xs font-extrabold text-[#1e6637] inline-flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" />
              {t(lang, 'සුරකින ලදී!', 'Saved!')}
            </span>
          )}
        </div>
      </form>

      {/* Supabase Cloud Connection */}
      <div className="bg-white rounded-[26px] border border-slate-100 shadow-[0_4px_20px_rgba(17,60,33,0.04)] p-4 sm:p-6 space-y-3.5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-[#eef8dc] text-[#1e6637] flex items-center justify-center">
              <Database className="w-4 h-4" />
            </div>
            <h2 className="font-extrabold text-sm sm:text-base text-[#123d22]">
              Supabase Cloud Database
            </h2>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-[11px] font-extrabold ${
              isCloudConnected
                ? 'bg-[#e8f8ed] text-[#1a7a3a]'
                : 'bg-amber-50 text-amber-700'
            }`}
          >
            {isCloudConnected
              ? t(lang, 'Cloud සම්බන්ධිතයි', 'Connected')
              : t(lang, 'Local මාදිලිය', 'Local')}
          </span>
        </div>

        <form onSubmit={handleConnectSupabase} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              Supabase Project URL
            </label>
            <input
              type="url"
              value={supaUrl}
              onChange={(e) => setSupaUrl(e.target.value)}
              placeholder="https://xyzcompany.supabase.co"
              className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-[#f9faf8] text-xs sm:text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              Supabase Publishable / Anon Key
            </label>
            <input
              type="password"
              value={supaKey}
              onChange={(e) => setSupaKey(e.target.value)}
              placeholder="sb_publishable_..."
              className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-[#f9faf8] text-xs sm:text-sm font-mono"
            />
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-full bg-[#1e6637] text-white font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>{t(lang, 'Supabase සම්බන්ධ කරන්න', 'Connect Cloud')}</span>
            </button>
            {isCloudConnected && (
              <button
                type="button"
                onClick={handleDisconnectSupabase}
                className="px-4 py-2.5 rounded-full border border-rose-200 text-rose-600 font-bold text-xs cursor-pointer"
              >
                {t(lang, 'විසන්ධි කරන්න', 'Disconnect')}
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Data Management */}
      <div className="bg-white rounded-[26px] border border-slate-100 shadow-[0_4px_20px_rgba(17,60,33,0.04)] p-4 sm:p-6 space-y-3">
        <h3 className="font-extrabold text-sm sm:text-base text-[#123d22]">
          {t(lang, 'දත්ත කළමනාකරණය (Reset / Start Fresh)', 'Data Management')}
        </h3>
        <div className="flex flex-wrap gap-2.5">
          {!isCloudConnected && (
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    t(lang, 'ආදර්ශ දත්ත යළි පිහිටුවන්නද?', 'Restore sample data?')
                  )
                ) {
                  resetToDemoData();
                }
              }}
              className="px-4 py-2.5 rounded-full bg-[#f4f6f3] text-slate-700 font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t(lang, 'ආදර්ශ දත්ත යළි ගන්න', 'Restore Demo')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={async () => {
              if (
                window.confirm(
                  t(
                    lang,
                    'සියලු දත්ත මකා අලුතින්ම ආරම්භ කරන්නද?',
                    'Clear all records and start fresh?'
                  )
                )
              ) {
                await clearAllDataFreshStart();
              }
            }}
            className="px-4 py-2.5 rounded-full border border-rose-200 text-rose-600 hover:bg-rose-50 font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t(lang, 'සියලු දත්ත මකා අලුතින්ම අරඹන්න', 'Clear Data & Start Fresh')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

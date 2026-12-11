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
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
          {t(lang, 'පද්ධති සැකසුම් සහ Supabase Database', 'Estate Settings & Supabase Cloud')}
        </h1>
        <p className="text-sm text-slate-600">
          {t(
            lang,
            'වත්තේ මූලික අගයන් (රු. 1,500 වැටුප, බෝලේ 150 → 0.4, ටැංකි ධාරිතාව) සහ Database සම්බන්ධතාවය',
            'Configure default rates, Bole defaults, tank capacity, and Supabase backend connection'
          )}
        </p>
      </div>

      {/* Estate Defaults Form */}
      <form
        onSubmit={handleSaveEstateSettings}
        className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <Settings className="w-5 h-5 text-emerald-700" />
          <h2 className="font-extrabold text-base text-slate-900">
            {t(lang, 'වත්තේ මූලික තොරතුරු සහ සම්මත මිල ගණන්', 'Estate Defaults & Standard Rates')}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t(lang, 'රබර් වත්තේ නම', 'Estate Name')}
            </label>
            <input
              type="text"
              value={estateName}
              onChange={(e) => setEstateName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t(lang, 'කිරි ලබාගන්නා ප්‍රධාන ආයතනය', 'Default Latex Buyer Company')}
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t(lang, 'සම්මත දෛනික සේවක වැටුප (රු.)', 'Default Daily Worker Wage (Rs.)')}
            </label>
            <input
              type="number"
              value={defaultDailyWage}
              onChange={(e) => setDefaultDailyWage(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-extrabold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t(lang, 'කිරි ටැංකියේ උපරිම ධාරිතාව (Liters)', 'Latex Tank Capacity (Liters)')}
            </label>
            <input
              type="number"
              value={tankCapacity}
              onChange={(e) => setTankCapacity(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-extrabold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t(lang, 'සම්මත බෝලේ අගය (Default Bole)', 'Default Bole Reading')}
            </label>
            <input
              type="number"
              value={defaultBole}
              onChange={(e) => setDefaultBole(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t(lang, 'සම්මත Factor අගය', 'Default Factor')}
              </label>
              <input
                type="number"
                step="0.01"
                value={defaultFactor}
                onChange={(e) => setDefaultFactor(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t(lang, '1kg අනුමාන මිල (රු.)', 'Est. Price/kg (Rs.)')}
              </label>
              <input
                type="number"
                value={defaultRate}
                onChange={(e) => setDefaultRate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-bold"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="px-6 py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-sm flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {t(lang, 'සැකසුම් සුරකින්න', 'Save Settings')}
          </button>
          {savedToast && (
            <span className="text-sm font-bold text-emerald-700 inline-flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" />
              {t(lang, 'සුරකින ලදී!', 'Saved!')}
            </span>
          )}
        </div>
      </form>

      {/* Supabase Cloud Connection Box */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <Database className="w-5 h-5 text-emerald-700" />
            <h2 className="font-extrabold text-base text-slate-900">
              Supabase Cloud Database & Multi-User Login
            </h2>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-extrabold ${
              isCloudConnected
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-amber-100 text-amber-800'
            }`}
          >
            {isCloudConnected
              ? t(lang, 'Cloud සම්බන්ධිතයි', 'Connected')
              : t(lang, 'Local / Demo මාදිලිය', 'Local Mode')}
          </span>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          {t(
            lang,
            'ඔබේ Supabase ව්‍යාපෘතියේ SQL Editor තුළ ව්‍යාපෘතියේ ඇති supabase/schema.sql ගොනුව Run කර, පහතින් Project URL සහ Anon Key ලබා දෙන්න (හෝ .env ගොනුවට එක් කරන්න). එවිට ඔබටත් වතු පාලකවරයාටත් ෆෝන් දෙකකින් එකම දත්ත පද්ධතිය භාවිතා කළ හැක!',
            'Run supabase/schema.sql in your Supabase SQL Editor, then paste your Project URL and Anon Key below (or in .env) to enable real-time multi-device sync and separate Owner/Supervisor logins.'
          )}
        </p>

        <form onSubmit={handleConnectSupabase} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Supabase Project URL
            </label>
            <input
              type="url"
              value={supaUrl}
              onChange={(e) => setSupaUrl(e.target.value)}
              placeholder="https://xyzcompany.supabase.co"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Supabase Anon Public Key
            </label>
            <input
              type="password"
              value={supaKey}
              onChange={(e) => setSupaKey(e.target.value)}
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
            />
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <Cloud className="w-4 h-4" />
              {t(lang, 'Supabase සම්බන්ධ කරන්න', 'Connect Supabase')}
            </button>
            {isCloudConnected && (
              <button
                type="button"
                onClick={handleDisconnectSupabase}
                className="px-4 py-2.5 rounded-xl border border-rose-200 text-rose-700 font-bold text-xs sm:text-sm hover:bg-rose-50 cursor-pointer"
              >
                {t(lang, 'Local මාදිලියට මාරු වන්න', 'Disconnect Cloud')}
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Mobile App Guide Card */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-3">
        <h3 className="font-extrabold text-base text-slate-900">
          {t(
            lang,
            '📱 Mobile App (Android APK & iPhone App)',
            '📱 Mobile App (Android APK & iPhone App)'
          )}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700">
          <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-1">
            <div className="font-extrabold text-emerald-950">
              Android (APK හෝ Chrome Install)
            </div>
            <p className="leading-relaxed">
              {t(
                lang,
                'Android Chrome වලින් විවෘත කර ඉහළ "Install" බොත්තම හෝ Menu (⋮) → "Install app" ඔබන්න. නැතහොත් android/ ෆෝල්ඩරය Android Studio තුළ විවෘත කර APK ගොනුව ලබාගන්න.',
                'Tap Install in Android Chrome (or Menu ⋮ → Install app), or build a signed APK from the android/ Capacitor folder in Android Studio.'
              )}
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-1">
            <div className="font-extrabold text-sky-950">iPhone / iPad (iOS)</div>
            <p className="leading-relaxed">
              {t(
                lang,
                'Safari browser එකෙන් විවෘත කර යට ඇති Share [↑] බොත්තම ඔබා "Add to Home Screen" තෝරන්න. එවිට සාමාන්‍ය App එකක් ලෙස Fullscreen ක්‍රියා කරයි.',
                'Open in Safari on iPhone, tap Share [↑] → "Add to Home Screen" for a fullscreen native-like iOS app (or build via Xcode from ios/).'
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Data Management (Cloud & Local) */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
        <h3 className="font-extrabold text-base text-slate-900">
          {t(lang, 'දත්ත කළමනාකරණය (Demo / Fresh Start)', 'Data Management')}
        </h3>
        <div className="flex flex-wrap gap-3">
          {!isCloudConnected && (
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    t(
                      lang,
                      'ආදර්ශ දත්ත (Demo Data) නැවත මුල් තත්ත්වයට පත් කරන්නද?',
                      'Restore initial demo sample data?'
                    )
                  )
                ) {
                  resetToDemoData();
                }
              }}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-stone-100 font-bold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              {t(lang, 'ආදර්ශ දත්ත යළි පිහිටුවන්න (Reset Demo)', 'Restore Sample Data')}
            </button>
          )}

          <button
            type="button"
            onClick={async () => {
              if (
                window.confirm(
                  t(
                    lang,
                    'සියලු ආදර්ශ දත්ත මකා ඔබේ සැබෑ වතු දත්ත ඇතුළත් කිරීමට අලුතින්ම ආරම්භ කරන්නද?',
                    'Clear all sample records so you can start entering your real estate data from scratch?'
                  )
                )
              ) {
                await clearAllDataFreshStart();
              }
            }}
            className="px-4 py-2.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 font-bold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            {t(
              lang,
              'ආදර්ශ දත්ත ඉවත් කර අලුතින්ම අරඹන්න (Start Fresh)',
              'Clear Sample Data & Start Fresh'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

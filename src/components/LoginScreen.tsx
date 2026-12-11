import React, { useState } from 'react';
import { Trees, ShieldCheck, Smartphone, Globe, LogIn, UserPlus, Database } from 'lucide-react';
import { useEstate } from '../context/EstateContext';
import { t } from '../i18n/translations';
import { UserRole } from '../types/estate';
import { MobileInstallBanner } from './MobileInstallBanner';

export const LoginScreen: React.FC = () => {
  const {
    lang,
    setLang,
    isCloudConnected,
    loginDemo,
    loginSupabase,
    signUpSupabase,
    db,
  } = useEstate();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<UserRole>('owner');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleCloudAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const res = await loginSupabase(email, password);
        if (res.error) setError(res.error);
      } else {
        const res = await signUpSupabase(email, password, fullName, role);
        if (res.error) setError(res.error);
        if (res.message) {
          setInfo(res.message);
          setMode('signin');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-emerald-900 to-stone-900 flex flex-col">
      <MobileInstallBanner lang={lang} />
      <div className="flex-1 flex flex-col justify-center items-center p-4 pt-safe pb-safe">
      {/* Top Language Switcher */}
      <div className="w-full max-w-md flex justify-end mb-4">
        <div className="inline-flex items-center bg-white/10 backdrop-blur-md p-1 rounded-full border border-white/20">
          <Globe className="w-4 h-4 text-emerald-200 ml-2 mr-1" />
          <button
            type="button"
            onClick={() => setLang('si')}
            className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
              lang === 'si' ? 'bg-white text-emerald-950 shadow-xs' : 'text-white/80 hover:text-white'
            }`}
          >
            සිංහල
          </button>
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
              lang === 'en' ? 'bg-white text-emerald-950 shadow-xs' : 'text-white/80 hover:text-white'
            }`}
          >
            English
          </button>
        </div>
      </div>

      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-emerald-100">
        {/* Header */}
        <div className="bg-emerald-800 px-6 py-7 text-white text-center relative overflow-hidden">
          <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-xs mx-auto flex items-center justify-center mb-3 border border-white/25">
            <Trees className="w-8 h-8 text-emerald-200" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            {db.settings.estateName || t(lang, 'රබර් වතු කළමනාකරණ පද්ධතිය', 'Rubber Estate Manager')}
          </h1>
          <p className="text-emerald-100/90 text-sm mt-1">
            {t(
              lang,
              'දෛනික කිරි, ලොරි බෝලේ මිනුම් සහ සේවක වැටුප් කළමනාකරණය',
              'Daily Latex, Lorry Bole Readings & Worker Payroll System'
            )}
          </p>
        </div>

        <div className="p-6 space-y-5">
          {isCloudConnected ? (
            <>
              <div className="flex bg-stone-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setMode('signin')}
                  className={`flex-1 py-2 rounded-lg text-sm font-bold transition cursor-pointer ${
                    mode === 'signin' ? 'bg-white text-emerald-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {t(lang, 'පිවිසෙන්න (Login)', 'Sign In')}
                </button>
                <button
                  type="button"
                  onClick={() => setMode('signup')}
                  className={`flex-1 py-2 rounded-lg text-sm font-bold transition cursor-pointer ${
                    mode === 'signup' ? 'bg-white text-emerald-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {t(lang, 'නව ගිණුමක් (Register)', 'Create Account')}
                </button>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
                  {error}
                </div>
              )}
              {info && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
                  {info}
                </div>
              )}

              <form onSubmit={handleCloudAuth} className="space-y-4">
                {mode === 'signup' && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {t(lang, 'සම්පූර්ණ නම', 'Full Name')}
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={t(lang, 'උදා: සුනිල් පෙරේරා', 'e.g. Sunil Perera')}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 outline-none"
                      />
                    </div>
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 leading-relaxed">
                      {t(
                        lang,
                        '🔒 පළමුව සාදන ගිණුම ස්වයංක්‍රීයව වතු හිමිකරු (Owner) ලෙසත්, ඉන්පසු සාදන ගිණුම් වත්ත බලාගන්නා (Supervisor) ලෙසත් සකස් වේ.',
                        '🔒 The first account registered automatically becomes Estate Owner; subsequent accounts default to Supervisor.'
                      )}
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t(lang, 'විද්‍යුත් තැපෑල (Email)', 'Email Address')}
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@estate.lk"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t(lang, 'මුරපදය (Password)', 'Password')}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                >
                  {mode === 'signin' ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                  {submitting
                    ? t(lang, 'රැඳී සිටින්න...', 'Please wait...')
                    : mode === 'signin'
                    ? t(lang, 'පද්ධතියට පිවිසෙන්න', 'Sign In to System')
                    : t(lang, 'ගිණුම සාදන්න', 'Create Account')}
                </button>
              </form>

              <div className="pt-3 border-t border-slate-100 text-center">
                <button
                  type="button"
                  onClick={() => loginDemo('owner')}
                  className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                >
                  {t(
                    lang,
                    'ගිණුමක් සෑදීමට පෙර පද්ධතිය පරීක්ෂා කර බලන්න (Quick Demo Preview) →',
                    'Preview system in Demo Mode before signing up →'
                  )}
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="text-center">
                <h2 className="text-base font-bold text-slate-800">
                  {t(lang, 'පිවිසෙන ආකාරය තෝරන්න', 'Choose How to Sign In')}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t(
                    lang,
                    'හිමිකරු හෝ වත්ත බලාගන්නා ලෙස පද්ධතියට පිවිසෙන්න',
                    'Access full owner controls or simplified mobile field entry'
                  )}
                </p>
              </div>

              {/* Owner Card */}
              <button
                type="button"
                onClick={() => loginDemo('owner')}
                className="w-full text-left p-4 rounded-2xl border-2 border-emerald-600 bg-emerald-50/60 hover:bg-emerald-50 transition flex items-start gap-4 cursor-pointer group"
              >
                <div className="w-12 h-12 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <div className="font-extrabold text-slate-900 text-base">
                    {t(lang, 'වතු හිමිකරු (Estate Owner)', 'Estate Owner')}
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {t(
                      lang,
                      'සම්පූර්ණ වාර්තා, ලොරි බෝලේ ගණනය, මාස අවසාන වැටුප් ගෙවීම්, ශුද්ධ ලාභය සහ සැකසුම්.',
                      'Full visual analytics, lorry payout settlements, payroll, net profit & settings.'
                    )}
                  </p>
                </div>
              </button>

              {/* Supervisor Card */}
              <button
                type="button"
                onClick={() => loginDemo('supervisor')}
                className="w-full text-left p-4 rounded-2xl border-2 border-slate-200 hover:border-sky-500 hover:bg-sky-50/40 transition flex items-start gap-4 cursor-pointer group"
              >
                <div className="w-12 h-12 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                  <Smartphone className="w-6 h-6" />
                </div>
                <div>
                  <div className="font-extrabold text-slate-900 text-base">
                    {t(lang, 'වත්ත බලාගන්නා / පාලක (Supervisor)', 'Estate Supervisor (Mobile View)')}
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {t(
                      lang,
                      'ෆෝන් එකෙන් පහසුවෙන් දෛනික කිරි, පැමිණි සේවකයන්, වැසි දින, අත්තිකාරම් සහ වියදම් සටහන් කිරීමට.',
                      'Simplified phone entry for daily latex, attendance, rainy days, advances & expenses.'
                    )}
                  </p>
                </div>
              </button>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Database className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  {t(
                    lang,
                    'සැකසුම් (Settings) තුළින් ඕනෑම විටක Supabase Cloud සම්බන්ධ කළ හැක',
                    'Connect Supabase Cloud anytime from Settings'
                  )}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
      </div>
    </div>
  );
};

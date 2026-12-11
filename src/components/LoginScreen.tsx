import React, { useState } from 'react';
import { ShieldCheck, Smartphone, LogIn, UserPlus, Database } from 'lucide-react';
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
  const [role] = useState<UserRole>('owner');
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
    <div className="min-h-screen bg-[#123d22] flex flex-col">
      <MobileInstallBanner lang={lang} />

      {/* Top Forest Hero with Custom App Icon */}
      <div className="pt-safe px-5 pt-4 pb-8 text-white max-w-md w-full mx-auto">
        <div className="flex items-center justify-between mb-6">
          <span className="text-xs font-extrabold text-[#c4f06b] tracking-wide uppercase">
            Rubber Estate OS
          </span>
          <div className="inline-flex items-center bg-[#1c5331] p-1 rounded-full border border-white/10">
            <button
              type="button"
              onClick={() => setLang('si')}
              className={`px-3 py-1 rounded-full text-xs font-extrabold transition cursor-pointer ${
                lang === 'si' ? 'bg-[#c4f06b] text-[#11381e]' : 'text-white/80'
              }`}
            >
              සිංහල
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-3 py-1 rounded-full text-xs font-extrabold transition cursor-pointer ${
                lang === 'en' ? 'bg-[#c4f06b] text-[#11381e]' : 'text-white/80'
              }`}
            >
              English
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <img
            src="/app-logo.png"
            alt="Rubber Estate App Icon"
            className="w-18 h-18 sm:w-20 sm:h-20 rounded-[22px] object-cover ring-2 ring-[#c4f06b] shadow-2xl shrink-0"
          />
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-snug">
              {db.settings.estateName || t(lang, 'රබර් වතු කළමනාකරණය', 'Rubber Estate Manager')}
            </h1>
            <p className="text-white/75 text-xs mt-1 leading-relaxed">
              {t(
                lang,
                'දෛනික කිරි, ලොරි බෝලේ මිනුම්, ඔට්ටපාලු සහ සේවක වැටුප්',
                'Daily Latex, Lorry Bole Readings & Worker Payroll'
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Curved Sheet */}
      <div className="flex-1 bg-[#f4f6f3] rounded-t-[32px] px-4 py-6 pb-safe">
        <div className="max-w-md w-full mx-auto bg-white rounded-[28px] p-5 sm:p-6 shadow-[0_8px_30px_rgba(17,60,33,0.06)] space-y-5">
          {isCloudConnected ? (
            <>
              <div className="flex bg-[#f4f6f3] p-1 rounded-full">
                <button
                  type="button"
                  onClick={() => setMode('signin')}
                  className={`flex-1 py-2.5 rounded-full text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                    mode === 'signin'
                      ? 'bg-[#1d6336] text-white shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  {t(lang, 'පිවිසෙන්න (Login)', 'Sign In')}
                </button>
                <button
                  type="button"
                  onClick={() => setMode('signup')}
                  className={`flex-1 py-2.5 rounded-full text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-[#1d6336] text-white shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  {t(lang, 'නව ගිණුමක් (Register)', 'Register')}
                </button>
              </div>

              {error && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {error}
                </div>
              )}
              {info && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                  {info}
                </div>
              )}

              <form onSubmit={handleCloudAuth} className="space-y-4">
                {mode === 'signup' && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        {t(lang, 'සම්පූර්ණ නම', 'Full Name')}
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={t(lang, 'උදා: සුනිල් පෙරේරා', 'e.g. Sunil Perera')}
                        className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-[#f9faf8] focus:bg-white focus:border-[#1d6336] outline-none"
                      />
                    </div>
                    <div className="p-3 rounded-2xl bg-[#eef8dc] text-xs text-[#174d29] font-medium leading-relaxed">
                      {t(
                        lang,
                        '🔒 පළමුව සාදන ගිණුම ස්වයංක්‍රීයව වතු හිමිකරු (Owner) ලෙසත්, ඉන්පසු සාදන ගිණුම් වත්ත බලාගන්නා (Supervisor) ලෙසත් සකස් වේ.',
                        '🔒 The first account registered becomes Estate Owner; subsequent accounts default to Supervisor.'
                      )}
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {t(lang, 'විද්‍යුත් තැපෑල (Email)', 'Email Address')}
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ushansan99@gmail.com"
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-[#f9faf8] focus:bg-white focus:border-[#1d6336] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {t(lang, 'මුරපදය (Password)', 'Password')}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-[#f9faf8] focus:bg-white focus:border-[#1d6336] outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-full bg-[#1d6336] hover:bg-[#154d29] text-white font-extrabold flex items-center justify-center gap-2 transition cursor-pointer shadow-md disabled:opacity-50"
                >
                  {mode === 'signin' ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                  {submitting
                    ? t(lang, 'රැඳී සිටින්න...', 'Please wait...')
                    : mode === 'signin'
                    ? t(lang, 'පද්ධතියට පිවිසෙන්න', 'Sign In')
                    : t(lang, 'ගිණුම සාදන්න', 'Create Account')}
                </button>
              </form>

              <div className="pt-3 border-t border-slate-100 text-center">
                <button
                  type="button"
                  onClick={() => loginDemo('owner')}
                  className="text-xs font-extrabold text-[#1d6336] hover:underline cursor-pointer"
                >
                  {t(
                    lang,
                    'ආදර්ශ දත්ත සහිතව පෙරදසුනක් බලන්න (Quick Demo Preview) →',
                    'Explore Quick Demo Preview →'
                  )}
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-3.5">
              <div className="text-center pb-1">
                <h2 className="text-base font-extrabold text-slate-900">
                  {t(lang, 'පිවිසෙන ආකාරය තෝරන්න', 'Choose Access Mode')}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => loginDemo('owner')}
                className="w-full text-left p-4 rounded-[22px] bg-[#eef8dc] hover:bg-[#e3f4c5] border border-[#c4f06b] transition flex items-center gap-3.5 cursor-pointer"
              >
                <div className="w-12 h-12 rounded-full bg-[#1d6336] text-[#c4f06b] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div className="font-extrabold text-[#11381e] text-sm sm:text-base">
                    {t(lang, 'වතු හිමිකරු (Estate Owner)', 'Estate Owner')}
                  </div>
                  <p className="text-xs text-[#265836] mt-0.5 leading-snug">
                    {t(
                      lang,
                      'සම්පූර්ණ ප්‍රස්තාර, ලොරි බෝලේ, වැටුප් සහ ශුද්ධ ලාභය',
                      'Full analytics, lorry payouts, payroll & net profit'
                    )}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => loginDemo('supervisor')}
                className="w-full text-left p-4 rounded-[22px] bg-[#f4f6f3] hover:bg-slate-100 border border-slate-200 transition flex items-center gap-3.5 cursor-pointer"
              >
                <div className="w-12 h-12 rounded-full bg-sky-600 text-white flex items-center justify-center shrink-0">
                  <Smartphone className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div className="font-extrabold text-slate-900 text-sm sm:text-base">
                    {t(lang, 'වත්ත බලාගන්නා (Supervisor)', 'Estate Supervisor')}
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5 leading-snug">
                    {t(
                      lang,
                      'දෛනික කිරි, පැමිණීම, වැසි දින සහ වියදම් සටහන් කිරීමට',
                      'Quick mobile entry for daily latex, rain & advances'
                    )}
                  </p>
                </div>
              </button>

              <div className="pt-2 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                <Database className="w-3.5 h-3.5 text-[#1d6336]" />
                <span>{t(lang, 'Supabase Cloud සැකසුම් තුළින් සම්බන්ධ කළ හැක', 'Supabase ready')}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

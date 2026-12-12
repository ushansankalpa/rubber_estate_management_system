import React, { useState } from 'react';
import { ShieldCheck, Smartphone, LogIn, UserPlus } from 'lucide-react';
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
    <div className="min-h-screen bg-[#f6f7f6] flex flex-col text-[#141a15]">
      <MobileInstallBanner lang={lang} />

      <div className="flex-1 flex flex-col justify-center items-center px-4 py-8 pt-safe pb-safe">
        <div className="w-full max-w-sm space-y-5">
          {/* Top Minimal Language Toggle */}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setLang(lang === 'si' ? 'en' : 'si')}
              className="px-3.5 py-1.5 rounded-full bg-white shadow-[0_2px_10px_rgba(0,0,0,0.04)] text-xs font-extrabold text-[#141a15] cursor-pointer"
            >
              {lang === 'si' ? 'English' : 'සිංහල'}
            </button>
          </div>

          {/* Clean Centered App Identity */}
          <div className="text-center space-y-2.5">
            <img
              src="/app-logo.png"
              alt="App Icon"
              className="w-20 h-20 rounded-[24px] object-cover mx-auto shadow-lg ring-4 ring-white"
            />
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#141a15]">
                {db.settings.estateName || t(lang, 'රබර් වතු පද්ධතිය', 'Rubber Estate')}
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                {t(
                  lang,
                  'දෛනික කිරි, ලොරි බෝලේ සහ මාසික ලාභ කළමනාකරණය',
                  'Daily Latex, Lorry Bole & Profit Tracker'
                )}
              </p>
            </div>
          </div>

          {/* Minimal White Card */}
          <div className="bg-white rounded-[28px] p-5 sm:p-6 shadow-[0_4px_24px_rgba(0,0,0,0.04)] space-y-4">
            {isCloudConnected ? (
              <>
                <div className="flex bg-[#f6f7f6] p-1 rounded-full">
                  <button
                    type="button"
                    onClick={() => setMode('signin')}
                    className={`flex-1 py-2.5 rounded-full text-xs font-extrabold transition cursor-pointer ${
                      mode === 'signin'
                        ? 'bg-[#141a15] text-white shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    {t(lang, 'පිවිසෙන්න', 'Sign In')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('signup')}
                    className={`flex-1 py-2.5 rounded-full text-xs font-extrabold transition cursor-pointer ${
                      mode === 'signup'
                        ? 'bg-[#141a15] text-white shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    {t(lang, 'නව ගිණුමක්', 'Register')}
                  </button>
                </div>

                {error && (
                  <div className="p-3 rounded-2xl bg-rose-50 text-rose-700 text-xs font-semibold">
                    {error}
                  </div>
                )}
                {info && (
                  <div className="p-3 rounded-2xl bg-[#eaf6d3] text-[#141a15] text-xs font-semibold">
                    {info}
                  </div>
                )}

                <form onSubmit={handleCloudAuth} className="space-y-3.5">
                  {mode === 'signup' && (
                    <>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={t(lang, 'සම්පූර්ණ නම', 'Full Name')}
                        className="w-full px-4 py-3 rounded-2xl bg-[#f6f7f6] border border-transparent focus:border-[#86d630] focus:bg-white text-sm outline-none"
                      />
                      <div className="p-3 rounded-2xl bg-[#f1fae0] text-[11px] text-[#2d401c] font-medium">
                        {t(
                          lang,
                          'පළමුව සාදන ගිණුම Owner ලෙසත්, ඉන්පසු සාදන ගිණුම් Supervisor ලෙසත් සකස් වේ.',
                          'First account becomes Owner; subsequent accounts default to Supervisor.'
                        )}
                      </div>
                    </>
                  )}

                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ushansan99@gmail.com"
                    className="w-full px-4 py-3 rounded-2xl bg-[#f6f7f6] border border-transparent focus:border-[#86d630] focus:bg-white text-sm outline-none"
                  />

                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t(lang, 'මුරපදය (Password)', 'Password')}
                    className="w-full px-4 py-3 rounded-2xl bg-[#f6f7f6] border border-transparent focus:border-[#86d630] focus:bg-white text-sm outline-none"
                  />

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 rounded-full bg-[#92df3c] hover:bg-[#82cf2d] text-[#141a15] font-extrabold text-sm flex items-center justify-center gap-2 transition cursor-pointer shadow-sm disabled:opacity-50"
                  >
                    {mode === 'signin' ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                    {submitting
                      ? t(lang, 'රැඳී සිටින්න...', 'Please wait...')
                      : mode === 'signin'
                      ? t(lang, 'පද්ධතියට පිවිසෙන්න', 'Sign In')
                      : t(lang, 'ගිණුම සාදන්න', 'Create Account')}
                  </button>
                </form>

                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => loginDemo('owner')}
                    className="text-xs font-bold text-slate-500 hover:text-[#141a15] cursor-pointer"
                  >
                    {t(lang, 'ආදර්ශ දත්ත පෙරදසුන (Demo Preview) →', 'Quick Demo Preview →')}
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => loginDemo('owner')}
                  className="w-full text-left p-4 rounded-2xl bg-[#d8f59d] flex items-center gap-3.5 cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-full bg-white text-[#141a15] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-extrabold text-sm text-[#141a15]">
                      {t(lang, 'වතු හිමිකරු (Owner)', 'Estate Owner')}
                    </div>
                    <div className="text-[11px] text-[#2d401c]">
                      {t(lang, 'සම්පූර්ණ වාර්තා, ලාභය සහ වැටුප්', 'Full reports, profit & payroll')}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => loginDemo('supervisor')}
                  className="w-full text-left p-4 rounded-2xl bg-[#f6f7f6] flex items-center gap-3.5 cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-full bg-white text-slate-700 flex items-center justify-center shrink-0">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-extrabold text-sm text-[#141a15]">
                      {t(lang, 'වත්ත බලාගන්නා (Supervisor)', 'Supervisor')}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {t(lang, 'දෛනික කිරි සහ වැසි සටහන්', 'Daily latex & attendance entry')}
                    </div>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

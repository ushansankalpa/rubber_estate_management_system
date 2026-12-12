import React from 'react';
import {
  LayoutDashboard,
  BarChart3,
  Droplets,
  Truck,
  Users,
  Wallet,
  Settings,
  LogOut,
  Repeat,
  Cloud,
  HardDrive,
} from 'lucide-react';
import { useEstate } from '../context/EstateContext';
import { t } from '../i18n/translations';
import { calculateTankStock } from '../utils/calculations';
import { MobileInstallBanner } from './MobileInstallBanner';

export type NavTab =
  | 'dashboard'
  | 'reports'
  | 'daily'
  | 'lorry'
  | 'workers'
  | 'scrap_expenses'
  | 'settings';

interface AppLayoutProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ activeTab, onSelectTab, children }) => {
  const { lang, setLang, user, isCloudConnected, db, loginDemo, logout } = useEstate();

  const isOwner = user?.role === 'owner';

  const tank = calculateTankStock(
    db.dailyLogs,
    db.lorryCollections,
    db.settings.defaultFactor,
    db.settings.defaultRatePerKg
  );

  const tankPct = Math.min(
    100,
    Math.round((tank.currentLiters / Math.max(100, db.settings.tankCapacityLiters)) * 100)
  );

  const navItems: Array<{
    id: NavTab;
    si: string;
    en: string;
    shortSi: string;
    shortEn: string;
    icon: React.FC<{ className?: string }>;
    ownerOnly?: boolean;
  }> = [
    {
      id: 'dashboard',
      si: 'ප්‍රධාන පුවරුව',
      shortSi: 'පුවරුව',
      en: 'Dashboard',
      shortEn: 'Home',
      icon: LayoutDashboard,
    },
    {
      id: 'reports',
      si: 'සම්පූර්ණ වාර්තා සහ ලාභය',
      shortSi: 'වාර්තා',
      en: 'Full P&L Reports',
      shortEn: 'Reports',
      icon: BarChart3,
      ownerOnly: true,
    },
    {
      id: 'daily',
      si: 'දෛනික කිරි සටහන්',
      shortSi: 'දෛනික කිරි',
      en: 'Daily Latex',
      shortEn: 'Daily',
      icon: Droplets,
    },
    {
      id: 'lorry',
      si: 'ලොරි සහ ටැංකිය',
      shortSi: 'ලොරිය',
      en: 'Lorry & Tank',
      shortEn: 'Lorry',
      icon: Truck,
    },
    {
      id: 'workers',
      si: 'සේවකයින් සහ වැටුප්',
      shortSi: 'වැටුප්',
      en: 'Workers & Pay',
      shortEn: 'Payroll',
      icon: Users,
    },
    {
      id: 'scrap_expenses',
      si: 'ඔට්ටපාලු සහ වියදම්',
      shortSi: 'වියදම්',
      en: 'Scrap & Costs',
      shortEn: 'Costs',
      icon: Wallet,
    },
    {
      id: 'settings',
      si: 'සැකසුම්',
      shortSi: 'සැකසුම්',
      en: 'Settings',
      shortEn: 'Setup',
      icon: Settings,
      ownerOnly: true,
    },
  ];

  const visibleNav = navItems.filter((item) => !item.ownerOnly || isOwner);
  const mobileDockNav = visibleNav.filter((item) => item.id !== 'settings');

  const handleNavClick = (tab: NavTab) => {
    onSelectTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#f4f6f3] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-[#123d22] text-white shadow-2xl z-30">
        <div className="p-5 border-b border-white/10 flex items-center gap-3.5">
          <img
            src="/app-logo.png"
            alt="App Icon"
            className="w-12 h-12 rounded-2xl object-cover ring-2 ring-[#c4f06b]/70 shrink-0 shadow-md"
          />
          <div className="min-w-0">
            <h1 className="font-extrabold text-base truncate leading-snug text-white">
              {db.settings.estateName}
            </h1>
            <span className="inline-flex items-center gap-1 text-[11px] text-[#c4f06b] font-semibold">
              {isCloudConnected && !user?.id.startsWith('demo-') ? (
                <>
                  <Cloud className="w-3 h-3" /> Supabase Cloud
                </>
              ) : (
                <>
                  <HardDrive className="w-3 h-3" /> {t(lang, 'පෙරදසුන් මාදිලිය', 'Preview Mode')}
                </>
              )}
            </span>
          </div>
        </div>

        {/* Lime Tank Card inside Desktop Sidebar */}
        <div className="px-4 pt-4">
          <div
            onClick={() => handleNavClick('lorry')}
            className="bg-gradient-to-br from-[#d3f38b] to-[#b5e65b] text-[#11381e] rounded-[22px] p-4 cursor-pointer transition hover:brightness-105 shadow-md"
          >
            <div className="flex items-center justify-between text-xs font-bold opacity-85">
              <span>{t(lang, 'ටැංකියේ දැනට කිරි', 'Tank Latex Now')}</span>
              <span className="bg-white/70 px-2 py-0.5 rounded-full text-[11px] font-extrabold">
                {tankPct}%
              </span>
            </div>
            <div className="text-2xl font-extrabold mt-1">
              {tank.currentLiters.toLocaleString()} L
            </div>
            <div className="w-full h-2 bg-white/60 rounded-full overflow-hidden mt-2">
              <div
                className="h-full bg-[#185930] rounded-full transition-all duration-500"
                style={{ width: `${tankPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Desktop Nav Links */}
        <nav className="flex-1 px-3.5 py-4 space-y-1.5 overflow-y-auto">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-extrabold transition cursor-pointer ${
                  active
                    ? 'bg-[#c4f06b] text-[#11381e] shadow-md'
                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{lang === 'si' ? item.si : item.en}</span>
              </button>
            );
          })}
        </nav>

        {/* Desktop User Footer */}
        <div className="p-4 border-t border-white/10 space-y-3 bg-black/15">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-white truncate">{user?.fullName}</div>
              <div className="text-[11px] text-[#c4f06b]">
                {isOwner
                  ? t(lang, 'වතු හිමිකරු (Owner)', 'Estate Owner')
                  : t(lang, 'වත්ත බලාගන්නා (Supervisor)', 'Supervisor')}
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              title={t(lang, 'ඉවත් වන්න', 'Logout')}
              className="p-2.5 rounded-full bg-white/10 hover:bg-rose-600 text-white transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          {(!isCloudConnected || user?.id.startsWith('demo-')) && (
            <button
              type="button"
              onClick={() => {
                const nextRole = isOwner ? 'supervisor' : 'owner';
                loginDemo(nextRole);
                if (nextRole === 'supervisor' && activeTab === 'settings') {
                  handleNavClick('daily');
                }
              }}
              className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold text-white border border-white/15 transition cursor-pointer"
            >
              <Repeat className="w-3.5 h-3.5 text-[#c4f06b]" />
              {isOwner
                ? t(lang, 'පාලක (Supervisor) දසුන', 'Supervisor View')
                : t(lang, 'හිමිකරු (Owner) දසුන', 'Owner View')}
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 lg:pl-72 flex flex-col min-h-screen min-w-0">
        <MobileInstallBanner lang={lang} />

        {/* Deep Forest-Green Top App Header (Curved Mobile Aesthetic like Reference Image 2) */}
        <header className="no-print bg-[#123d22] text-white px-4 sm:px-6 pt-safe pb-8 lg:pb-4 lg:bg-white lg:text-slate-900 lg:border-b lg:border-slate-200/80 transition-colors">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 pt-1.5 lg:pt-0">
            {/* Left Brand + Greeting / Tank */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="lg:hidden relative shrink-0">
                <img
                  src="/app-logo.png"
                  alt="Rubber Estate"
                  className="w-10 h-10 rounded-full object-cover ring-2 ring-[#c4f06b] shadow-md"
                />
                <span
                  className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#123d22] ${
                    isOwner ? 'bg-[#c4f06b]' : 'bg-sky-400'
                  }`}
                />
              </div>

              <div className="min-w-0">
                <h2 className="text-[15px] sm:text-base font-extrabold truncate text-white lg:text-slate-900">
                  {db.settings.estateName}
                </h2>
                <div className="flex items-center gap-1.5 text-[11px] text-white/75 lg:text-slate-500 font-medium">
                  <span className="truncate">
                    {isOwner
                      ? t(lang, 'හිමිකරු', 'Owner')
                      : t(lang, 'වතු පාලක', 'Supervisor')}
                  </span>
                  <span>•</span>
                  <span className="font-bold text-[#c4f06b] lg:text-[#1d6336] whitespace-nowrap">
                    {t(lang, 'ටැංකිය:', 'Tank:')} {tank.currentLiters}L
                  </span>
                </div>
              </div>
            </div>

            {/* Right Pill Bar (Language + Demo Role + Logout) */}
            <div className="flex items-center gap-1.5 shrink-0 bg-[#1c5331] lg:bg-[#f4f6f3] p-1 rounded-full border border-white/10 lg:border-slate-200">
              {(!isCloudConnected || user?.id.startsWith('demo-')) && (
                <button
                  type="button"
                  onClick={() => {
                    const nextRole = isOwner ? 'supervisor' : 'owner';
                    loginDemo(nextRole);
                    if (nextRole === 'supervisor' && activeTab === 'settings') {
                      handleNavClick('daily');
                    }
                  }}
                  title={t(lang, 'දසුන මාරු කරන්න', 'Switch Role')}
                  className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-bold text-white cursor-pointer"
                >
                  <Repeat className="w-3 h-3 text-[#c4f06b]" />
                  <span>{isOwner ? t(lang, 'පාලක', 'Sup') : t(lang, 'හිමි', 'Own')}</span>
                </button>
              )}

              {/* Sinhala / EN Pill Switch */}
              <div className="inline-flex items-center rounded-full">
                <button
                  type="button"
                  onClick={() => setLang('si')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold transition cursor-pointer ${
                    lang === 'si'
                      ? 'bg-[#c4f06b] text-[#11381e] shadow-xs'
                      : 'text-white/80 lg:text-slate-600 hover:text-white lg:hover:text-slate-900'
                  }`}
                >
                  සිං
                </button>
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold transition cursor-pointer ${
                    lang === 'en'
                      ? 'bg-[#c4f06b] text-[#11381e] shadow-xs'
                      : 'text-white/80 lg:text-slate-600 hover:text-white lg:hover:text-slate-900'
                  }`}
                >
                  EN
                </button>
              </div>

              {isOwner && (
                <button
                  type="button"
                  onClick={() => handleNavClick('settings')}
                  title={t(lang, 'සැකසුම්', 'Settings')}
                  className={`lg:hidden w-7 h-7 rounded-full flex items-center justify-center transition cursor-pointer ${
                    activeTab === 'settings'
                      ? 'bg-[#c4f06b] text-[#11381e]'
                      : 'bg-white/12 text-white hover:bg-white/20'
                  }`}
                >
                  <Settings className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={logout}
                title={t(lang, 'ඉවත් වන්න', 'Logout')}
                className="lg:hidden w-7 h-7 rounded-full bg-white/12 hover:bg-rose-500/80 text-white flex items-center justify-center transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </header>

        {/* Overlapping Rounded Mobile Content Sheet */}
        <div className="flex-1 -mt-5 lg:mt-0 rounded-t-[28px] lg:rounded-none bg-[#f4f6f3] relative z-10">
          <main className="max-w-7xl w-full mx-auto px-3.5 sm:px-6 pt-4 sm:pt-6 pb-28 lg:pb-8 min-w-0">
            {children}
          </main>
        </div>
      </div>

      {/* Floating Forest-Green + Lime Active Pill Bottom Dock (Reference Image 2 Style) */}
      <div
        className="no-print lg:hidden fixed inset-x-0 bottom-0 z-40 px-3 pointer-events-none"
        style={{ paddingBottom: 'max(0.65rem, env(safe-area-inset-bottom))' }}
      >
        <nav className="pointer-events-auto max-w-md mx-auto bg-[#1b5e33]/95 backdrop-blur-md rounded-full p-1.5 shadow-[0_12px_32px_rgba(14,52,27,0.38)] border border-white/15 flex items-center justify-between gap-1">
          {mobileDockNav.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`flex items-center justify-center transition-all duration-200 cursor-pointer ${
                  active
                    ? 'bg-[#c4f06b] text-[#11381e] rounded-full px-3.5 py-2.5 gap-1.5 font-extrabold shadow-sm shrink-0'
                    : 'w-10 h-10 rounded-full text-white/85 hover:text-white hover:bg-white/10 shrink-0'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                {active && (
                  <span className="text-[11px] leading-none whitespace-nowrap">
                    {lang === 'si' ? item.shortSi : item.shortEn}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};

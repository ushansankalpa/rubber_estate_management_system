import React from 'react';
import {
  LayoutDashboard,
  Droplets,
  Truck,
  Users,
  Wallet,
  Settings,
  Trees,
  Globe,
  LogOut,
  Repeat,
  Cloud,
  HardDrive,
} from 'lucide-react';
import { useEstate } from '../context/EstateContext';
import { t } from '../i18n/translations';
import { calculateTankStock } from '../utils/calculations';
import { MobileInstallBanner } from './MobileInstallBanner';

export type NavTab = 'dashboard' | 'daily' | 'lorry' | 'workers' | 'scrap_expenses' | 'settings';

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

  const navItems: Array<{
    id: NavTab;
    si: string;
    en: string;
    shortSi: string;
    icon: React.FC<{ className?: string }>;
    ownerOnly?: boolean;
  }> = [
    {
      id: 'dashboard',
      si: 'ප්‍රධාන පුවරුව',
      shortSi: 'පුවරුව',
      en: 'Dashboard',
      icon: LayoutDashboard,
    },
    {
      id: 'daily',
      si: 'දෛනික කිරි සටහන්',
      shortSi: 'දෛනික කිරි',
      en: 'Daily Latex',
      icon: Droplets,
    },
    {
      id: 'lorry',
      si: 'ලොරි සහ ටැංකිය',
      shortSi: 'ලොරිය',
      en: 'Lorry & Tank',
      icon: Truck,
    },
    {
      id: 'workers',
      si: 'සේවකයින් සහ වැටුප්',
      shortSi: 'වැටුප්',
      en: 'Workers & Pay',
      icon: Users,
    },
    {
      id: 'scrap_expenses',
      si: 'ඔට්ටපාලු සහ වියදම්',
      shortSi: 'වියදම්',
      en: 'Scrap & Costs',
      icon: Wallet,
    },
    {
      id: 'settings',
      si: 'සැකසුම් (Settings)',
      shortSi: 'සැකසුම්',
      en: 'Settings',
      icon: Settings,
      ownerOnly: true,
    },
  ];

  const visibleNav = navItems.filter((item) => !item.ownerOnly || isOwner);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-stone-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-emerald-950 text-white shadow-xl z-30">
        <div className="p-5 border-b border-emerald-900 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-700/80 flex items-center justify-center border border-emerald-500/30 shrink-0">
            <Trees className="w-6 h-6 text-emerald-200" />
          </div>
          <div className="min-w-0">
            <h1 className="font-extrabold text-base truncate leading-snug">
              {db.settings.estateName}
            </h1>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300 font-medium">
              {isCloudConnected ? (
                <>
                  <Cloud className="w-3 h-3" /> Supabase Cloud
                </>
              ) : (
                <>
                  <HardDrive className="w-3 h-3" /> {t(lang, 'ආදර්ශ/Local මාදිලිය', 'Local / Demo Mode')}
                </>
              )}
            </span>
          </div>
        </div>

        {/* Mini Tank Live Status inside Sidebar */}
        <div className="px-4 pt-4">
          <div
            onClick={() => onSelectTab('lorry')}
            className="bg-emerald-900/70 hover:bg-emerald-900 border border-emerald-800 rounded-2xl p-3.5 cursor-pointer transition"
          >
            <div className="flex items-center justify-between text-xs text-emerald-200">
              <span>{t(lang, 'ටැංකියේ දැනට කිරි', 'Tank Latex Now')}</span>
              <span className="font-bold text-emerald-300">
                {Math.min(
                  100,
                  Math.round((tank.currentLiters / Math.max(100, db.settings.tankCapacityLiters)) * 100)
                )}
                %
              </span>
            </div>
            <div className="text-xl font-extrabold text-white mt-0.5">
              {tank.currentLiters.toLocaleString()} L
            </div>
            <div className="w-full h-2 bg-emerald-950 rounded-full overflow-hidden mt-2">
              <div
                className="h-full bg-emerald-400 rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round(
                      (tank.currentLiters / Math.max(100, db.settings.tankCapacityLiters)) * 100
                    )
                  )}%`,
                }}
              />
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'text-emerald-100/80 hover:bg-emerald-900 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{lang === 'si' ? item.si : item.en}</span>
              </button>
            );
          })}
        </nav>

        {/* User Footer */}
        <div className="p-4 border-t border-emerald-900 space-y-3 bg-emerald-950/60">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">{user?.fullName}</div>
              <div className="text-[11px] text-emerald-300">
                {isOwner
                  ? t(lang, 'වතු හිමිකරු (Owner)', 'Estate Owner')
                  : t(lang, 'වත්ත බලාගන්නා (Supervisor)', 'Supervisor')}
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              title={t(lang, 'ඉවත් වන්න', 'Logout')}
              className="p-2 rounded-xl bg-emerald-900 hover:bg-rose-700 text-emerald-200 hover:text-white transition cursor-pointer"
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
                  onSelectTab('daily');
                }
              }}
              className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-900/80 hover:bg-emerald-800 text-xs font-semibold text-emerald-100 border border-emerald-700/60 transition cursor-pointer"
            >
              <Repeat className="w-3.5 h-3.5" />
              {isOwner
                ? t(lang, 'පාලක (Supervisor) දසුන බලන්න', 'Switch to Supervisor View')
                : t(lang, 'හිමිකරු (Owner) දසුනට මාරු වන්න', 'Switch to Owner View')}
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-72 flex flex-col min-h-screen mb-safe-content lg:pb-6">
        <MobileInstallBanner lang={lang} />

        {/* Top Sticky Header */}
        <header className="no-print sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 pt-safe pb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="lg:hidden w-9 h-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
              <Trees className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
                {db.settings.estateName}
              </h2>
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <span
                  className={`inline-block w-2 h-2 rounded-full ${
                    isOwner ? 'bg-emerald-600' : 'bg-sky-600'
                  }`}
                />
                <span>
                  {isOwner
                    ? t(lang, 'හිමිකරු දසුන', 'Owner Mode')
                    : t(lang, 'වතු පාලක දසුන', 'Supervisor Mode')}
                </span>
                <span className="hidden sm:inline">•</span>
                <span className="hidden sm:inline font-semibold text-emerald-700">
                  {t(lang, 'ටැංකිය:', 'Tank:')} {tank.currentLiters} L
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Quick Role Toggle on Mobile in Demo Mode */}
            {(!isCloudConnected || user?.id.startsWith('demo-')) && (
              <button
                type="button"
                onClick={() => {
                  const nextRole = isOwner ? 'supervisor' : 'owner';
                  loginDemo(nextRole);
                  if (nextRole === 'supervisor' && activeTab === 'settings') {
                    onSelectTab('daily');
                  }
                }}
                className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-stone-50 text-[11px] font-bold text-slate-700 cursor-pointer"
              >
                <Repeat className="w-3.5 h-3.5 text-emerald-700" />
                {isOwner ? t(lang, 'පාලක', 'Sup.') : t(lang, 'හිමිකරු', 'Owner')}
              </button>
            )}

            {/* Sinhala / English Prominent Toggle */}
            <div className="inline-flex items-center bg-stone-100 p-1 rounded-xl border border-slate-200">
              <Globe className="w-3.5 h-3.5 text-slate-500 ml-1.5 mr-1 hidden sm:inline" />
              <button
                type="button"
                onClick={() => setLang('si')}
                className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                  lang === 'si'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                සිංහල
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                  lang === 'en'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={logout}
              title={t(lang, 'ඉවත් වන්න', 'Logout')}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5">{children}</main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="no-print lg:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-slate-200 z-30 flex justify-around items-center px-1 pt-1.5 pb-safe shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl min-w-[56px] transition cursor-pointer ${
                active ? 'text-emerald-700 font-extrabold' : 'text-slate-500 font-medium'
              }`}
            >
              <div
                className={`p-1 rounded-xl ${
                  active ? 'bg-emerald-100 text-emerald-800' : 'text-slate-500'
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <span className="text-[10px] mt-0.5 truncate max-w-[64px]">
                {lang === 'si' ? item.shortSi : item.en.split(' ')[0]}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
